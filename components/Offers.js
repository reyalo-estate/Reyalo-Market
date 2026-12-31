'use client';
import {useEffect,useState} from 'react';
import {quoteCoupon} from '../lib/coupons';
import {useText} from './Language';
import s from './Coupons.module.css';

export function useOffers(){
 const [offers,set]=useState([]);
 useEffect(()=>{
   let active=true;
   fetch('/api/coupons',{cache:'no-store'}).then(r=>r.json()).then(rows=>{
     if(active&&Array.isArray(rows))set(rows);
   }).catch(()=>{});
   return ()=>{active=false};
 },[]);
 return offers;
}
const key=id=>'reyalo.coupon.'+id;
function remember(id,c){
 try{
   if(c)sessionStorage.setItem(key(id),c._id+':'+c.version);
   else sessionStorage.removeItem(key(id));
 }catch{}
}
export function useCouponSelection(items){
 const offers=useOffers(),[chosen,set]=useState({});
 useEffect(()=>{
   const init={};
   try{for(const c of offers)if(sessionStorage.getItem(key(c.product))===c._id+':'+c.version)init[c.product]=c}catch{}
   set(init);
 },[offers]);
 function apply(id,c){
   remember(id,c);set(prev=>({...prev,[id]:c}));
 }
 const lines=items.map(item=>{
   const id=item._id||item.id;
   const c=chosen[id],discount=c&&quoteCoupon(item,c);
   return {item,id,options:offers.filter(o=>o.product===id),discount,c:discount?c:null};
 });
 return {lines,apply};
}
export function CouponBadge({offers,id}){
 const tr=useText();
 return offers.some(c=>c.product===id)?<small className={s.badge}>{tr('Coupon available')}</small>:null;
}
export function CouponPicker({line,apply,details=false}){
 const tr=useText(),[code,change]=useState(''),[msg,note]=useState('');
 const {id,item,options,discount,c}=line;
 if(!options.length)return null;
 function select(candidate){
   if(!candidate||!quoteCoupon(item,candidate)){note('Check the code and minimum quantity.');return}
   apply(id,candidate);note('');change('');
 }
 return <aside className={s.picker}>
  {c?<><strong>{c.code} · {tr('You save')} ₹{discount.couponDiscount}</strong>
   <small>₹{discount.price} {tr('each')} · {discount.bv} BV</small>
   <button type="button" onClick={()=>{apply(id,null);note('')}}>{tr('Remove coupon')}</button></>:
   <>
   <strong>{tr('Product coupons')}</strong>
   {options.map(o=><div key={o._id}>
     <small><b>{o.code}</b> · {o.kind==='percent'?o.value+'%':'₹'+o.value+' '+tr('each')} · {tr('Minimum quantity')} {o.minQty}{o.cap?' · '+tr('Max discount')+' ₹'+o.cap:''} · {tr('End date')} {o.end}</small>
     <button type="button" disabled={!quoteCoupon(item,o)} onClick={()=>select(o)}>{tr('Apply')} {o.code}</button>
     {details&&<button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(o.code);note('Copied')}catch{note(o.code)}}}>{tr('Copy code')}</button>}
   </div>)}
   {!details&&<><input value={code} maxLength={24} autoComplete="off" aria-label={tr('Coupon code')+' '+item.name} placeholder={tr('Coupon code')} onChange={e=>change(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();select(options.find(o=>o.code===code.trim().toUpperCase()))}}}/>
    <button type="button" disabled={!code.trim()} onClick={()=>select(options.find(o=>o.code===code.trim().toUpperCase()))}>{tr('Apply coupon')}</button></>}
   </>}
   {msg&&<small role="status">{tr(msg)}</small>}
 </aside>
}
export function ProductOffers({item}){
 const {lines,apply}=useCouponSelection([item]);
 return <CouponPicker line={lines[0]} apply={apply} details/>;
}
