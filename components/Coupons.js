'use client';
import {useEffect,useState} from 'react';
import {useDialog} from './ActionDialog';
import {useText} from './Language';
import {dayIST} from '../lib/coupons';
import s from './Coupons.module.css';

export default function Coupons({admin=false,initialSearch="",products,vendors=[]}){
 const tr=useText(),ask=useDialog();
 const [rows,set]=useState([]),[edit,choose]=useState(null),[busy,lock]=useState(false),[msg,notice]=useState(''),[search,filter]=useState(initialSearch);
 const options=products.filter(p=>p.approved&&!p.sample&&!p.deleted);
 async function load(){
   const res=await fetch('/api/coupons?manage=1',{cache:'no-store'});
   if(!res.ok)throw Error('Could not load coupons.');
   set(await res.json());
 }
 useEffect(()=>{load().catch(e=>notice(e.message))},[]);
 async function save(action,c,fields={}){
   if(busy)return;
   if(action==='delete'&&!await ask({title:'Delete coupon?',message:c.name+' · '+c.code,warning:true,accept:'Delete'}))return;
   lock(true);notice('');
   try{
    const res=await fetch('/api/coupons',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,id:c._id,version:c.version,...fields})});
    if(!res.ok)throw Error((await res.json()).error);
    choose(null);await load();notice('Coupons updated.');
   }catch(e){notice(e.message)}finally{lock(false)}
 }
 function submit(e){
   e.preventDefault();
   const fields=Object.fromEntries(new FormData(e.currentTarget));
   for(const k of ['value','cap','minQty','limit','perUser'])fields[k]=Number(fields[k]);
   fields.active=fields.active==='on';
   save(edit._id?'edit':'create',edit,fields);
 }
 const groups=new Map();
 for(const c of rows){
   const vendor=vendors.find(v=>v._id===c.vendor);
   const title=c.name+(vendor?' · '+(vendor.storeName||vendor.name):'');
   if(![title,c.code,c.product].join(' ').toLowerCase().includes(search.trim().toLowerCase()))continue;
   if(!groups.has(c.product))groups.set(c.product,{title,coupons:[]});
   groups.get(c.product).coupons.push(c);
 }
 return <div className={s.manager}>
  <div className={s.head}><h2>{tr('Product coupons')}</h2>
   {!admin&&<button disabled={busy||!options.length} onClick={()=>{choose({});notice('')}}>＋ {tr('Create coupon')}</button>}
  </div>
  <p>{tr('The seller funds the discount. Commission and BV use the reduced price.')}</p>
  {!admin&&!options.length&&<p>{tr('Select an approved product.')}</p>}
  {msg&&<p role="status">{tr(msg)}</p>}
  {edit&&<form key={edit._id||'new'} onSubmit={submit}>
   {edit._id?<strong>{edit.name}</strong>:<label>{tr('Product')}<select name="product" required defaultValue=""><option value="">{tr('Select a product')}</option>{options.map(p=><option key={p._id} value={p._id}>{p.name} · ₹{p.price} · #{p._id.slice(-6)}</option>)}</select></label>}
   <div className={s.fields}>
    <label>{tr('Coupon code')}<input name="code" required defaultValue={edit.code} maxLength={24} minLength={3} placeholder="SAVE10" autoCapitalize="characters"/></label>
    <label>{tr('Discount type')}<select name="kind" defaultValue={edit.kind||'percent'}><option value="percent">{tr('Percentage')} (%)</option><option value="fixed">{tr('Fixed per item')} (₹)</option></select></label>
    {[['value','Discount',10],['cap','Maximum ₹ per order (0 = no cap)',0],['minQty','Minimum quantity',1],['limit','Total uses',100],['perUser','Uses per customer',1]].map(([key,label,v],i)=>
      <label key={key}>{tr(label)}<input type="number" required name={key} step={i<2?'.01':'1'} min={i===1?0:i===0?0.01:1} defaultValue={edit[key]??v}/></label>)}
    <label>{tr('Start date')}<input type="date" required name="start" defaultValue={edit.start||dayIST()}/></label>
    <label>{tr('End date')}<input type="date" required name="end" defaultValue={edit.end||dayIST(Date.now()+30*86400000)}/></label>
   </div>
   <label><input type="checkbox" name="active" defaultChecked={edit.active??true}/> {tr('Active')}</label>
   <button disabled={busy}>{tr('Save coupon')}</button> <button type="button" disabled={busy} onClick={()=>choose(null)}>{tr('Cancel')}</button>
  </form>}
  <input type="search" placeholder={tr('Search products or codes')} aria-label={tr('Search products or codes')} value={search} onChange={e=>filter(e.target.value)}/>
  {!groups.size&&<p>{tr('No matching coupons.')}</p>}
  {[...groups].map(([id,{title,coupons}])=><article key={id}>
    <h3>{title}</h3><small>#{id}</small>
    {coupons.map(c=><div key={c._id} className={s.row}>
     <div><strong>{c.code}</strong> · {c.kind==='percent'?c.value+'%':'₹'+c.value+' '+tr('each')} · {tr(!c.active?'Paused':c.end<dayIST()?'Expired':c.start>dayIST()?'Scheduled':c.used>=c.limit?'Limit reached':'Active')}
      <p>{c.start} → {c.end} IST · {tr('Minimum quantity')} {c.minQty} · {tr('Uses per customer')} {c.perUser}{c.cap?' · '+tr('Max discount')+' ₹'+c.cap:''}</p>
      <small>{tr('Verified')} {c.verified} · {tr('Reserved')} {c.used-c.verified} · {tr('Total uses')} {c.used}/{c.limit} · {tr('Discount')} ₹{c.discount.toFixed(2)}</small>
     </div>
     <div><button disabled={busy} onClick={e=>{choose(c);notice('');e.currentTarget.closest('article').parentElement.scrollIntoView({block:'start'})}}>{tr('Edit')}</button>
     <button disabled={busy} onClick={()=>save('toggle',c)}>{tr(c.active?'Pause':'Activate')}</button>
     {!admin&&<button disabled={busy} onClick={()=>save('delete',c)}>{tr('Delete')}</button>}</div>
    </div>)}
  </article>)}
 </div>
}
