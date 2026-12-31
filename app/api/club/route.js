import {cashActions,manualCash} from '../../../lib/manualCash.js';
import mongoose from 'mongoose';
import {Secret,TOTP} from 'otpauth';
import bcrypt from 'bcryptjs';
import {me,fail} from '../../../lib/server';
import {newCode,seal,validOtp} from '../../../lib/access';
import {rules,check,adjustPayout,validate,calculate,split,month,report,round} from '../../../lib/plan';
import {pushAlerts} from '../../../lib/push';

export const dynamic='force-dynamic';
const table=name=>mongoose.connection.db.collection(name);
const oid=x=>{check(typeof x==='string'&&/^[a-f0-9]{24}$/.test(x));return new mongoose.Types.ObjectId(x)};
const clean=(v,n=400)=>{check(typeof v==='string'&&v.trim()&&v.length<=n,'Check required fields');return v.trim()};
const onlyAdmin=u=>check(u.role==='admin','Admin only');
const one=(name,q,session)=>table(name).findOne(q,{session});
const list=(name,q,session,projection)=>table(name).find(q,{session,projection}).sort({_id:-1}).toArray();
const active=async session=>(await one('marketPlan',{_id:'active'},session))?.rules||rules;
const ledgerBalance=rows=>rows.reduce((a,row)=>({cash:a.cash+(row.cash||0),credit:a.credit+(row.credit||0),points:a.points+(row.points||0)}),{cash:0,credit:0,points:0});
const due=o=>o.deliveredAt?+new Date(o.deliveredAt)+(o.plan||rules).days*86400000:null;
const matchPeriod=m=>({period:m,bonus:{$exists:true}});
const idOf=x=>String(x);
async function firstOrder(o,session){
  const earlier=await one('orders',{customer:o.customer,status:'Verified',_id:{$lt:o._id},'bonus.quantity':{$ne:0}},session);
  return !earlier;
}
export async function GET(req){
  const u=await me();
  if(!u)return fail('Sign in first',401);
  const admin=u.role==='admin',customer=u.role==='customer',uid=u._id;
  const raw=new URL(req.url).searchParams.get('month');
  const period=/^\d{4}-(0[1-9]|1[012])$/.test(raw)?raw:month(new Date());
  if(customer&&!u.refCode)await table('users').updateOne({_id:uid,refCode:null},{$set:{refCode:newCode()}});
  const profile=await table('users').findOne({_id:uid},{projection:{name:1,logins:1,refCode:1,adult:1,visits:1,twoFactor:1,addresses:1,read:1}});
  const plan=await active();
  const own=admin?{}:{user:uid};
  const [entries,requests,notices,closure,tickets]=await Promise.all([
    list('marketLedger',own),list('marketRequests',own),table('marketNotices').find({user:uid}).sort({_id:-1}).limit(60).toArray(),
    one('marketClose',{_id:period}),list('marketTickets',own)
  ]);
  const output={period,profile,plan,entries,requests,notices,tickets,balance:ledgerBalance(entries),pushKey:process.env.NEXT_PUBLIC_VAPID_KEY||''};
  if(admin||customer){
    const scope=admin?{}:{$or:[{customer:uid},{sponsor:uid}]};
    const orders=await list('orders',{status:'Verified',...scope},undefined,{name:1,customer:1,createdAt:1,items:1,subs:1,sponsor:1,total:1,commission:1,plan:1,bonus:1,period:1,deliveredAt:1,returned:1,confirmedAt:1,settledAt:1,payouts:1});
    const buyers=new Set();
    output.orders=orders.reverse().map(o=>{
      const owner=String(o.customer)===u.id;
      const b=o.bonus||calculate(o,!buyers.has(String(o.customer)));
      if(b.quantity)buyers.add(String(o.customer));
      const state=o.bonus?(b.quantity?'Confirmed':'Returned'):o.returned?.state==='Requested'?'Return requested':o.deliveredAt?'Pending':'In transit';
      const common={id:o._id,date:o.createdAt,total:o.total,state,owner,period:o.period,delivery:o.deliveredAt,due:due(o),confirmed:o.confirmedAt};
      const {photo,...returned}=o.returned||{};
      const returns=o.returned?{...returned,photo:!!photo}:null;
      if(admin||owner)return {...common,name:o.name,customer:o.customer,items:o.items,bonus:b,returns,
        shipped:!!o.subs?.length&&o.subs.every(s=>s.awb),...(admin?{sponsor:o.sponsor,commission:o.commission,settled:!!o.settledAt||o.payouts?.some(x=>x.settledAt)}:{})};
      return {...common,name:(o.name||'Buyer').slice(0,1)+'***',customer:String(o.customer).slice(-6),bonus:b,
        returns:returns&&{state:returns.state,date:returns.date,refunded:returns.refunded},items:o.items.map(i=>({qty:i.qty,back:i.back||0}))};
    }).reverse();
    const stats=closure?.stats||report(orders.filter(o=>o.period===period&&o.bonus),plan);
    output.closed=!!closure;
    output.tiers=closure?.rules.clubs||plan.clubs;
    output.stats=admin?stats:stats.members.find(x=>x.id===u.id);
    output.people=await list('users',admin?{role:{$in:['customer','vendor']}}:{sponsor:uid},undefined,admin?{name:1,phone:1,role:1,refCode:1,frozen:1,sponsor:1}:{name:1});
    if(!admin)output.people=output.people.map(x=>({name:x.name?.slice(0,1)+'***',id:String(x._id).slice(-6)}));
    if(admin){
      const recent=new Date(Date.now()-86400000);
      const checks=await table('orders').aggregate([
        {$match:{submittedAt:{$gte:recent},direct:true}},
        {$group:{_id:'$customer',attempts:{$sum:1},mismatches:{$sum:{$cond:[{$ne:['$total','$paid']},1,0]}},rejected:{$sum:{$cond:[{$eq:['$status','Rejected']},1,0]}}}},
        {$match:{$or:[{mismatches:{$gt:0}},{rejected:{$gte:2}},{attempts:{$gte:10}}]}}
      ]).toArray();
      output.flags=checks;
      output.costs=await list('marketCosts',{period});
      output.audit=await table('marketAudit').find().sort({_id:-1}).limit(200).toArray();
      output.banner=await one('marketPlan',{_id:'banner'});
    }
  }
  return Response.json(output,{headers:{'Cache-Control':'private, no-store'}});
}

export async function POST(req){
  const u=await me();if(!u)return fail('Sign in first',401);
  const b=await req.json().catch(()=>null);
  if(typeof b?.action!=='string')return fail('Invalid action');
  const {action}=b,uid=u._id,now=new Date();
  try{
    if(action==='photo'){
      onlyAdmin(u);
      const order=await one('orders',{_id:oid(b.id)});
      return Response.json({photo:order?.returned?.photo},{headers:{'Cache-Control':'no-store'}});
    }
    if(action==='setup'){
      onlyAdmin(u);
      check(!u.twoFactor&&await bcrypt.compare(String(b.password),(await one('users',{_id:uid})).password),'Check password');
      const secret=new Secret({size:20});
      await table('marketAuth').updateOne({_id:uid},{$set:{pending:seal(secret.base32),expires:Date.now()+600000}},{upsert:true});
      return Response.json({uri:new TOTP({issuer:'Reyalo Market',label:'Admin',secret}).toString()},{headers:{'Cache-Control':'no-store'}});
    }
    const alerts=await mongoose.connection.transaction(async session=>{
      const messages=[];
      const notify=(user,message)=>{if(user)messages.push({user,message,date:now})};
      const find=(name,q)=>one(name,q,session);
      const add=(name,row)=>table(name).insertOne(row,{session});
      const set=(name,id,data)=>table(name).updateOne({_id:id},{$set:data},{session});
      const post=(user,reason,values)=>add('marketLedger',{user,reason,date:now,period:month(now),...values});
      // Serialize plan changes, monthly closes, credits and debits, including concurrent requests.
      await table('marketPlan').updateOne({_id:'active'},{$inc:{revision:1}},{session,upsert:true});
      const plan=await active(session);
      const actor=await find('users',{_id:uid});
      check(actor&&!actor.frozen&&(actor.sessionVersion||0)===(u.sessionVersion||0),'Sign in again');
      let detail={};
      if(cashActions.includes(action)){
        detail=await manualCash({b,actor,plan,now,find,add,set,post,notify,oid,clean,
          entries:user=>list('marketLedger',{user,manualCash:{$exists:true}},session,{manualCash:1})});
      }else if(action==='plan'){
        onlyAdmin(u);const next=validate(b.rules);
        await set('marketPlan','active',{rules:next});detail={before:plan,after:next};
      }else if(action==='adult'){
        check(u.role==='customer'&&b.confirm===true);await set('users',uid,{adult:true});
      }else if(action==='read'){
        await set('users',uid,{read:now});
      }else if(action==='address'){
        const addresses=Array.from(new Set([clean(b.address),...(actor.addresses||[])])).slice(0,10);
        await set('users',uid,{addresses,address:addresses[0]});
      }else if(action==='removeAddress'){
        const addresses=(actor.addresses||[]).filter(x=>x!==b.address);
        await set('users',uid,{addresses,address:actor.address===b.address?addresses[0]||'':actor.address});
      }else if(action==='logoutAll'){
        await set('users',uid,{sessionVersion:(actor.sessionVersion||0)+1});
      }else if(action==='otp'){
        onlyAdmin(u);
        const pending=await find('marketAuth',{_id:uid});
        const secret=actor.twoFactor?actor.otpSecret:pending?.expires>Date.now()?pending.pending:null;
        check(secret&&validOtp(secret,b.code)&&await bcrypt.compare(String(b.password),actor.password),'Check password and authenticator code');
        await set('users',uid,{twoFactor:!actor.twoFactor,otpSecret:actor.twoFactor?null:secret,sessionVersion:(actor.sessionVersion||0)+1});
        await table('marketAuth').deleteOne({_id:uid},{session});
      }else if(action==='freeze'){
        onlyAdmin(u);
        const person=await find('users',{_id:oid(b.id),role:{$in:['vendor','customer']}});
        check(person);await set('users',person._id,{frozen:!person.frozen,sessionVersion:(person.sessionVersion||0)+1});
        detail={frozen:!person.frozen};
      }else if(action==='expense'){
        onlyAdmin(u);
        check(Number.isSafeInteger(b.cents)&&b.cents>0&&b.cents<=1e12&&/^\d{4}-(0[1-9]|1[012])$/.test(b.period));
        detail={label:clean(b.label,120),cents:b.cents,period:b.period};
        await add('marketCosts',{...detail,date:now,actor:uid});
      }else if(action==='ticket'){
        await add('marketTickets',{user:uid,name:u.name,text:clean(b.text,1000),date:now});
      }else if(action==='reply'){
        onlyAdmin(u);const t=await find('marketTickets',{_id:oid(b.id),reply:null});check(t);
        await set('marketTickets',t._id,{reply:clean(b.text,1000),answered:now});
        notify(t.user,'Support has replied to your ticket.');
      }else if(action==='product'){
        onlyAdmin(u);
        const p=await find('products',{_id:oid(b.id),deleted:{$ne:true}});check(p);
        check((p.__v??0)===b.version,'Listing changed. Refresh before saving.');
        const {bv,mrp,discount}=b;
        check([bv,mrp,discount].every(v=>Number.isFinite(v)&&v>=0&&v<=1e7&&round(v)===v)&&discount<100);
        const price=b.preservePrice?p.price:round(mrp*(100-discount)/100);check(price>=1,'Selling price must be at least ₹1');
        if(b.preservePrice)check(mrp===(p.originalPrice||p.price),'Refresh the product price.');
        const after={bv,price,originalPrice:mrp>price?mrp:null};
        await table('products').updateOne({_id:p._id},{$set:{...after,updatedAt:now},$inc:{__v:1}},{session});
        detail={after,before:{bv:p.bv,price:p.price,originalPrice:p.originalPrice}};
      }else if(action==='banner'){
        onlyAdmin(u);
        const product=b.id?oid(b.id):null;
        if(product)check(await find('products',{_id:product,approved:true,paused:{$ne:true},deleted:{$ne:true}}));
        await table('marketPlan').updateOne({_id:'banner'},{$set:{product,title:product?clean(b.title,80):''}},{upsert:true,session});
      }else if(action==='unsubscribe'){
        await table('marketPush').deleteOne({_id:clean(b.endpoint,1500),user:uid},{session});
      }else if(action==='push'){
        const sub=b.subscription,url=new URL(sub.endpoint);
        check(url.protocol==='https:'&&!url.port&&!url.username&&!url.password&&/^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/.test(url.hostname));
        await table('marketPush').updateOne({_id:clean(sub.endpoint,1500)},{$set:{user:uid,keys:{p256dh:clean(sub.keys.p256dh,120),auth:clean(sub.keys.auth,64)}}},{session,upsert:true});
      }else if(action==='announce'){
        onlyAdmin(u);
        const text=clean(b.text,200);
        const targets=b.id?await table('orders').distinct('customer',{status:'Verified','items.product':oid(b.id)},{session}):await table('users').distinct('_id',{role:'customer',frozen:{$ne:true}},{session});
        for(const target of targets)notify(target,text);
        detail={count:targets.length,text};
      }else if(['deliver','return','accept','deny','refund','confirm'].includes(action)){
        const o=await find('orders',{_id:oid(b.id),status:'Verified'});check(o,'Verified order required');
        if(action==='return')check(idOf(o.customer)===u.id||u.role==='admin');else onlyAdmin(u);
        const update=data=>set('orders',o._id,data);
        const ref='Order #'+String(o._id).slice(-8);
        const r=o.plan||rules;
        if(action==='deliver'){
          check(!o.deliveredAt&&o.subs?.length&&o.subs.every(s=>s.awb),'All shipments must be dispatched');
          await update({deliveredAt:now});notify(o.customer,ref+' marked delivered. Return window: '+r.days+' days.');
          notify(o.sponsor,ref+' delivered. Bonus pending review.');
        }else if(action==='return'){
          check(!o.bonus&&o.deliveredAt&&due(o)>Date.now()&&(!o.returned||o.returned.state==='Declined'),'Return window closed or request already filed.');
          check(Array.isArray(b.qty)&&b.qty.length===o.items.length&&b.qty.some(Boolean)&&b.qty.every((q,i)=>Number.isSafeInteger(q)&&q>=0&&q<=o.items[i].qty),'Choose quantities to return');
          check(!b.photo||(typeof b.photo==='string'&&b.photo.length<600000&&/^data:image\/webp;base64,[\w+/=]+$/.test(b.photo)),'Use a smaller photo');
          await update({returnState:'Requested',returned:{state:'Requested',qty:b.qty,date:now,reason:clean(b.reason),photo:b.photo||''}});
          detail={qty:b.qty,reason:b.reason};notify(o.sponsor,ref+' has a return request.');
        }else if(action==='accept'||action==='deny'){
          check(o.returned?.state==='Requested'&&!o.bonus);
          const accepted=action==='accept';
          if(accepted){
            for(const [i,item] of o.items.entries()){
              item.back=o.returned.qty[i];
              if(item.back)await table('products').updateOne({_id:item.product},{$inc:{stock:item.back,__v:1}},{session});
            }
          }
          const state=accepted?'Accepted':'Declined';
          await update({items:o.items,returnState:state,...(accepted?adjustPayout(o):{}),returned:{...o.returned,state,decision:clean(b.reason),reviewed:now}});
          detail={decision:b.reason,state};
          for(const user of [o.customer,o.sponsor])notify(user,ref+' return '+state.toLowerCase()+'. Returned quantities earn no bonus.');
        }else if(action==='refund'){
          check(o.returned?.state==='Accepted'&&!o.returned.refunded);
          const amount=calculate(o,false).refund;
          check(amount>0&&Math.round(b.amount*100)===amount,'Refund must match returned item value');
          detail={reference:clean(b.reference,100),mode:clean(b.mode,60),amount,refunded:now};
          await update({returnState:'Refunded',returned:{...o.returned,...detail}});notify(o.customer,ref+' refund recorded.');
        }else{
          check(!o.bonus&&o.deliveredAt&&due(o)<=Date.now()&&o.returned?.state!=='Requested','Wait for delivery, the return window and open returns.');
          check(o.returned?.state!=='Accepted'||o.returned.refunded,'Record the manual refund first.');
          check(!await find('orders',{customer:o.customer,_id:{$lt:o._id},status:'Verified',plan:{$exists:true},bonus:null}),'Confirm earlier verified orders first');
          const bonus=calculate(o,await firstOrder(o,session)),period=month(now);
          check(Number.isSafeInteger(bonus.points)&&Number.isSafeInteger(bonus.income)&&Number.isSafeInteger(bonus.gift)&&Number.isSafeInteger(bonus.club),'Bonus exceeds calculation limits');
          await update({bonus,period,confirmedAt:now,plan:r});
          if(o.sponsor&&bonus.quantity&&r.enabled){
            await post(o.sponsor,bonus.first?'Referral':'Repurchase',{...split(bonus.income,r),points:bonus.points,order:o._id});
            notify(o.sponsor,ref+' confirmed. Preview bonus ₹'+bonus.income/100+' and '+bonus.points/1e8+' points.');
            const stats=report(await list('orders',{...matchPeriod(period),sponsor:o.sponsor},session),plan);
            const member=stats.members[0],next=plan.clubs[(member?.tier??-1)+1];
            if(member&&next)notify(o.sponsor,next.name+' target: '+Math.max(0,next.active-member.active)+' more active buyers and '+round(Math.max(0,next.bv-member.bv))+' BV.');
          }
          detail=bonus;notify(o.customer,ref+(bonus.quantity?' confirmed.':' fully returned.'));
        }
      }else if(action==='close'){
        onlyAdmin(u);
        check(/^\d{4}-(0[1-9]|1[012])$/.test(b.period)&&b.period<month(now),'Choose a completed month');
        check(!await find('marketClose',{_id:b.period}),'Already closed');
        const stats=report(await list('orders',matchPeriod(b.period),session),plan);
        check(stats.fund>0||stats.members.length,'No eligible sales');
        await add('marketClose',{_id:b.period,stats,date:now,rules:plan});
        for(const row of stats.members)if(row.award){
          const user=oid(row.id);await post(user,'Club '+b.period,{...split(row.award,plan),club:row.club});
          notify(user,row.club+' club preview credited for '+b.period);
        }
        detail={period:b.period,held:stats.held};
      }else if(['gift','spend'].includes(action)){
        check(u.role==='customer'&&actor.adult&&plan.enabled,'Join the preview first');
        check(typeof b.key==='string'&&/^[\da-f-]{36}$/i.test(b.key),'Refresh this page');
        check(!await find('marketRequests',{user:uid,key:b.key}),'Already submitted');
        const bal=ledgerBalance(await list('marketLedger',{user:uid},session));
        check(!await find('marketRequests',{user:uid,type:action,state:'Pending'}),'Review your pending request first');
        const values={},request={user:uid,name:u.name,date:now,type:action,state:'Pending',key:b.key};
        if(action==='spend'){
          const p=await find('products',{_id:oid(b.id),approved:true,paused:{$ne:true},deleted:{$ne:true},stock:{$gte:1}});
          check(plan.shopping&&p&&bal.credit>=Math.round(plan.minSpend*100),'Minimum repurchase balance ₹'+plan.minSpend+' required');
          const cents=Math.round(p.price*100);
          values.credit=-Math.min(cents,bal.credit);
          request.remaining=cents+values.credit;request.product=p.name;request.bv=p.bv||0;
        }else{
          const gift=plan.gifts.find(g=>g.name===b.name);
          check(gift&&bal.points>=gift.points*1e8,'Insufficient points');
          values.points=-gift.points*1e8;request.gift=gift.name;
        }
        request.values=values;
        const result=await add('marketRequests',request);
        await post(uid,action+' hold',{...values,request:result.insertedId});
      }else if(['approve','reject','dispatch'].includes(action)){
        onlyAdmin(u);
        const request=await find('marketRequests',{_id:oid(b.id)});
        check(request&&!request.manual&&(action==='dispatch'?request.type==='gift'&&request.state==='Approved':request.state==='Pending'),'Already reviewed');
        const state={approve:'Approved',reject:'Rejected',dispatch:'Dispatched'}[action];
        const note=clean(b.note,120);
        if(action==='reject'){
          const reversal=Object.fromEntries(Object.entries(request.values).map(([k,v])=>[k,-v]));
          await post(request.user,'Hold released',{...reversal,request:request._id});
        }
        await set('marketRequests',request._id,{state,note,reviewed:now});
        notify(request.user,request.type+' preview '+state.toLowerCase());
        detail={state,note};
      }else check(false);
      await add('marketAudit',{actor:uid,date:now,action,target:typeof b.id==='string'?b.id.slice(0,50):'',detail});
      if(messages.length)await table('marketNotices').insertMany(messages,{session});
      return messages;
    });
    if(alerts.length)await pushAlerts(alerts).catch(()=>{});
    return Response.json({ok:true});
  }catch(e){return fail(e.public?e.message:'Request failed. Refresh before retrying.',e.public?400:409)}
}