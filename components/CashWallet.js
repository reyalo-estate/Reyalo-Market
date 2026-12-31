'use client';
import {useState} from 'react';
import {useText} from './Language';

const money=c=>'₹'+(c/100).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
const date=d=>new Date(d).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'});
const fields=form=>Object.fromEntries(new FormData(form));
const held=x=>['Pending','Approved'].includes(x.state);

export default function CashWallet({admin,people,requests,entries,run,plan}){
 const tr=useText();
 const [id,select]=useState(''),[query,search]=useState('');
 const customers=people.filter(p=>p.role==='customer');
 const customer=customers.find(p=>p._id===id);
 const history=entries.filter(e=>e.manualCash!=null&&(!id||e.user===id));
 const rows=requests.filter(x=>x.manual&&(!id||id===x.user));
 const available=history.reduce((n,e)=>n+e.manualCash,0);
 const hold=rows.filter(held).reduce((n,x)=>n+x.amount,0);
 const match=x=>[x.name,x.user,x.utr,x._id,x.state].join(' ').toLowerCase().includes(query.toLowerCase().trim());
 return <>
  <h3>{tr('Cash Wallet')}</h3>
  {admin&&<label>{tr('Customer')}
    <select value={id} onChange={e=>{select(e.target.value);search('')}}>
     <option value="">{tr('All customers')}</option>
     {customers.map(p=><option key={p._id} value={p._id}>{p.name} · {p.phone||p._id} {p.frozen?'('+tr('Frozen')+')':''}</option>)}
    </select>
  </label>}
  <div style={{display:'flex',gap:12,flexWrap:'wrap'}}>
    {[[admin&&!id?'Available across accounts':'Available cash',available],['On hold',hold],['Paid out',rows.filter(x=>x.state==='Paid').reduce((n,x)=>n+x.amount,0)]].map(([label,value])=>
      <div key={label} style={{flex:'1 1 135px',padding:14,background:'#eef9ed',borderRadius:14}}>{tr(label)}<br/><strong style={{fontSize:20}}>{money(value)}</strong></div>)}
  </div>
  {admin&&customer&&!customer.frozen&&<form key={id} onSubmit={async e=>{
    e.preventDefault();const form=e.currentTarget,values=fields(form);
    const title=tr(values.direction==='add'?'Add balance':'Deduct balance');
    if(await run('cashAdjust',{id,...values},title+' · '+customer.name+' · '+(customer.phone||customer._id)+' · '+money(Math.round(values.amount*100))+'?'))form.reset();
  }}>
    <strong>{customer.name} · {customer._id}</strong>
    <label>{tr('Adjustment')}<select name="direction"><option value="add">{tr('Add balance')}</option><option value="deduct">{tr('Deduct balance')}</option></select></label>
    <label>{tr('Amount (₹)')}<input name="amount" required type="number" step=".01" min=".01" max="999999999.99"/></label>
    <label>{tr('Reason')}<input required name="note" maxLength={160} pattern=".*\S.*"/></label>
    <button>{tr('Review adjustment')}</button>
  </form>}
  {!admin&&<>
   <p>{tr('Minimum withdrawal ₹')}{plan.minWithdraw}</p>
   {!plan.withdrawals?<p>{tr('Withdrawals are turned off.')}</p>:hold?<p>{tr('A withdrawal is already in progress.')}</p>:available<Math.round(plan.minWithdraw*100)?
     <p>{tr('You need')} {money(Math.round(plan.minWithdraw*100)-available)} {tr('more cash to request a withdrawal.')}</p>:
     <form onSubmit={e=>{
       e.preventDefault();const data=fields(e.currentTarget);
       run('withdraw',data,tr('Place this amount on hold for withdrawal?')+' '+money(Math.round(data.amount*100))+' · '+data.upi);
     }}>
       <label>{tr('Withdrawal amount')}<input name="amount" type="number" step=".01" min={plan.minWithdraw} max={available/100} required/></label>
       <label>{tr('UPI account holder')}<input name="payee" maxLength={80} required/></label>
       <label>{tr('Your UPI ID')}<input name="upi" required maxLength={100} placeholder="name@bank" autoCapitalize="none" spellCheck={false}/></label>
       <small>{tr('Check your UPI ID. Never enter a PIN or OTP.')}</small><br/>
       <button>{tr('Request withdrawal')}</button>
     </form>}
  </>}
  <h3>{tr('Withdrawal history')}</h3>
  {admin&&<input type="search" aria-label={tr('Search records')} placeholder={tr('Search records')} value={query} onChange={e=>search(e.target.value)}/>}
  {!rows.filter(match).length&&<p>{tr('No matching records.')}</p>}
  {rows.filter(match).map(x=><article key={x._id}>
    <strong>{x.name} · {money(x.amount)} · {tr(x.state==='Approved'?'Approved · awaiting transfer':x.state==='Paid'?'Payment completed':x.state)}</strong>
    {admin&&<p>{tr('Customer')} · {x.user}</p>}
    <p>#{x._id} · {date(x.date)}</p>
    <p>{x.payee} · {x.upi}</p>
    {x.approvedAt&&<p>{tr('Approved')} · {date(x.approvedAt)}</p>}
    {x.paidAt&&<p>{tr('Paid')} · {date(x.paidAt)} · UTR {x.utr}</p>}
    {x.rejectedAt&&<p>{date(x.rejectedAt)} · {x.note}</p>}
    {admin&&held(x)&&<>
      {x.state==='Pending'?<button onClick={()=>run('cashApprove',{id:x._id},tr('Approve for manual transfer? No money will be sent.')+' '+money(x.amount)+' · '+x.upi)}>{tr('Approve')}</button>:
       <form onSubmit={e=>{
         e.preventDefault();
         const {utr}=fields(e.currentTarget);
         run('cashPaid',{id:x._id,utr,transferred:true},tr('Confirm completed transfer')+' · '+money(x.amount)+' · '+x.upi+' · '+utr);
       }}>
        <p>{tr('Transfer manually first. This button only records a completed payment.')}</p>
        <label>{tr('Bank UTR / UPI reference')}<input name="utr" required maxLength={22} pattern="[0-9]{12}|[A-Za-z0-9]{16,22}" autoComplete="off"/></label>
        <label><input type="checkbox" required/> {tr('I have transferred the full amount and checked the reference.')}</label>
        <button>{tr('Mark as Paid')}</button>
       </form>}
      <details><summary>{tr('Reject withdrawal')}</summary>
       <form onSubmit={e=>{e.preventDefault();run('cashReject',{id:x._id,expectedState:x.state,...fields(e.currentTarget)},'Reject only if unpaid and release the hold?')}}>
        <label>{tr('Reason')}<input required name="note" maxLength={160}/></label>
        <button>{tr('Reject and release hold')}</button>
       </form>
      </details>
    </>}
  </article>)}
  <details><summary>{tr('Cash transaction history')} ({history.length})</summary>
    {history.map(e=><article key={e._id}>
      <strong>{tr(e.reason)} · {e.manualCash>0?'+':''}{money(e.manualCash||e.amount)}</strong>
      <p>{date(e.date)} {e.request&&' · #'+e.request} {e.utr&&' · UTR '+e.utr} {e.note}</p>
      {admin&&<small>{tr('Customer')} {e.user} · {tr('Recorded by')} {e.actor}</small>}
    </article>)}
  </details>
 </>
}
