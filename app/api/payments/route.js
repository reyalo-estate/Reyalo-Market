import {quoteCoupon,usedOrders} from '../../../lib/coupons.js';
import {rules} from '../../../lib/plan.js';
import {adminUpi} from '../../../lib/upi.js';
import sharp from 'sharp';
import mongoose from 'mongoose';
import {me,fail} from '../../../lib/server.js';
import {Order,Product,User} from '../../../lib/models.js';
import {releaseExpired} from '../../../lib/reservations.js';

const valid=id=>typeof id==='string'&&/^[a-f\d]{24}$/i.test(id);
const clean=v=>typeof v==='string'?v.trim():'';
const pending='Pending Payment', review='Pending Verification', confirmed='Awaiting Admin Approval';
const customerFields='name items total status createdAt expiresAt store commissionRate adminCollected upiId utr payer paid submittedAt reason';
const fields=customerFields+' recovery returnState payoutAmount commission settlement settledAt payouts';
const scope=u=>u.role==='admin'?{}:u.role==='vendor'?{'items.vendor':u._id}:{customer:u._id};
export async function GET(req){
  const u=await me();
  if(!u)return fail('Please sign in.',401);
  await releaseExpired();
  const id=req?.url&&new URL(req.url).searchParams.get('order');
  if(id&&!valid(id))return fail('Invalid order.');
  const submitted={utr:{$type:'string',$ne:''},status:{$in:[review,'Verified','Rejected',confirmed]}};
  const filter=u.role!=='customer'?submitted:id?{_id:id}:{$or:[submitted,{status:pending,expiresAt:{$gt:new Date()}}]};
  const rows=await Order.find({...scope(u),direct:true,...filter})
    .select(u.role==='admin'?fields+' hasProof phone address':u.role==='customer'?customerFields:fields).sort('-createdAt').lean();
  if(u.role==='vendor'){
    for(const row of rows){
      if(!row.payouts?.length)continue;
      const share=row.payouts.find(p=>String(p.vendor)===String(u._id));
      if(!share)return fail('Payment unavailable.',403);
      row.items=row.items.filter(i=>String(i.vendor)===String(u._id));
      Object.assign(row,share);
      delete row.payouts;
      delete row.paid;
      delete row.payer;
      delete row.utr;
    }
  }
  return Response.json(rows);
}

export async function POST(req){
  const u=await me();
  if(u?.role!=='customer')return fail('Sign in as a customer.',403);
  const b=await req.json().catch(()=>null);
  const phone=clean(b?.phone);
  let address=clean(b?.address);
  if(b?.delivery){
    const d=b.delivery,recipient=clean(d.recipient),street=clean(d.street);
    const saved=/\b[1-9]\d{5}\b/.test(street)&&[u.address,...(u.addresses||[])].includes(street);
    if(!recipient||recipient.length>60||!street||(!saved&&(!clean(d.city)||!clean(d.state)||!/^[1-9]\d{5}$/.test(clean(d.pin)))))
      return fail('Check the recipient, address and six-digit PIN code.');
    address=[recipient,street,...(saved?[]:[clean(d.landmark),clean(d.city),clean(d.state),clean(d.pin)])].filter(Boolean).join(', ');
  }
  const lines=b?.items===undefined?[b]:b.items;
  if(!Array.isArray(lines)||!lines.length||lines.length>100||
    lines.some(i=>!valid(i?.product)||!Number.isSafeInteger(i.qty)||i.qty<1)||
    new Set(lines.map(i=>i.product.toLowerCase())).size!==lines.length)
    return fail('Check cart items and quantities.');
  if(!/^(\+91[ -]?)?\d{10}$/.test(phone)||!address||address.length>400)
    return fail('Check quantity, mobile number and delivery address.');
  await Order.init();
  await releaseExpired();
  const minutes=Number(process.env.UPI_RESERVE_MINUTES)||30;
  try {
    return await mongoose.connection.transaction(async session=>{
      const active=await Order.findOne({customer:u._id,direct:true,status:pending}).select(fields).session(session);
      if(active)return fail('Resume or cancel your open payment in My Account first.');
      const plan=(await mongoose.connection.collection('marketPlan').findOne({_id:'active'},{session}))?.rules||rules;
      const items=[],stores=new Map();
      let paise=0;
      for(const {product,qty,price,coupon} of lines){
        const p=await Product.findOne({_id:product,approved:true,paused:{$ne:true},deleted:{$ne:true},stock:{$gte:qty}}).session(session);
        if(!p||p.price!==price)return fail('Stock or price changed. Refresh your cart.');
        const key=String(p.vendor);
        if(!stores.has(key)){
          const vendor=await User.findOne({_id:p.vendor,approved:true,role:'vendor',frozen:{$ne:true}}).session(session);
          if(!vendor)return fail('Seller unavailable.');
          stores.set(key,{vendor:p.vendor,store:vendor.storeName||vendor.name,subtotal:0});
        }
        let applied;
        if(coupon!=null){
          if(!valid(coupon.id)||!Number.isSafeInteger(coupon.version))return fail('Invalid coupon.');
          const db=mongoose.connection.db,collection=db.collection('coupons');
          const c=await collection.findOne({_id:new mongoose.Types.ObjectId(coupon.id),version:coupon.version,
            product:p._id,vendor:p.vendor,deleted:false,active:true},{session});
          applied=quoteCoupon({...p.toObject(),qty},c);
          if(!applied||applied.price!==coupon.price||applied.bv!==coupon.bv)return fail('Coupon changed. Refresh and retry.',409);
          const filter={...usedOrders(new Date()),'items.couponId':c._id};
          const orders=db.collection('orders');
          if(await orders.countDocuments(filter,{session})>=c.limit||
             await orders.countDocuments({...filter,customer:u._id},{session})>=c.perUser)
            return fail('Coupon usage limit reached.',409);
        }
        const amount=Math.round((applied?.price??price)*100)*qty;
        paise+=amount;
        if(!Number.isSafeInteger(paise)||paise>999999999999||price<=0||Math.round(price*100)/100!==price)return fail('Invalid order amount.');
        stores.get(key).subtotal+=amount;
        items.push({bv:p.bv||0,mrp:p.originalPrice||price,product:p._id,vendor:p.vendor,name:p.name,price,qty,...applied});
      }
      // Validate every line before reserving stock in this transaction.
      for(const item of items){
        // Serialize reservations with coupon edits and competing checkouts.
        if(item.couponId)await mongoose.connection.db.collection('coupons').updateOne(
          {_id:item.couponId},{$inc:{reservationRevision:1}},{session});
        await Product.updateOne({_id:item.product},{$inc:{stock:-item.qty,__v:1}},{session});
      }
      let fees=0;
      const shares=Array.from(stores.values(),({vendor,store,subtotal})=>{
        const fee=Math.round(subtotal*plan.commission/100);
        fees+=fee;
        return {vendor,store,total:subtotal/100,commission:fee/100,payoutAmount:(subtotal-fee)/100};
      });
      const [order]=await Order.create([{direct:true,customer:u._id,name:u.name,phone,address,items,plan,commissionRate:plan.commission,sponsor:u.sponsor,
        store:shares.map(p=>p.store).join(', '),adminCollected:true,upiId:adminUpi,
        total:paise/100,commission:fees/100,payoutAmount:(paise-fees)/100,
        payouts:shares.length>1?shares:[],
        status:pending,expiresAt:new Date(Date.now()+Math.min(1440,Math.max(1,minutes))*60000)}],{session});
      return Response.json({_id:order._id,items:order.items,store:order.store,adminCollected:order.adminCollected,upiId:order.upiId,total:order.total,status:order.status,expiresAt:order.expiresAt});
    });
  }catch(e){return fail(e.code===11000?'Open My Account to resume your payment.':'Could not reserve stock. Please check My Account before retrying.',409);}
}

export async function PATCH(req){
  const u=await me();
  if(!u)return fail('Please sign in.',401);
  const multipart=req.headers?.get('content-type')?.startsWith('multipart/form-data');
  if(multipart&&Number(req.headers.get('content-length'))>3500000)return fail('Choose a JPG, PNG or WebP under 3 MB.',413);
  const b=multipart?await req.formData().then(f=>Object.fromEntries(f)).catch(()=>null):await req.json().catch(()=>null);
  if(!u||!valid(b?.id))return fail('Invalid request.',403);
  const now=new Date(),query={_id:b.id,direct:true,...scope(u)};
  const o=await Order.findOne(query);
  if(!o)return fail('Order unavailable.',404);
  query.status=o.status;
  let changes;
  if(u.role==='customer'&&o.status===pending){
    if(o.expiresAt<=now){
      await releaseExpired();
      return fail('Expired. If already paid, contact support with your reference. Do not pay again.');
    }
    query.expiresAt={$gt:now};
    if(b.action==='cancel')return release(query,'Cancelled');
    const utr=clean(b.utr),payer=clean(b.payer),paid=clean(b.paid);
    if(b.action!=='submit'||!/^\d{12}$/.test(utr)||!payer||payer.length>100||!/^\d{1,10}(\.\d{1,2})?$/.test(paid)||Number(paid)<=0)
      return fail('Enter the 12-digit UTR, payer name and amount.');
    changes={utr,payer,paid:Number(paid),submittedAt:now,status:review};
    if(b.proof){
      const invalid='Choose a JPG, PNG or WebP under 3 MB.';
      if(!multipart||!b.proof.size||b.proof.size>3*1024*1024)return fail(invalid);
      try{
        const image=sharp(Buffer.from(await b.proof.arrayBuffer()),{limitInputPixels:24000000});
        if(!['jpeg','png','webp'].includes((await image.metadata()).format))return fail(invalid);
        changes.paymentProof=await image.rotate().resize({width:1600,height:2400,fit:'inside',withoutEnlargement:true}).webp({quality:86}).toBuffer();
        changes.hasProof=true;
      }catch{return fail(invalid)}
    }
  }else if(!o.adminCollected&&u.role==='vendor'&&u.approved&&o.status===review){
    if(b.action==='reject'&&clean(b.reason)&&b.reason.length<=300)return release(query,'Rejected',b.reason.trim());
    if(b.action!=='verify'||!o.utr||o.total!==o.paid)return fail('Check amount or enter a rejection reason.');
    changes={status:confirmed,vendorConfirmedAt:now,vendorConfirmedBy:u._id};
  }else if(u.role==='admin'&&(o.adminCollected?o.status===review:
    o.status===confirmed&&o.vendorConfirmedAt&&String(o.vendorConfirmedBy)===String(o.items[0].vendor))){
    if(o.adminCollected&&b.action==='reject'&&clean(b.reason)&&b.reason.length<=300)
      return release(query,'Rejected',b.reason.trim());
    if(b.action!=='approve'||!o.utr||o.total!==o.paid)return fail('Check the bank credit, UTR and amount.');
    changes={status:'Verified',verifiedAt:now,verifiedBy:u._id,subs:[...new Set(o.items.map(i=>String(i.vendor)))].map(vendor=>({vendor,status:'Processing'}))};
  }else if(u.role==='admin'&&o.status==='Verified'&&!o.settledAt&&b.action===(o.adminCollected?'payout':'settle')){
    if(['Requested','Accepted'].includes(o.returnState)||o.payoutAmount===0)return fail('Check the return and refund status before settlement.');
    if(o.returnState)query.returnState=o.returnState;
    else if(o.plan)query.returnState=null;
    const settlement=clean(b.reference);
    if(!settlement||settlement.length>100)return fail('Enter a valid transfer reference.');
    if(o.payouts?.length){
      const index=o.payouts.findIndex(p=>String(p.vendor)===b.vendor);
      if(index<0||o.payouts[index].payoutAmount===0||o.payouts[index].settledAt)return fail('Select an outstanding vendor payout.');
      const path='payouts.'+index+'.';
      query[path+'settledAt']=null;
      changes={[path+'settledAt']:now,[path+'settledBy']:u._id,[path+'settlement']:settlement};
    }else{
      query.settledAt=null;
      changes={settledAt:now,settledBy:u._id,settlement};
    }
  }else return fail('Action unavailable.',403);
  try{
    const updated=await Order.findOneAndUpdate(query,{$set:changes},{new:true}).select(u.role==='customer'?customerFields:fields);
    if(updated&&changes.status==='Verified'&&o.customer){
      const message='Order #'+b.id.slice(-8)+' payment verified.';
      const users=[o.customer,...new Set(o.items.map(i=>String(i.vendor)))].map(id=>new mongoose.Types.ObjectId(id));
      await mongoose.connection.db.collection('marketNotices').insertMany(users.map(user=>({user,message,date:now}))).catch(()=>{});
    }
    return updated?Response.json(updated):fail('Order changed. Refresh to check its status.',409);
  }catch(e){if(e.code===11000)return fail('UTR already submitted. Check My Account or contact support.');throw e;}
}

async function release(query,status,reason){
  const ok=await releaseExpired(query,status,reason);
  return ok?Response.json({status}):fail('Order changed. Refresh to check its status.',409);
}
