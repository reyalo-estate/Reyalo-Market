'use client';
import {useText} from '../../components/Language';

import {useLanguage} from '../../components/Extras';
import {CouponBadge,useOffers} from '../../components/Offers';
import Delivery from '../../components/Delivery';
import {productPath} from '../../lib/seo';
import { contactNumber } from '../../lib/contact.js';

import { useEffect, useState } from 'react';
import {useProductReturn,rememberProduct} from '../../lib/productReturn';
import {money,pieces,total,payable,enquiryLink} from './cart';
import s from './cart.module.css';

export default function Cart() {
  const tr=useText();
  const t=useLanguage();
  const [user,setUser]=useState();
  const offers=useOffers();
  const customer=user?.role==='customer';
  const [single,setSingle]=useState('');
  const [open,setOpen]=useState(false);
  const [catalogError,setCatalogError]=useState(false);

  const [cart,setCart]=useState(null);
  const [products,setProducts]=useState([]);
  const [question,setQuestion]=useState('');
  const [loaded,setLoaded]=useState(false);
  useEffect(()=>{
    function sync(){setCart(JSON.parse(localStorage.cart || '[]'))}
    sync();
    let active=true;
    async function checkLogin(){
      try{
        const res=await fetch('/api/auth',{cache:'no-store'});
        if(!res.ok)throw Error();
        const data=await res.json();
        if(active)setUser(data.user||null);
      }catch{if(active)setUser(false);}
    }
    checkLogin();
    window.addEventListener('focus',checkLogin);
    window.addEventListener('storage',sync);
    window.addEventListener('pageshow',sync);
    fetch('/api/products').then(r=>r.json()).then(data=>{
      if(!Array.isArray(data))throw Error();
      setProducts(data);
    }).catch(()=>setCatalogError(true)).finally(()=>setLoaded(true));
    return ()=>{
      active=false;
      window.removeEventListener('focus',checkLogin);
      window.removeEventListener('storage',sync);
      window.removeEventListener('pageshow',sync);
    };
  },[]);
  function save(next){
    setCart(next);
    localStorage.cart=JSON.stringify(next);
    window.dispatchEvent(new Event('cartchange'));
  }
  function change(id,delta){
    save(cart.map(i=>i.id===id?{...i,qty:i.qty+delta}:i));
  }
  useProductReturn(loaded && !!cart);
  if(!cart || !loaded)return <p className="list-loading">{tr("Loading cart…")}</p>;
  const catalog=new Map(products.map(p=>[p._id,p]));
  const items=cart.map(i=>({...i,...catalog.get(i.id),sample:i.id.startsWith('sample-')}));
  const ready=payable(items.filter(i=>catalog.has(i.id)));
  const selected=single?ready.filter(i=>i.id===single):ready;
  return <div className={s.cart}>
    <div className={s.heading}><h1>{t('My cart','मेरा कार्ट')} <span>{pieces(items)}</span></h1><a href="/#products">{tr("← Continue shopping")}</a></div>
    {!items.length?<div className={s.empty}><img src="/trolley.png" width="100" alt=""/><h2>{tr("Your cart is empty")}</h2><a href="/#products">{tr("Explore products →")}</a></div>:
    <div className={s.layout}>
      <section>
        {items.map(i=>{
          const href=catalog.has(i.id)?productPath(i):undefined;
          return <article key={i.id} className={s.item}>
            <a onClick={rememberProduct} href={href} aria-label={'View '+i.name} className={s.photo}>
              {i.sample&&!i.image&&i.tile!=null?<div style={{backgroundPosition:(i.tile%4)*100/3+'% '+Math.floor(i.tile/4)*100/3+'%'}}/>:<img src={i.image||'/trolley.png'} alt=""/>}
            </a>
            <div>
              <small>{tr(i.category)}{i.sample?tr(' · Sample'):''}</small>
              <h2><a onClick={rememberProduct} href={href}>{i.name}</a></h2>
              <CouponBadge offers={offers} id={i.id}/>
              <p>{tr(i.description)}</p>
              <b>{money(i.price)} {tr("each")}</b>
              {loaded&&(!catalog.has(i.id)||(!i.sample&&(!i.stock||i.qty>i.stock)))&&<p role="alert">{i.stock?tr('Only '+i.stock+' in stock'):tr('Currently unavailable')}</p>}
            </div>
            <div className={s.controls}>
              <strong>{money(i.qty*i.price)}</strong>
              <div>
                <button disabled={i.qty<=1} aria-label={'Decrease '+i.name} onClick={()=>change(i.id,-1)}>−</button>
                <output>{i.qty}</output>
                <button disabled={!catalog.has(i.id)||(!i.sample&&(!i.stock||i.qty>=i.stock))} aria-label={'Increase '+i.name} onClick={()=>change(i.id,1)}>+</button>
              </div>
              <button onClick={()=>save(cart.filter(x=>x.id!==i.id))}>{tr("Remove")}</button>
            </div>
            {customer&&<div className={s.actions}>
              <a href={enquiryLink([i],question,tr)} target="_blank" rel="noopener noreferrer">{tr("WhatsApp")}</a>
              {ready.includes(i)?<button type="button" className={s.buy} onClick={()=>{setSingle(i.id);setOpen(true)}}>{tr("Buy now")}</button>:<small>{tr("Enquiry only")}</small>}
            </div>}
          </article>
        })}
      </section>
      <aside className={s.summary}>
        <h2>{t('Cart summary','कार्ट का सारांश')}</h2>
        <div aria-live="polite">
          <p>{tr("Products")} <b>{items.length}</b></p>
          <p>{tr("Total quantity")} <b>{pieces(items)}</b></p>
          <p className={s.total}>{tr("Cart value")} <strong>{money(total(items))}</strong></p>
        </div>
        <label>{tr("Your question (optional)")}
          <textarea value={question} maxLength={400} onChange={e=>setQuestion(e.target.value)} rows="3" placeholder={tr("Ask about price, availability or delivery…")}/>
        </label>
        <a className={s.whatsapp} href={enquiryLink(items,question,tr)} target="_blank" rel="noopener noreferrer">
          <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <path d="M3 21l1.4-5A9.5 9.5 0 1 1 8 20Z"/>
            <path fill="currentColor" stroke="none" d="M8 6.8q1-1 2 2l.3 1-1.1 1q1 2.5 4.1 3.7l1.2-1.5 2.8 1.3q.5 2.7-2.8 3C9 16 4.2 9.5 8 6.8"/>
          </svg>{tr("Enquire on WhatsApp")}
        </a>
        <small>{tr("Tap Send in WhatsApp to reach Reyalo Market at")} {contactNumber}{tr(". Our team checks with the vendor and replies to you.")}</small>
        {catalogError&&<p role="alert">{tr("Stock could not be loaded.")} <a href="/checkout">{tr("Retry")}</a></p>}
        {user===undefined?<p>{tr("Checking sign-in…")}</p>:user===false?<p role="alert">{tr("Could not check sign-in.")} <a href="/checkout">{tr("Retry")}</a></p>:
          !customer?<>{ready.length>0&&<a className={s.buy} href={user?'/dashboard':'/buy?cart=1'}>{tr('Buy Now')} · {money(total(ready))} →</a>}<p>{user?tr('Switch to a customer account'):tr('Sign in as a customer')} {tr("to buy with UPI.")}</p></>:
          <>
            {ready.length!==items.length&&<p>{tr("Samples and unavailable items are enquiry only. They are excluded from payment.")}</p>}
            <button type="button" style={{width:'100%',marginTop:14}} className={s.buy} disabled={!ready.length} onClick={()=>{setSingle('');setOpen(true)}}>
              {ready.length?tr('Buy Now')+' · '+money(total(ready))+' →':tr('No items available for UPI')}
            </button>
            {open&&<Delivery items={selected} user={user} close={()=>setOpen(false)}/>}
          </>}
      </aside>
    </div>}
  </div>;
}


