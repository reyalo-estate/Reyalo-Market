'use client';
import {useEffect,useRef,useState} from 'react';
import {useText} from './Language';
import {CouponPicker,useCouponSelection} from './Offers';
import {money,total} from '../app/checkout/cart';
import {track} from '../lib/analytics';
import s from './Delivery.module.css';

export default function Delivery({items,user,close}){
 const tr=useText(), ref=useRef(null), lock=useRef(false);
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const [saved,setSaved]=useState('');
 const {lines,apply}=useCouponSelection(items);
 const payable=total(lines.map(({item,discount})=>discount?{...item,...discount}:item));
 const savings=(Math.round(total(items)*100)-Math.round(payable*100))/100;
 const addresses=[...new Set([user.address,...(user.addresses||[])].filter(a=>a&&a.length<=320&&/\b[1-9]\d{5}\b/.test(a)))];
 useEffect(()=>{
   const dialog=ref.current,old=document.body.style.overflow;
   dialog.showModal();document.body.style.overflow='hidden';
   return ()=>{dialog.close();document.body.style.overflow=old};
 },[]);
 async function reserve(e){
   e.preventDefault();
   if(lock.current||!items.length)return;
   const {phone,...delivery}=Object.fromEntries(new FormData(e.currentTarget));
   lock.current=true;setBusy(true);setError('');
   try{
     const res=await fetch('/api/payments',{method:'POST',headers:{'Content-Type':'application/json'},
       body:JSON.stringify({phone,delivery,items:lines.map(({id,item,c,discount})=>({product:id,qty:item.qty,price:item.price,
         coupon:c?{id:c._id,version:c.version,price:discount.price,bv:discount.bv}:undefined}))})});
     const result=await res.json();
     if(!res.ok||!result._id)throw Error(result.error||'Could not start payment.');
     track('begin_checkout',result.items);
     location.assign('/buy?order='+encodeURIComponent(result._id));
   }catch(err){setError(err.message);lock.current=false;setBusy(false)}
 }
 return <dialog ref={ref} className={s.modal} aria-labelledby="delivery-title" onCancel={e=>{e.preventDefault();if(!busy)close()}}>
   <header><div><small>01 · {tr('Delivery details')}　→　02 · {tr('UPI payment')}</small>
     <h2 id="delivery-title">{tr('Where should we deliver?')}</h2></div>
     <button type="button" disabled={busy} aria-label={tr('Close')} onClick={close}>×</button></header>
   <form onSubmit={reserve}>
    <div className={s.fields}>
     <label>{tr('Full name')}<input name="recipient" autoComplete="name" required maxLength={60} defaultValue={user.name} pattern=".*\S.*"/></label>
     <label>{tr('Mobile number')}<input name="phone" autoComplete="tel" type="tel" inputMode="tel" required defaultValue={user.phone} pattern="(?:\+91[ ]?)?[0-9]{10}" placeholder="9876543210"/></label>
     {addresses.length>0&&<label className={s.wide}>{tr('Saved address')}<select value={saved} onChange={e=>setSaved(e.target.value)}><option value="">{tr('Enter a new address')}</option>{addresses.map(a=><option key={a} value={a}>{a}</option>)}</select></label>}
     <label className={s.wide}>{tr('House, street and locality')}<textarea key={saved} readOnly={!!saved} name="street" rows={2} required maxLength={saved?400:140} autoComplete="street-address" defaultValue={saved}/></label>
     {!saved&&<>
      <label>{tr('City / District')}<input required name="city" autoComplete="address-level2" maxLength={45}/></label>
      <label>{tr('State')}<input required name="state" autoComplete="address-level1" maxLength={45}/></label>
      <label>{tr('PIN code')}<input required name="pin" inputMode="numeric" autoComplete="postal-code" maxLength={6} pattern="[1-9][0-9]{5}"/></label>
      <label>{tr('Landmark (optional)')}<input name="landmark" maxLength={60}/></label>
     </>}
    </div>
    <section><h3>{tr('Order summary')}</h3>
     {lines.map(line=><article key={line.id}>
       <img src={line.item.image||'/trolley.png'} width="40" height="40" alt=""/>
       <span>{line.item.name}<small>{line.item.qty} × {money(line.item.price)}</small></span>
       <b>{money(total([line.item]))}</b>
       <section className={s.offers}><CouponPicker line={line} apply={apply}/></section>
     </article>)}
     {savings>0&&<div><span>{tr('Coupon savings')}</span><strong>−{money(savings)}</strong></div>}
     <div><strong>{tr('Total payable')}</strong><strong>{money(payable)}</strong></div>
     <p>{tr('Review your details before continuing to UPI. No money is deducted yet.')}</p>
     {error&&<p role="alert">{tr(error)} <a href="/dashboard">{tr('My Account')}</a></p>}
     <button disabled={busy||!items.length}>{busy?tr('Reserving items…'):tr('Continue to payment')+' · '+money(payable)+' →'}</button>
    </section>
   </form>
 </dialog>
}
