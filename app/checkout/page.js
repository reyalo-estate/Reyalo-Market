'use client';
import { contactNumber } from '../../lib/contact.js';

import { useEffect, useState } from 'react';
import {useProductReturn,rememberProduct} from '../../lib/productReturn';
import {money,pieces,total,enquiryLink} from './cart';
import s from './cart.module.css';

export default function Cart() {
  const [cart,setCart]=useState(null);
  const [products,setProducts]=useState([]);
  const [question,setQuestion]=useState('');
  const [loaded,setLoaded]=useState(false);
  useEffect(()=>{
    function sync(){setCart(JSON.parse(localStorage.cart || '[]'))}
    sync();
    window.addEventListener('storage',sync);
    window.addEventListener('pageshow',sync);
    fetch('/api/products').then(r=>r.json()).then(data=>{
      if(Array.isArray(data))setProducts(data);
    }).catch(()=>{}).finally(()=>setLoaded(true));
    return ()=>{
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
  if(!cart || !loaded)return <p className="list-loading">Loading cart…</p>;
  const catalog=new Map(products.map(p=>[p._id,p]));
  const items=cart.map(i=>({...i,...catalog.get(i.id),sample:i.id.startsWith('sample-')}));
  return <div className={s.cart}>
    <div className={s.heading}><h1>My cart <span>{pieces(items)}</span></h1><a href="/#products">← Continue shopping</a></div>
    {!items.length?<div className={s.empty}><img src="/trolley.png" width="100" alt=""/><h2>Your cart is empty</h2><a href="/#products">Explore products →</a></div>:
    <div className={s.layout}>
      <section>
        {items.map(i=>{
          const href=catalog.has(i.id)?'/product/'+i.id:undefined;
          return <article key={i.id} className={s.item}>
            <a onClick={rememberProduct} href={href} aria-label={'View '+i.name} className={s.photo}>
              {i.sample&&!i.image&&i.tile!=null?<div style={{backgroundPosition:(i.tile%4)*100/3+'% '+Math.floor(i.tile/4)*100/3+'%'}}/>:<img src={i.image||'/trolley.png'} alt=""/>}
            </a>
            <div>
              <small>{i.category}{i.sample?' · Sample':''}</small>
              <h2><a onClick={rememberProduct} href={href}>{i.name}</a></h2>
              <p>{i.description}</p>
              <b>{money(i.price)} each</b>
              {loaded&&(!catalog.has(i.id)||(!i.sample&&(!i.stock||i.qty>i.stock)))&&<p role="alert">{i.stock?'Only '+i.stock+' in stock':'Currently unavailable'}</p>}
            </div>
            <div className={s.controls}>
              <strong>{money(i.qty*i.price)}</strong>
              <div>
                <button disabled={i.qty<=1} aria-label={'Decrease '+i.name} onClick={()=>change(i.id,-1)}>−</button>
                <output>{i.qty}</output>
                <button disabled={!catalog.has(i.id)||(!i.sample&&(!i.stock||i.qty>=i.stock))} aria-label={'Increase '+i.name} onClick={()=>change(i.id,1)}>+</button>
              </div>
              <button onClick={()=>save(cart.filter(x=>x.id!==i.id))}>Remove</button>
            </div>
          </article>
        })}
      </section>
      <aside className={s.summary}>
        <h2>Cart summary</h2>
        <div aria-live="polite">
          <p>Products <b>{items.length}</b></p>
          <p>Total quantity <b>{pieces(items)}</b></p>
          <p className={s.total}>Cart value <strong>{money(total(items))}</strong></p>
        </div>
        <label>Your question (optional)
          <textarea value={question} maxLength={400} onChange={e=>setQuestion(e.target.value)} rows="3" placeholder="Ask about price, availability or delivery…"/>
        </label>
        <a className={s.whatsapp} href={enquiryLink(items,question)} target="_blank" rel="noopener noreferrer">
          <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <path d="M3 21l1.4-5A9.5 9.5 0 1 1 8 20Z"/>
            <path fill="currentColor" stroke="none" d="M8 6.8q1-1 2 2l.3 1-1.1 1q1 2.5 4.1 3.7l1.2-1.5 2.8 1.3q.5 2.7-2.8 3C9 16 4.2 9.5 8 6.8"/>
          </svg>Enquire on WhatsApp
        </a>
        <small>Tap Send in WhatsApp to reach Reyalo Market at {contactNumber}. Our team checks with the vendor and replies to you.</small>
      </aside>
    </div>}
  </div>;
}


