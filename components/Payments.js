'use client';
import {verifiedPurchase} from '../lib/analytics';
import {useDialog} from './ActionDialog';
import {useEffect,useState} from 'react';
import s from './Payments.module.css';

const money=n=>'₹'+n.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
export default function Payments({role}){
  const ask=useDialog();
  const [rows,setRows]=useState([]),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const vendor=role==='vendor',customer=role==='customer';
  useEffect(()=>{
    async function load(){
      try{
        const r=await fetch('/api/payments',{cache:'no-store'});
        if(!r.ok)throw Error();
        const data=await r.json();
        if(customer)data.forEach(verifiedPurchase);
        setRows(data);
      }catch{setError('Could not load payments. Refresh to retry.');}
    }
    load();
    window.addEventListener('focus',load);
    return ()=>window.removeEventListener('focus',load);
  },[]);
  async function act(id,action,share){
    const reason=action==='reject'?await ask({warning:true,title:'Reject payment?',message:'The customer will see this reason. Reserved stock will be released.',field:'Reason for rejection',limit:300,accept:'Reject payment'}):undefined;
    const order=share||rows.find(o=>o._id===id);
    const reference=action==='payout'?await ask({title:'Record vendor payout',message:'Only after transferring '+money(order.payoutAmount)+' to '+order.store+', enter the transfer reference. This button does not send money.',field:'Transfer reference',limit:100,accept:'Record payout'}):action==='settle'?await ask({title:'Record commission',message:'Enter the reference only after receiving the commission.',field:'Receipt reference',limit:100,accept:'Record receipt'}):undefined;
    if(reason===null||reference===null)return;
    if(action==='approve'&&!await ask({title:'Approve this payment?',message:order.adminCollected?'Confirm that '+money(order.total)+' was credited to '+order.upiId+' with UTR '+order.utr+'. Check your bank statement before releasing the order.':'The vendor confirmed bank credit. Check the UTR and amount before releasing the order for fulfilment.',accept:'Approve payment'}))return;
    if(action==='verify'&&!await ask({title:'Confirm bank credit?',message:'Check the exact amount and UTR in your bank account. A screenshot alone is insufficient.',accept:'Confirm credit'}))return;
    setBusy(true);
    try{
      const r=await fetch('/api/payments',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,action,reason,reference,vendor:share?.vendor})});
      if(!r.ok){setError((await r.json()).error);return;}
      location.reload();
    }catch{setError('Refresh to check order status.');}
    finally{setBusy(false);}
  }
  const reservation=customer&&rows.find(o=>o.status==='Pending Payment');
  const submitted=rows.filter(o=>o.utr||o.vendor);
  const outstanding=submitted.filter(o=>o.status==='Verified'&&o.adminCollected).flatMap(o=>o.payouts?.length?o.payouts:[o]).filter(o=>!o.settledAt);
  const payouts=outstanding.reduce((sum,o)=>sum+o.payoutAmount,0);
  const due=submitted.filter(o=>!o.adminCollected).reduce((sum,o)=>sum+(o.status==='Verified'&&!o.settledAt?o.commission:0),0);
  if(customer&&!submitted.length&&!reservation&&!error)return null;
  return <section className={s.box}>
    {reservation&&<a href={'/buy?order='+reservation._id}>Resume checkout · {reservation.items.map(i=>i.name).join(', ')} →</a>}
    {(!customer||submitted.length>0)&&<h3>{customer?'Submitted UPI payments':vendor?'My payment history':'Vendor payment history'}</h3>}
    {!customer&&<p><strong>{money(payouts)} pending {vendor?'from Super Admin':'in vendor payouts'}</strong> · Reyalo Market retains 5% of each verified sale and transfers the balance manually.</p>}
    {!customer&&due>0&&<p>Earlier vendor-collected orders · {money(due)} commission due to Super Admin</p>}
    {error&&<p role="alert">{error}</p>}
    {!customer&&!submitted.length&&!error&&<p>No submitted payments yet.</p>}
    {submitted.length>0&&<div className={s.list}>{submitted.map(o=><article key={o._id}>
        <strong>{o.items.map(i=>i.name+' × '+i.qty).join(', ')} · {money(o.total)}</strong>
        <p>{o.store} · {o.name} · #{o._id} · {new Date(o.submittedAt||o.createdAt).toLocaleString('en-IN')}</p>
        <b>{o.status}</b> {o.reason}
        {o.utr&&<p>UTR {o.utr} · {o.payer} → {o.upiId} · {money(o.paid)} {o.paid!==o.total&&<strong>⚠ Amount mismatch</strong>}</p>}
        {customer&&<a href={'/buy?order='+o._id}>View details →</a>}
        {o.adminCollected&&o.status==='Pending Verification'&&(vendor?<p>Waiting for Super Admin to verify bank credit.</p>:role==='admin'&&<>
          <button disabled={busy||o.paid!==o.total} onClick={()=>act(o._id,'approve')}>Confirm credit &amp; approve</button>
          <button disabled={busy} onClick={()=>act(o._id,'reject')}>Reject with reason</button></>)}
        {vendor&&!o.adminCollected&&o.status==='Pending Verification'&&<>
          <button disabled={busy||o.paid!==o.total} onClick={()=>act(o._id,'verify')}>Confirm bank credit</button>
          <button disabled={busy} onClick={()=>act(o._id,'reject')}>Reject with reason</button></>}
        {role==='admin'&&!o.adminCollected&&o.status==='Pending Verification'&&<p>Waiting for the vendor to confirm bank credit.</p>}
        {role==='admin'&&o.status==='Awaiting Admin Approval'&&<button disabled={busy||o.paid!==o.total} onClick={()=>act(o._id,'approve')}>Approve payment</button>}
        {!customer&&o.adminCollected&&o.status==='Verified'&&(o.payouts?.length?o.payouts:[o]).map(p=>
          <p key={p.vendor||o._id}>{p.store} · 5% commission · {money(p.commission)}<br/>
            <strong>Vendor payout · {money(p.payoutAmount)}</strong> {p.settledAt?'Paid · '+p.settlement+' · '+new Date(p.settledAt).toLocaleDateString('en-IN'):'Pending'}
            {!vendor&&!p.settledAt&&<button disabled={busy} onClick={()=>act(o._id,'payout',p)}>Record payout</button>}</p>)}
        {!customer&&!o.adminCollected&&o.status==='Verified'&&<p>5% commission · {money(o.commission)} {o.settledAt?'received · '+o.settlement:'due to admin'}
          {!vendor&&!o.settledAt&&<button disabled={busy} onClick={()=>act(o._id,'settle')}>Record receipt</button>}</p>}
      </article>)}</div>}
  </section>;
}