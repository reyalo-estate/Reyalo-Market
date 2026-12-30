'use client';
import {track,rememberCheckout,verifiedPurchase} from '../../lib/analytics';
import {useDialog} from '../../components/ActionDialog';
import {useState,useEffect} from 'react';
import {whatsappUrl} from '../../lib/contact';
import {adminUpi,payeeName} from '../../lib/upi';
import {total as sum,payable,enquiryLink,money} from '../checkout/cart';
import UpiOptions from './UpiOptions';
import AuthForm from '../dashboard/AuthForm';
import s from '../../components/Payments.module.css';

export default function Buy({searchParams:q}){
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
      const data=action==='cancel'?{}:Object.fromEntries(new FormData(e.currentTarget));
      const res=await fetch('/api/payments',{method:order?'PATCH':'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({...data,id:order?._id,action,items:order?undefined:lines.map(i=>({product:i._id,price:i.price,qty:i.qty}))})});
      const result=await res.json();
      if(!res.ok)return setError(result.error);
      if(action==='cancel'){location.assign('/dashboard');return;}
      setOrder(result);
      history.replaceState(null,'','/buy?order='+result._id);
      if(action==='reserve')track('begin_checkout',result.items);
      if(action==='submit'){rememberCheckout(result);location.assign(message(result));}
    }catch{setError('Check My Account before retrying. Never pay twice.');}
    finally{setBusy(false);}
  }
  const items=order?.items||lines;
  const total=order?.total??sum(items||[]);
  const message=o=>o?whatsappUrl+'?text='+encodeURIComponent(
    'Please check my UPI payment for Reyalo order '+o._id+' · '+o.items.map(i=>i.name+' × '+i.qty).join(', ')+' · '+money(o.total)+' · UTR ending '+o.utr.slice(-4)
  ):enquiryLink(items,'');
  const left=order?Math.ceil((Date.parse(order.expiresAt)-now)/1000):0;
  return <div className={s.checkout}>
    <a href="/dashboard">My Account →</a>
    <h1>{order?'UPI payment':'Buy Now'}</h1>
    {items?<div className={s.grid}>
      <section className={s.box}>
        <small>ORDER SUMMARY</small>
        {items.map(i=><div key={i.product||i._id}><h2>{i.name}</h2>
          <p>{i.qty} × {money(i.price)} = <strong>{money(i.qty*i.price)}</strong></p></div>)}
        <h2>Total ₹{total.toLocaleString('en-IN')}</h2>
        {order?<><strong>{order.store}</strong><p>Order #{order._id}</p><b>{order.status}</b></>:
          <><a className={s.link} href={message(null)}>WhatsApp enquiry ↗</a><p>No sign-in required. Reyalo Market checks availability and delivery with the vendor and replies to you.</p></>}
      </section>
      <section className={s.box}>
        {!order?<><h2>Direct UPI payment</h2>
          {items.some(i=>i.sample)?<p>Preview item · WhatsApp enquiries only.</p>:!user?
            login?<AuthForm shopping initialRegister={login==='register'} onSuccess={()=>location.reload()}/>:
            <><p>A customer account is required for paid orders. Pay Reyalo Market by UPI.</p>
              <button onClick={()=>setLogin('login')}>Sign in to pay</button>
              <button onClick={()=>setLogin('register')}>Create account</button></>:
            user.role!=='customer'?<p>Sign in with a customer account to pay.</p>:
            <form onSubmit={e=>send(e,'reserve')}>
              <p>Reyalo Market collects and verifies your payment before the seller dispatches your order.</p>
              <label>Mobile number<input name="phone" type="tel" required defaultValue={user.phone}/></label>
              <label>Delivery address with PIN code<textarea name="address" maxLength={400} required defaultValue={user.address}/></label>
              <button disabled={busy}>Show UPI QR · {money(total)}</button>
            </form>}</>:order.status==='Pending Payment'&&left>0?<>

          <small>RESERVED · {Math.floor(left/60)}:{String(left%60).padStart(2,'0')}</small>
          {order.adminCollected&&order.upiId===adminUpi?<>
          <h2>Pay ₹{total} to {payeeName}</h2>
          <strong>{order.upiId}</strong>
          <p>Pay once only. Return here with the UTR after payment.</p>
          <UpiOptions key={order._id} order={order}/>
          </>:<p>This checkout has changed. If already paid, submit your UTR below and do not pay again. Otherwise cancel and start a new order.</p>}
          <h3>Already paid?</h3>
          <form onSubmit={e=>send(e,'submit')}>
            <label>UTR / UPI reference<input required name="utr" inputMode="numeric" pattern="[0-9]{12}" placeholder="12 digits" autoComplete="off"/></label>
            <label>Payer name<input name="payer" required maxLength={100}/></label>
            <label>Amount paid (₹)<input name="paid" required type="number" step=".01" min=".01" defaultValue={total}/></label>
            <small>Never share your UPI PIN, OTP or bank password. Payment is confirmed only after bank credit is checked.</small>
            <button disabled={busy}>Submit UTR &amp; open WhatsApp</button>
          </form>
          <button disabled={busy} onClick={async e=>{if(await ask({warning:true,title:'Cancel this order?',message:'Only cancel if you have not paid. This will release the reserved stock.',cancel:'Keep order',accept:'Cancel order'}))await send(e,'cancel')}}>Cancel unpaid order</button>
        </>:<>
          <h2>{order.status==='Pending Payment'?'Reservation expired':order.status}</h2>
          <p>{order.reason||'If you have paid, do not pay again. Contact support with your order number.'}</p>
          <a className={s.link} href={order.utr?message(order):whatsappUrl+'?text='+encodeURIComponent('Help with order '+order._id)}>Open WhatsApp ↗</a>
        </>}
        {error&&<p role="alert">{error}</p>}
      </section>
    </div>:<p>{error||'Loading…'}</p>}
  </div>;
}
