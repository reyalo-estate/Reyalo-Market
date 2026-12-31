'use client';
import {useText} from '../../components/Language';

import Delivery from '../../components/Delivery';
import {rememberCheckout,verifiedPurchase} from '../../lib/analytics';
import {useDialog} from '../../components/ActionDialog';
import {useState,useEffect} from 'react';
import {whatsappUrl} from '../../lib/contact';
import {adminUpi,payeeName} from '../../lib/upi';
import {total as sum,payable,enquiryLink,money} from '../checkout/cart';
import UpiOptions from './UpiOptions';
import AuthForm from '../dashboard/AuthForm';
import s from '../../components/Payments.module.css';

export default function Buy({searchParams:q}){
  const tr=useText();
  const [open,setOpen]=useState(true);
  const ask=useDialog();
  const [lines,setLines]=useState(null),[user,setUser]=useState(),[order,setOrder]=useState(null);
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[login,setLogin]=useState(false);
  const [now,setNow]=useState(Date.now);
  const qty=Math.max(1,Math.floor(Number(q.qty)||1));
  useEffect(()=>{
    const timer=setInterval(()=>setNow(Date.now()),1000);
    async function init(){
      try{
        const {user}=await fetch('/api/auth').then(r=>r.json());
        setUser(user);
        if(q.order){
          const orders=await fetch('/api/payments?order='+encodeURIComponent(q.order),{cache:'no-store'}).then(r=>r.json());
          const o=user?.role==='customer'&&orders.find?.(x=>x._id===q.order);
          if(!o)throw Error();
          verifiedPurchase(o);setOrder(o);
        }else{
          const products=await fetch('/api/products').then(r=>r.json());
          if(q.cart==='1'){
            const catalog=new Map(products.map(p=>[p._id,p]));
            const cart=JSON.parse(localStorage.cart||'[]');
            const selected=payable(cart.filter(i=>catalog.has(i.id)).map(i=>({...catalog.get(i.id),id:i.id,qty:i.qty})));
            if(!selected.length)throw Error();
            setLines(selected);
            return;
          }
          const p=products.find(x=>x._id===q.product);
          if(!p)throw Error();
          setLines([{...p,qty}]);
        }
      }catch{setError('Item unavailable. Open My Account for existing orders.');}
    }
    init();
    return ()=>clearInterval(timer);
  },[q.product,q.order,q.cart,qty]);
  async function send(e,action){
    e.preventDefault();
    if(busy)return;
    setBusy(true);setError('');
    try{
      const data=action==='cancel'?new FormData():new FormData(e.currentTarget);
      data.set('id',order._id);
      data.set('action',action);
      if(!data.get('proof')?.size)data.delete('proof');
      const res=await fetch('/api/payments',{method:'PATCH',body:data});
      const result=await res.json();
      if(!res.ok)return setError(result.error);
      if(action==='cancel'){location.assign('/dashboard');return;}
      setOrder(result);
      history.replaceState(null,'','/buy?order='+result._id);

      if(action==='submit'){rememberCheckout(result);location.assign(message(result));}
    }catch{setError('Check My Account before retrying. Never pay twice.');}
    finally{setBusy(false);}
  }
  const items=order?.items||lines;
  const total=order?.total??sum(items||[]);
  const message=o=>o?whatsappUrl+'?text='+encodeURIComponent(
    tr('Please check my UPI payment for Reyalo order ')+o._id+' · '+o.items.map(i=>i.name+' × '+i.qty).join(', ')+' · '+money(o.total)+tr(' · UTR ending ')+o.utr.slice(-4)
  ):enquiryLink(items,'',tr);
  const left=order?Math.ceil((Date.parse(order.expiresAt)-now)/1000):0;
  return <div className={s.checkout}>
    <a href="/dashboard">{tr("My Account →")}</a>
    <h1>{order?tr('UPI payment'):tr('Buy Now')}</h1>
    {items?<div className={s.grid}>
      <section className={s.box}>
        <small>{tr("ORDER SUMMARY")}</small>
        {items.map(i=><div key={i.product||i._id}><h2>{i.name}</h2>{i.couponCode&&<small>{i.couponCode} · {tr("Coupon savings")} {money(i.couponDiscount)} · {i.bv} BV {tr("each")}</small>}
          <p>{i.qty} × {money(i.price)} = <strong>{money(i.qty*i.price)}</strong></p></div>)}
        <h2>{tr("Total ₹")}{total.toLocaleString('en-IN')}</h2>
        {order?<><strong>{order.store}</strong><p>{tr("Order #")}{order._id}</p><b>{tr(order.status)}</b></>:
          <><a className={s.link} href={message(null)}>{tr("WhatsApp enquiry ↗")}</a><p>{tr("No sign-in required. Reyalo Market checks availability and delivery with the vendor and replies to you.")}</p></>}
      </section>
      <section className={s.box}>
        {!order?<><h2>{tr("Direct UPI payment")}</h2>
          {items.some(i=>i.sample)?<p>{tr("Preview item · WhatsApp enquiries only.")}</p>:!user?
            login?<AuthForm shopping initialRegister={login==='register'} onSuccess={()=>location.reload()}/>:
            <><p>{tr("A customer account is required for paid orders. Pay Reyalo Market by UPI.")}</p>
              <button onClick={()=>setLogin('login')}>{tr("Sign in to pay")}</button>
              <button onClick={()=>setLogin('register')}>{tr("Create account")}</button></>:
            user.role!=='customer'?<p>{tr("Sign in with a customer account to pay.")}</p>:
            <><button onClick={()=>setOpen(true)}>{tr('Delivery details')} →</button>
              {open&&<Delivery items={items} user={user} close={()=>setOpen(false)}/>}</>}</>:order.status==='Pending Payment'&&left>0?<>

          <small>{tr("RESERVED ·")} {Math.floor(left/60)}:{String(left%60).padStart(2,'0')}</small>
          {order.adminCollected&&order.upiId===adminUpi?<>
          <h2>{tr("Pay ₹")}{total} {tr("to")} {tr(payeeName)}</h2>
          <strong>{order.upiId}</strong>
          <p>{tr("Pay once only. Return here with the UTR after payment.")}</p>
          <UpiOptions key={order._id} order={order}/>
          </>:<p>{tr("This checkout has changed. If already paid, submit your UTR below and do not pay again. Otherwise cancel and start a new order.")}</p>}
          <h3>{tr("Already paid?")}</h3>
          <form onSubmit={e=>send(e,'submit')}>
            <label>{tr("UTR / UPI reference")}<input required name="utr" inputMode="numeric" pattern="[0-9]{12}" placeholder={tr("12 digits")} autoComplete="off"/></label>
            <label>{tr("Payer name")}<input name="payer" required maxLength={100}/></label>
            <label>{tr("Amount paid (₹)")}<input name="paid" required type="number" step=".01" min=".01" defaultValue={total}/></label>
            <label>{tr("Payment screenshot (optional)")}
              <input name="proof" type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{
               const input=e.target;
               if(input.files[0]?.size>3*1024*1024){input.value='';setError('Choose a JPG, PNG or WebP under 3 MB.')}else setError('');
              }}/>
              <small>{tr("JPG, PNG or WebP up to 3 MB. Hide unrelated bank details.")}</small>
            </label>
            <small>{tr("Never share your UPI PIN, OTP or bank password. Payment is confirmed only after bank credit is checked.")}</small>
            <button disabled={busy}>{tr("Submit UTR & open WhatsApp")}</button>
          </form>
          <button disabled={busy} onClick={async e=>{if(await ask({warning:true,title:'Cancel this order?',message:'Only cancel if you have not paid. This will release the reserved stock.',cancel:'Keep order',accept:'Cancel order'}))await send(e,'cancel')}}>{tr("Cancel unpaid order")}</button>
        </>:<>
          <h2>{order.status==='Pending Payment'?tr('Reservation expired'):tr(order.status)}</h2>
          <p>{tr(order.reason||'If you have paid, do not pay again. Contact support with your order number.')}</p>
          <a className={s.link} href={order.utr?message(order):whatsappUrl+'?text='+encodeURIComponent('Help with order '+order._id)}>{tr("Open WhatsApp ↗")}</a>
        </>}
        {error&&<p role="alert">{tr(error)}</p>}
      </section>
    </div>:<p>{tr(error||'Loading…')}</p>}
  </div>;
}
