'use client';
import {useText} from './Language';

import {verifiedPurchase} from '../lib/analytics';
import {useDialog} from './ActionDialog';
import {useEffect,useState} from 'react';
import s from './Payments.module.css';

const money=n=>'₹'+n.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
export default function Payments({role}){
  const tr=useText();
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
    {reservation&&<a href={'/buy?order='+reservation._id}>{tr("Resume checkout ·")} {reservation.items.map(i=>i.name).join(', ')} →</a>}
    {(!customer||submitted.length>0)&&<h3>{customer?tr('Submitted UPI payments'):vendor?tr('My payment history'):tr('Vendor payment history')}</h3>}
    {!customer&&<p><strong>{money(payouts)} {tr("pending")} {vendor?tr('from Super Admin'):tr('in vendor payouts')}</strong> {tr("· Reyalo Market deducts the agreed commission and transfers the balance manually.")}</p>}
    {!customer&&due>0&&<p>{tr("Earlier vendor-collected orders ·")} {money(due)} {tr("commission due to Super Admin")}</p>}
    {error&&<p role="alert">{tr(error)}</p>}
    {!customer&&!submitted.length&&!error&&<p>{tr("No submitted payments yet.")}</p>}
    {submitted.length>0&&<div className={s.list}>{submitted.map(o=><article key={o._id}>
        <strong>{o.items.map(i=>i.name+' × '+i.qty+(i.couponCode?' · '+i.couponCode:'')).join(', ')} · {money(o.total)}</strong>
        <p>{o.store} · {o.name} · #{o._id} · {new Date(o.submittedAt||o.createdAt).toLocaleString('en-IN')}</p>
        <b>{tr(o.status)}</b> {tr(o.reason)}
        {role==='admin'&&o.address&&<p>{o.address} · {o.phone}</p>}
        {role==='admin'&&o.hasProof&&<a href={'/api/payments/proof?order='+o._id} target="_blank" rel="noopener noreferrer">{tr('View payment screenshot')} ↗</a>}
        {o.utr&&<p>{tr("UTR")} {o.utr} · {o.payer} → {o.upiId} · {money(o.paid)} {o.paid!==o.total&&<strong>{tr("⚠ Amount mismatch")}</strong>}</p>}
        {customer&&<a href={'/buy?order='+o._id}>{tr("View details →")}</a>}
        {o.adminCollected&&o.status==='Pending Verification'&&(vendor?<p>{tr("Waiting for Super Admin to verify bank credit.")}</p>:role==='admin'&&<>
          <button disabled={busy||o.paid!==o.total} onClick={()=>act(o._id,'approve')}>{tr("Confirm credit & approve")}</button>
          <button disabled={busy} onClick={()=>act(o._id,'reject')}>{tr("Reject with reason")}</button></>)}
        {vendor&&!o.adminCollected&&o.status==='Pending Verification'&&<>
          <button disabled={busy||o.paid!==o.total} onClick={()=>act(o._id,'verify')}>{tr("Confirm bank credit")}</button>
          <button disabled={busy} onClick={()=>act(o._id,'reject')}>{tr("Reject with reason")}</button></>}
        {role==='admin'&&!o.adminCollected&&o.status==='Pending Verification'&&<p>{tr("Waiting for the vendor to confirm bank credit.")}</p>}
        {role==='admin'&&o.status==='Awaiting Admin Approval'&&<button disabled={busy||o.paid!==o.total} onClick={()=>act(o._id,'approve')}>{tr("Approve payment")}</button>}
        {!customer&&o.adminCollected&&o.status==='Verified'&&(o.payouts?.length?o.payouts:[o]).map(p=>
          <p key={p.vendor||o._id}>{p.store} · {tr(o.commissionRate??5)}{tr("% commission ·")} {money(p.commission)}<br/>
            <strong>{tr("Vendor payout ·")} {money(p.payoutAmount)}</strong> {p.settledAt?tr('Paid · '+p.settlement+' · '+new Date(p.settledAt).toLocaleDateString('en-IN')):tr('Pending')}
            {p.recovery>0&&<strong> {tr("· Reconcile previous overpayment")} {money(p.recovery)}</strong>}
            {o.returnState&&<span> {tr("· Return")} {tr(o.returnState)}</span>}
            {!vendor&&!p.settledAt&&p.payoutAmount>0&&!['Requested','Accepted'].includes(o.returnState)&&<button disabled={busy} onClick={()=>act(o._id,'payout',p)}>{tr("Record payout")}</button>}</p>)}
        {!customer&&!o.adminCollected&&o.status==='Verified'&&<p>{tr("5% commission ·")} {money(o.commission)} {o.settledAt?tr('received · ')+o.settlement:tr('due to admin')}
          {!vendor&&!o.settledAt&&<button disabled={busy} onClick={()=>act(o._id,'settle')}>{tr("Record receipt")}</button>}</p>}
      </article>)}</div>}
  </section>;
}