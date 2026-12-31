'use client';
import CashWallet from './CashWallet';
import {useText} from './Language';

import {useState,useEffect,useRef} from 'react';
import {QRCodeCanvas,QRCodeSVG} from 'qrcode.react';
import {useLanguage} from './Extras';
import {useDialog} from './ActionDialog';
import {month,round} from '../lib/plan';
import {absolute,productPath} from '../lib/seo';
import s from './Club.module.css';

const money=c=>'₹'+((c||0)/100).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
const date=d=>d?new Date(d).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'}):'—';
const points=v=>Math.floor((v||0)/1e8);
const sum=(rows,key)=>rows.reduce((n,x)=>n+(x[key]||0),0);
function Cards({values}){
  const tr=useText();
  return <div className={s.cards}>{Object.entries(values).map(([k,v])=><div key={k}><small>{tr(k)}</small><strong>{tr(v)}</strong></div>)}</div>
}
function csv(rows,name){
  const keys=[...new Set(rows.flatMap(Object.keys))];
  const col=v=>{
    const text=typeof v==='object'?JSON.stringify(v):String(v??'');
    return '"'+(/^[=+@\-\t\r]/.test(text)?"'":'')+text.replaceAll('"','""')+'"';
  };
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\uFEFF'+[keys.join(','),...rows.map(r=>keys.map(k=>col(r[k])).join(','))].join('\r\n')],{type:'text/csv'}));
  a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
function Print({title,children}){
  const tr=useText();
  const box=useRef();
  function print(){
    const w=window.open('','_blank');if(!w)return;
    w.document.title=title;w.document.body.style='font:16px/1.6 system-ui;padding:5%;color:#123d28';
    const h=w.document.createElement('h1');h.textContent='Reyalo Market · '+title;
    w.document.body.append(h,box.current.cloneNode(true));w.print();
  }
  return <><div ref={box}>{children}</div><button onClick={print}>{tr("Print / Save PDF")}</button></>
}
const labels={redistribute:'Share empty pools among occupied clubs',enabled:'Reward previews',shopping:'Repurchase previews',withdrawals:'Manual withdrawals',referral:'First sale %',repeat:'Repeat sale %',commission:'Vendor commission %',club:'Club fund %',gift:'Gift fund %',rate:'₹ per BV',cash:'Cash %',days:'Return days',minSpend:'Minimum balance ₹',minWithdraw:'Minimum withdrawal ₹',pointBV:'BV per point',tds:'Simulated TDS %',active:'Active buyers',bv:'Minimum BV',share:'Share %',name:'Name',points:'Points'};
function Settings({plan,run}){
  const tr=useText();
 const [r,set]=useState(plan);
 const inputs=(obj,change)=>Object.entries(obj).filter(([,v])=>typeof v!=='object').map(([k,v])=>
  <label key={k}>{tr(labels[k]||k)}
   {typeof v==='boolean'?<input type="checkbox" checked={v} onChange={e=>change(k,e.target.checked)}/>:
   <input type={typeof v==='number'?'number':'text'} step="any" value={v} onChange={e=>change(k,typeof v==='number'?Number(e.target.value):e.target.value)}/>}</label>);
 return <><p>{tr("Changes apply to future orders. Commission and return days affect real orders. Club tiers are locked when a month is closed.")}</p>
 <div className={s.cards}>{inputs(r,(k,v)=>set({...r,[k]:v}))}</div>
 <b>{tr("Repurchase share")} {round(100-r.cash)}%</b>
 {['clubs','gifts'].map(k=><section key={k}><h3>{k==='clubs'?tr('Clubs · lowest first'):tr('Gift catalogue')}</h3>
 {r[k].map((row,i)=><div key={i} className={s.cards}>{inputs(row,(field,value)=>set({...r,[k]:r[k].map((a,j)=>j===i?{...a,[field]:value}:a)}))}
 <button onClick={()=>set({...r,[k]:r[k].filter((_,j)=>i!==j)})}>{tr("Remove")}</button></div>)}
 <button onClick={()=>set({...r,[k]:[...r[k],k==='clubs'?{name:'',active:1,bv:1,share:0}:{name:'',points:1}]})}>{tr("+ Add")}</button></section>)}
 <button onClick={()=>run('plan',{rules:r},'Save the rates and return policy for new orders?')}>{tr("Save business plan")}</button></>
}
function Pricing({products,plan,run}){
 const [id,select]=useState(products[0]?._id);
 const p=products.find(x=>x._id===id);
 return <><select value={id} onChange={e=>select(e.target.value)}>{products.map(x=><option key={x._id} value={x._id}>{x.name} · {x._id.slice(-6)}</option>)}</select>
 {p&&<Price key={id} p={p} plan={plan} run={run}/>}</>
}
function Price({p,plan,run}){
  const tr=useText();
 const [v,set]=useState({mrp:p.originalPrice||p.price,discount:p.originalPrice?round(100-p.price*100/p.originalPrice):0,bv:p.bv||0});
 const preservePrice=v.mrp===(p.originalPrice||p.price)&&v.discount===(p.originalPrice?round(100-p.price*100/p.originalPrice):0);
 const sale=preservePrice?p.price:round(v.mrp*(1-v.discount/100)),fee=round(sale*plan.commission/100);
 const balance=round(fee-v.bv*plan.rate*(plan.referral+plan.club+plan.gift)/100);
 return <><div className={s.cards}>{Object.entries(v).map(([k,value])=><label key={k}>{tr(k.toUpperCase())}{k==='discount'?' %':''}<input type="number" step=".01" value={value} onChange={e=>set({...v,[k]:Number(e.target.value)})}/></label>)}</div>
 <Cards values={{Selling:'₹'+sale,Vendor:'₹'+round(sale-fee),'First sale margin':'₹'+balance}}/>
 <p>{balance<0?tr('Warning: negative margin. '):''}{tr("Estimate before operating costs and tax. Check rounding before saving.")}</p>
 <button onClick={()=>run('product',{id:p._id,version:p.__v??0,preservePrice,...v},'Apply this selling price and BV to the listing?')}>{tr("Save pricing")}</button>
 <form onSubmit={e=>{e.preventDefault();run('banner',{id:p._id,title:e.target.elements.headline.value})}}><input name="headline" maxLength={80} placeholder={tr("Homepage banner text")} required/><button>{tr("Feature this product")}</button></form>
 <button onClick={()=>run('banner',{})}>{tr("Clear banner")}</button></>
}
async function photo(file){
 if(!file?.size)return '';
 if(file.size>5e6)throw Error('Choose a photo under 5 MB.');
 const img=await createImageBitmap(file),canvas=document.createElement('canvas'),scale=Math.min(1,800/Math.max(img.width,img.height));
 canvas.width=img.width*scale;canvas.height=img.height*scale;canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);img.close();
 return canvas.toDataURL('image/webp',.72);
}
function Order({o,admin,run,notify}){
  const tr=useText();
 const {bonus:b,id,returns:r}=o;
 const [evidence,set]=useState('');
 const [reason,text]=useState('');
 function reorder(){
   const cart=JSON.parse(localStorage.cart||'[]');
   for(const i of o.items){
     const item=cart.find(a=>a.id===i.product);
     if(item)item.qty+=i.qty;else cart.push({id:i.product,name:i.name,qty:i.qty,price:i.price});
   }
   localStorage.cart=JSON.stringify(cart);location.assign('/checkout');
 }
 return <details><summary>#{id.slice(-8)} · {o.name} · {tr(o.state)} · {b.bv} {tr("BV")}</summary>
 <Print title={tr('Order receipt '+id)}>
 <p>{date(o.date)} · {money(o.total*100)} · {tr(o.state)} · {o.name}</p>
 {o.items.map((i,j)=><p key={j}>{tr(i.name||'Item '+(j+1))} × {i.qty} {i.price?tr(' · '+money(i.qty*i.price*100)):''} {i.back?tr(' · '+i.back+' returned'):''}</p>)}
 <p>{tr("Delivered")} {date(o.delivery)} {tr("· Eligible after")} {date(o.due)}</p>
 <p>{b.bv} {tr("BV ·")} {b.quantity?o.confirmed?tr('Confirmed'):tr('Pending review after the return period'):tr('Returned items earn no bonus')} {(!o.owner||admin)&&money(b.income)}</p>
 {r&&<p>{tr("Return")} {tr(r.state)} · {date(r.date)} · {r.reason} {r.decision} {tr(r.qty?.join(' / '))} {b.refund>0&&<> {tr("· Refund")} {money(b.refund)} {r.refunded?date(r.refunded):tr('pending')} {r.reference}</>}</p>}
 </Print>
 {o.owner&&<button onClick={reorder}>{tr("Reorder")}</button>}
 {admin&&o.shipped&&!o.delivery&&<button onClick={()=>run('deliver',{id},'Confirm that every shipment has been delivered?')}>{tr("Mark delivered")}</button>}
 {(admin||o.owner)&&o.delivery&&!o.confirmed&&o.due>Date.now()&&(!r||r.state==='Declined')&&<form onSubmit={async e=>{
  e.preventDefault();const fd=new FormData(e.currentTarget);
  try{await run('return',{id,qty:fd.getAll('qty').map(Number),reason:fd.get('reason'),photo:await photo(fd.get('file'))})}catch(err){notify(err.message)}
 }}>
 <b>{tr("Request return")}</b>
 {o.items.map((i,j)=><label key={j}>{i.name}<input name="qty" type="number" min="0" max={i.qty} defaultValue="0"/></label>)}
 <input required name="reason" placeholder={tr("Reason")}/><input name="file" type="file" accept="image/*"/><button>{tr("Submit return")}</button></form>}
 {admin&&r?.photo&&<><button onClick={async()=>set((await run('photo',{id}))?.photo)}>{tr("View evidence")}</button>{evidence&&<img width="180" src={evidence} alt={tr("Return")}/>}</>}
 {admin&&r?.state==='Requested'&&<><input placeholder={tr("Decision reason")} value={reason} onChange={e=>text(e.target.value)}/>
 <button onClick={()=>run('accept',{id,reason},'Received the returned items? This restores stock once.')}>{tr("Accept & restock")}</button>
 <button onClick={()=>run('deny',{id,reason})}>{tr("Decline")}</button></>}
 {admin&&r?.state==='Accepted'&&!r.refunded&&<form onSubmit={e=>{e.preventDefault();run('refund',{id,amount:b.refund/100,...Object.fromEntries(new FormData(e.currentTarget))},'Confirm that the refund has already been sent manually?')}}>
 <input required name="mode" placeholder={tr("Refund method")}/><input required name="reference" placeholder={tr("Transaction reference")}/><button>{tr("Record refund")} {money(b.refund)}</button></form>}
 {admin&&o.delivery&&!o.confirmed&&<button disabled={o.due>Date.now()} onClick={()=>run('confirm',{id},'Finalize retained BV and preview rewards?')}>{tr("Confirm order")}</button>}
 </details>
}
function Share({profile,run,notify}){
  const tr=useText();
 const qr=useRef();
 if(!profile.adult)return <button onClick={()=>run('adult',{confirm:true},'I am at least 18 and wish to join the referral preview.')}>{tr("Join referrals · 18+")}</button>;
 const url=absolute('/ref/'+profile.refCode);
 function poster(){
   const c=document.createElement('canvas');c.width=800;c.height=960;const g=c.getContext('2d');
   g.fillStyle='#effbe8';g.fillRect(0,0,800,960);g.textAlign='center';g.fillStyle='#07532f';g.font='bold 64px Arial';g.fillText('Reyalo Market',400,125);
   g.font='32px Arial';g.fillText('Scan to shop with my referral code',400,210);
   g.drawImage(qr.current,160,260,480,480);g.font='bold 44px Arial';g.fillText(profile.refCode,400,835);
   const a=document.createElement('a');a.href=c.toDataURL();a.download='Reyalo-invite.png';a.click();
 }
 return <><h3>{profile.refCode} · {tr(profile.visits||0)} {tr("visits")}</h3><QRCodeCanvas size={180} marginSize={3} ref={qr} value={url}/>
 <p>{url}</p>
 {[profile.refCode,url].map((v,i)=><button key={v} onClick={()=>navigator.clipboard.writeText(v).then(()=>notify('Copied')).catch(()=>notify('Select the text to copy.'))}>{tr("Copy")} {i?tr('link'):tr('code')}</button>)}
 <button onClick={poster}>{tr("Download poster")}</button> <a href={'https://wa.me/?text='+encodeURIComponent(tr('Shop with my Reyalo link ')+url)}>{tr("Share on WhatsApp ↗")}</a></>
}

export default function Club({role,products=[]}){
  const tr=useText();
 const t=useLanguage();
 const hindi={Overview:'सारांश',Refer:'रेफ़रल',Wallet:'वॉलेट',Gifts:'उपहार',Clubs:'क्लब',Returns:'वापसी',Addresses:'पते',Alerts:'सूचनाएँ',Support:'सहायता',Security:'सुरक्षा'};
 const admin=role==='admin',customer=role==='customer';
 const [data,set]=useState(),[period,change]=useState(()=>month(new Date())),[tab,go]=useState(admin?'Plan':customer?'Overview':'Support');
 const [msg,notify]=useState(''),[busy,lock]=useState(false),[uri,show]=useState(''),[list,store]=useState([]),[unit,pick]=useState(''),[query,search]=useState('');
 const ask=useDialog(),ref=useRef(null),key=useRef('');
 async function load(){
   const r=await fetch('/api/club?month='+period,{cache:'no-store'});
   if(!r.ok)throw Error('Sign in again or refresh.');
   set(await r.json());
 }
 useEffect(()=>{load().catch(e=>notify(e.message));},[period]);
 useEffect(()=>{
   if(customer&&tab==='Wallet')fetch('/api/products').then(r=>r.json()).then(rows=>store(rows.filter(p=>!p.sample&&p.stock))).catch(()=>notify('Products unavailable'));
 },[tab,customer]);
 async function run(action,body={},confirm){
   if(busy||confirm&&!await ask({title:'Please confirm',message:confirm,accept:'Confirm'}))return;
   lock(true);notify('');
   try{
     if(!key.current)key.current=crypto.randomUUID();
     const r=await fetch('/api/club',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...body,key:key.current})});
     const result=await r.json();
     if(!r.ok)throw Error(result.error);
     if(['setup','photo'].includes(action))return result;
     key.current='';
     if(['otp','logoutAll'].includes(action)){location.replace('/dashboard');return}
     await load();notify(({cashAdjust:'Balance updated',withdraw:'Withdrawal on hold',cashApprove:'Withdrawal approved · awaiting transfer',cashReject:'Withdrawal rejected · hold released',cashPaid:'Payment completed'})[action]||'Saved · '+action);
     if(action==='product')location.assign('/admin?section=business');
     return true;
   }catch(e){notify(e.message||'Refresh before retrying.')}
   finally{lock(false)}
 }
 useEffect(()=>{
   function refresh(){if(!document.hidden)load().catch(()=>{})}
   const timer=setInterval(refresh,90000);
   window.addEventListener('focus',refresh);
   return ()=>{clearInterval(timer);window.removeEventListener('focus',refresh)};
 },[period]);
 if(!data)return <p>{tr(msg||'Loading account tools…')}</p>;
 const {profile,plan,orders=[],balance,stats,people=[],notices}=data;
 const requests=data.requests.filter(x=>!x.manual);
 const entries=data.entries.filter(e=>e.manualCash==null);
 const translateTab=k=>t(k,hindi[k]||k);

 const unread=notices.filter(n=>!profile.read||n.date>profile.read).length;
 const tabs=[...(admin?['Plan','Pricing','Orders','Members','Cash Wallet','Review','Clubs','Requests','Reports','Audit']:customer?['Overview','Refer','Wallet','Gifts','Clubs','Returns','Addresses']:[]),'Alerts','Support','Security'];
 const rows=entries.filter(e=>e.period===period&&['Referral','Club','Repurchase'].includes(e.reason.split(' ')[0]));
 const income=sum(rows,'cash')+sum(rows,'credit');
 const next=data.tiers?.[(stats?.tier??-1)+1];
 const ownOrders=orders.filter(o=>o.owner);
 const selected=list.find(p=>p._id===unit);
 const sale=orders.filter(o=>o.period===period),prods=products.filter(p=>!p.sample&&!p.deleted);
 const find=x=>!query||JSON.stringify(x).toLowerCase().includes(query.toLowerCase());
 const security=async e=>{
   e.preventDefault();const fields=Object.fromEntries(new FormData(e.currentTarget));
   if(!profile.twoFactor&&!uri)show((await run('setup',fields))?.uri||'');
   else run('otp',fields,'Change authenticator settings and sign out all devices?');
 };
 async function push(){
   try{
    if(!('serviceWorker' in navigator)||!('PushManager' in window))throw Error();
    await navigator.serviceWorker.register('/sw.js');
    const sw=await navigator.serviceWorker.ready;
    const sub=await sw.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:data.pushKey});
    await run('push',{subscription:sub});
   }catch{notify('Check notification permissions and browser support.')}
 }
 return <section ref={ref} className={s.club}>
  <div className={s.top}><h2>{admin?tr('Business controls'):customer?t('My rewards','मेरे रिवॉर्ड'):tr('Account tools')}</h2>
  <input aria-label={tr("Month")} type="month" value={period} max={month(new Date())} onChange={e=>{if(e.target.value)change(e.target.value)}}/></div>
  {role!=='vendor'&&<p className={s.badge}>{tr("Only manual cash credits are withdrawable. Rewards, gifts and repurchase remain previews.")}</p>}
  <div className={s.tabs}>{tabs.map(t=><button key={t} aria-pressed={tab===t} onClick={()=>{go(t);search('');notify('');show('')}}>{translateTab(t)}{t==='Alerts'?tr(' ('+unread+')'):''}</button>)}</div>
  <div role="status" className={s.status}>{busy?tr('Saving…'):tr(msg)}</div>
  <fieldset disabled={busy}>
  {['Orders','Members','Returns','Audit','Requests'].includes(tab)&&<input type="search" value={query} placeholder={tr("Search records")} onChange={e=>search(e.target.value)}/>}
  {tab==='Plan'&&<Settings plan={plan} run={run}/>}
  {tab==='Pricing'&&<Pricing products={prods} plan={plan} run={run}/>}
  {tab==='Overview'&&<>
   <Cards values={{'Available cash':money(sum(data.entries,'manualCash')),'Month income':money(income),'Pending estimate':money(sum(orders.filter(o=>!o.owner&&!o.confirmed).map(o=>o.bonus),'income')),'Preview cash':money(balance.cash),Repurchase:money(balance.credit),Points:points(balance.points),Referrals:people.length,Active:stats?.active||0,Club:stats?.club||'—','Month BV':stats?.bv||0}}/>
   {next&&<><p>{next.name} · {Math.max(0,next.active-(stats?.active||0))} {tr("more active customers and")} {round(Math.max(0,next.bv-(stats?.bv||0)))} {tr("BV needed")}</p><progress max="1" value={Math.min(1,(stats?.active||0)/next.active,(stats?.bv||0)/next.bv)}/></>}
  </>}
  {tab==='Refer'&&<>
    <Share profile={profile} run={run} notify={notify}/>
    <h3>{tr("Referred customers (")}{people.length})</h3>
    {people.map(p=><p key={p.id}>{p.name} · {p.id}</p>)}
    {orders.filter(o=>!o.owner).map(o=><Order key={o.id} o={o} run={run}/>)}
  </>}
  {(tab==='Returns'||tab==='Orders')&&<>
    <p>{tr("Only verified orders appear. The return period starts after all packages arrive. Bonuses stay pending until confirmation.")}</p>
    {(admin?orders:ownOrders).filter(find).map(o=><Order key={o.id} o={o} admin={admin} run={run} notify={notify}/>)}
  </>}
  {(tab==='Wallet'||tab==='Cash Wallet')&&<CashWallet admin={admin} people={people} requests={data.requests} entries={data.entries} plan={plan} run={run}/>}
  {tab==='Wallet'&&<>
   <h3>{tr('Reward preview')}</h3>
   <Cards values={{'Preview cash':money(balance.cash),Repurchase:money(balance.credit)}}/>
   {balance.credit<plan.minSpend*100&&<p>{tr("You need")} {money(plan.minSpend*100-balance.credit)} {tr("more shopping credit to use the simulator.")}</p>}
   <h3>{tr("Split payment simulator")}</h3>
   <select value={unit} onChange={e=>pick(e.target.value)}><option value="">{tr("Select a product")}</option>{list.map(p=><option value={p._id} key={p._id}>{p.name} · ₹{p.price}</option>)}</select>
   {selected&&<><p>{tr("Credit")} {money(Math.min(balance.credit,selected.price*100))} {tr("· UPI remainder")} {money(Math.max(0,selected.price*100-balance.credit))} · {tr(selected.bv||0)} {tr("BV")}</p>
   <button disabled={!plan.shopping||balance.credit<plan.minSpend*100} onClick={()=>run('spend',{id:unit},'Use preview credit only? No live order or QR will be created.')}>{tr("Simulate purchase")}</button></>}
   <h3>{tr("Activity")}</h3>
   <Print title={tr("Preview statement")}>{entries.map(e=><p key={e._id}>{date(e.date)} · {tr(e.reason)} {tr(e.order||e.request)} {tr("· Cash")} {money(e.cash)} {tr("· Credit")} {money(e.credit)} · {(e.points||0)/1e8} {tr("points")}</p>)}</Print>
   <button onClick={()=>csv(entries,'statement')}>{tr("CSV")}</button>
  </>}
  {tab==='Gifts'&&<><h3>{points(balance.points)} {tr("available points")}</h3>{plan.gifts.map(g=><section key={g.name}><b>{tr(g.name)} · {g.points} {tr("points")}</b>
    <progress max={g.points} value={points(balance.points)}/>
    <button disabled={points(balance.points)<g.points} onClick={()=>run('gift',{name:g.name},'Reserve points for a test claim?')}>{tr("Claim preview")}</button></section>)}</>}
  {['Gifts','Wallet','Requests'].includes(tab)&&<><h3>{tr("Requests (")}{requests.length})</h3>
    {requests.filter(find).map(x=><article key={x._id}><b>{x.name} · {tr(x.type)} · {tr(x.state)}</b>
      <p>{date(x.date)} · {tr(x.gift||x.product||money(-x.values.cash))} {x.gift&&points(-x.values.points)+tr(' points')} {x.product&&tr('Credit '+money(-x.values.credit)+' · UPI '+money(x.remaining))} {x.tax!=null&&tr('Tax '+money(x.tax)+' · Net '+money(x.net))} · {x.note}</p>
      {admin&&(x.state==='Pending'||x.gift&&x.state==='Approved')&&(x.state==='Pending'?['approve','reject']:['dispatch']).map(a=><button key={a} onClick={async()=>{
        const note=await ask({title:a+' preview',field:'Reason or test reference',message:'Test ledger only. No real transfer.',accept:a,limit:120});
        if(note)run(a,{id:x._id,note});
      }}>{tr(a)}</button>)}
    </article>)}</>}
  {tab==='Clubs'&&<>
   <h3>{period} · {data.closed?tr('Closed'):tr('Preview')} {tr("· Confirmed sales only")}</h3>
   {admin?<><Cards values={{Fund:money(stats.fund),Gifts:money(stats.gift),Unallocated:money(stats.held)}}/>
    {stats.pools.map(c=><p key={c.name}>{c.name} · {c.count} {tr("members ·")} {money(c.pool)} · {money(c.each)} {tr("each")}</p>)}
    {stats.members.map(m=><p key={m.id}>{m.id} · {m.active} {tr("buyers ·")} {m.bv} {tr("BV ·")} {tr(m.club)} · {money(m.award)}</p>)}
    <button disabled={data.closed||period>=month(new Date())} onClick={()=>run('close',{period},'Lock this period and issue preview credits once?')}>{tr("Close month")}</button></>:
    <><Print title={data.closed&&stats?.tier>=0?tr('Club certificate · preview'):tr('Club progress')}><b>{profile.name}</b><h3>{period} · {tr(stats?.club||'No tier yet')}</h3><p>{tr(stats?.active||0)} {tr("active ·")} {tr(stats?.bv||0)} {tr("BV ·")} {money(stats?.award)}</p></Print>
    {data.tiers.map(c=><p key={c.name}>{c.name} · {c.active} {tr("buyers ·")} {c.bv} {tr("BV")}</p>)}</>}
  </>}
  {tab==='Members'&&people.filter(find).map(p=><article key={p._id}><b>{p.name} · {tr(p.role)}</b><p>{p._id} · {p.refCode} · {people.filter(x=>x.sponsor===p._id).length} {tr("referrals")}</p>
  <button onClick={()=>run('freeze',{id:p._id},'Change account access and invalidate current sessions?')}>{p.frozen?tr('Restore'):tr('Freeze')}</button></article>)}
  {tab==='Review'&&<>
    <h3>{tr("Payment checks · last 24 hours")}</h3>
    <p>{tr("Review amounts and references before taking action. A flag alone is not evidence of abuse.")}</p>
    {!data.flags.length&&<p>{tr("No unusual payment attempts flagged.")}</p>}
    {data.flags.map(x=><p key={x._id}>{x._id} · {tr(x.attempts)} {tr("submissions ·")} {tr(x.mismatches)} {tr("amount mismatches ·")} {tr(x.rejected)} {tr("rejected")}</p>)}
    {orders.filter(x=>x.settled&&x.bonus.refund>0).map(x=><p key={x.id}>#{x.id} {tr("· Review previous payout against refunded items")}</p>)}
  </>}
  {tab==='Audit'&&data.audit.filter(find).map(a=><details key={a._id}><summary>{date(a.date)} · {tr(a.action)}</summary>{tr(a.actor)} · {tr(a.target)}<p>{JSON.stringify(a.detail)}</p></details>)}
  {tab==='Reports'&&<>
    <h3>{tr("Estimated operating result")}</h3>
    <Cards values={{Commission:money(sum(sale,'commission')*100),'Preview allocations':money(sale.reduce((n,x)=>n+x.bonus.income+x.bonus.club+x.bonus.gift,0)),Expenses:money(sum(data.costs,'cents')),'Estimate after allocations':money(sale.reduce((n,x)=>n+Math.round((x.commission||0)*100)-x.bonus.income-x.bonus.club-x.bonus.gift,0)-sum(data.costs,'cents'))}}/>
    <form onSubmit={e=>{e.preventDefault();run('expense',{label:e.target.elements.label.value,cents:Math.round(e.target.elements.amount.value*100),period},'Record an expense for '+period+'?')}}>
      <input name="label" required placeholder={tr("Expense name")}/><input name="amount" type="number" required min=".01" step=".01" placeholder={tr("₹ Amount")}/><button>{tr("Record expense")}</button>
    </form>
    {data.costs.map(x=><p key={x._id}>{x.label} · {money(x.cents)}</p>)}
    <p>{tr("Confirmed in")} {period} {tr("· Sale totals before operating costs. Export amounts use paise and points use 10⁻⁸ units.")}</p>
    <Cards values={{Sales:money(sum(sale,'total')*100-sum(sale.map(o=>o.bonus),'refund')),BV:round(sum(sale.map(o=>o.bonus),'bv')),Income:money(income),Refunds:money(sum(sale.map(o=>o.bonus),'refund')),'Simulated TDS':money(sum(requests.filter(x=>x.state==='Approved'&&month(x.reviewed)===period),'tax'))}}/>
    {Array.from(new Set(sale.map(x=>new Date(+new Date(x.confirmed)+19800000).toISOString().slice(0,10)))).map(d=><p key={d}>{d} · {money(sale.filter(x=>new Date(+new Date(x.confirmed)+19800000).toISOString().startsWith(d)).reduce((n,o)=>n+Math.round(o.total*100)-o.bonus.refund,0))}</p>)}
    {Object.entries({orders:sale,ledger:entries,requests,members:stats.members,clubs:stats.pools,accounts:people,costs:data.costs}).map(([k,v])=><button key={k} onClick={()=>csv(v,k)}>{tr(k)} {tr("CSV")}</button>)}
  </>}

  {tab==='Addresses'&&<>
   <form onSubmit={e=>{e.preventDefault();run('address',{address:e.target.elements.address.value})}}><textarea name="address" required placeholder={tr("Delivery address with PIN code")}/><button>{tr("Save default")}</button></form>
   {(profile.addresses||[]).map(a=><p key={a}>{a}<button onClick={()=>run('address',{address:a})}>{tr("Use")}</button><button onClick={()=>run('removeAddress',{address:a})}>{tr("Remove")}</button></p>)}</>}
  {tab==='Alerts'&&<>
    {admin&&<form onSubmit={e=>{e.preventDefault();run('announce',Object.fromEntries(new FormData(e.currentTarget)),'Send this in-app notification to the selected audience?')}}>
      <select name="id"><option value="">{tr("All customers")}</option>{prods.map(p=><option key={p._id} value={p._id}>{tr("Buyers of")} {p.name}</option>)}</select>
      <textarea required name="text" maxLength={200}/><button>{tr("Send update")}</button></form>}
    {data.pushKey&&<><button onClick={push}>{tr("Enable browser alerts")}</button>
     <button onClick={async()=>{const reg=await navigator.serviceWorker?.getRegistration();const sub=await reg?.pushManager?.getSubscription();if(sub){await sub.unsubscribe();await run('unsubscribe',{endpoint:sub.endpoint})}else notify('No browser subscription.')}}>{tr("Disable browser alerts")}</button></>}
    <button onClick={()=>run('read')}>{tr("Mark read")}</button>
    {notices.map(n=><p key={n._id}>{date(n.date)} · {tr(n.message)}</p>)}</>}
  {tab==='Support'&&<>
    {!admin&&<form onSubmit={e=>{e.preventDefault();run('ticket',{text:e.target.elements.text.value})}}><textarea name="text" required placeholder={tr("Describe the issue. Do not include passwords or PINs.")}/><button>{tr("Open ticket")}</button></form>}
    {data.tickets.map(t=><article key={t._id}>{date(t.date)} · {t.name}<p>{t.text}</p>{t.reply|| (admin?<form onSubmit={e=>{e.preventDefault();run('reply',{id:t._id,text:e.target.elements.text.value})}}><textarea name="text" required/><button>{tr("Reply")}</button></form>:'Awaiting reply')}</article>)}</>}
  {tab==='Security'&&<>
    <button onClick={()=>run('logoutAll',{},'Log out on all devices including this one?')}>{tr("Log out everywhere")}</button>
    {admin&&<form onSubmit={security}><h3>{tr("Authenticator ·")} {profile.twoFactor?tr('Enabled'):tr('Off')}</h3>
      <input type="password" name="password" required placeholder={tr("Current password")} autoComplete="current-password"/>
      {uri&&<><p>{tr("Scan with your authenticator and keep a secure backup before enabling.")}</p><QRCodeSVG value={uri} size={200} marginSize={4}/></>}
      {(profile.twoFactor||uri)&&<input required name="code" placeholder={tr("6-digit code")}/>}
      <button>{profile.twoFactor?tr('Disable 2FA'):uri?tr('Enable 2FA'):tr('Generate authenticator QR')}</button></form>}
    <h3>{tr("Recent logins")}</h3>{profile.logins?.slice().reverse().map((l,i)=><p key={i}>{date(l.date)} · {l.device}</p>)}</>}
  </fieldset>
 </section>
}
