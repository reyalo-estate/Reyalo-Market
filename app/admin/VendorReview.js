'use client';
import {useText} from '../../components/Language';

import {useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {useRouter} from 'next/navigation';
import s from './VendorReview.module.css';

export function vendorStatus(v){
  return v.approved?'Approved':v.declineReason?'Declined':'Pending';
}

export default function VendorReview({vendor:v,demo,count}){
  const tr=useText();
  const modal=useRef(null);
  const router=useRouter();
  const [action,setAction]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const status=vendorStatus(v);
  const actions=status==='Approved'?[]:status==='Pending'?['Approve','Decline','Delete']:['Delete'];
  const address=[v.address,v.city,v.state,v.pinCode].filter(Boolean).join(', ');
  const fields=[['Owner',v.name],['Store',v.storeName],['Email',v.email],['Mobile',v.phone],['Business address',address],['Vendor ID',v._id],['Products',String(count)]];
  if(v.declineReason)fields.push(['Decline reason',v.declineReason]);
  function choose(next){
    setAction(next);
    setError('');
  }
  function open(next){
    choose(next);
    modal.current.showModal();
  }
  async function submit(e){
    e.preventDefault();
    if(!action||busy||demo)return;
    const documentsReviewed=new FormData(e.currentTarget).has('documentsReviewed');
    const reason=new FormData(e.currentTarget).get('reason');
    setBusy(true);setError('');
    try{
      const result=await fetch('/api/auth',{method:'PATCH',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({id:v._id,action:action.toLowerCase(),reason,documentsReviewed,version:v.__v??0})});
      if(!result.ok)throw new Error((await result.json()).error);
      modal.current.close();
      router.refresh();
    }catch(err){setError(err.message||'Could not update this application.');}
    finally{setBusy(false);}
  }
  function buttons(inDialog){
    return <div className={s.actions}>
      {!inDialog&&<button id={"vendor-details-"+v._id} type="button" onClick={()=>open('')}>{tr("Details")}</button>}
      {actions.map(a=><button type="button" key={a} data-choice={a} disabled={demo||busy||(a==="Approve"&&!v.proofId)} onClick={()=>inDialog?choose(a):open(a)}>{tr(a)}</button>)}
    </div>;
  }
  return <>
    {buttons(false)}
    {typeof document!=='undefined'&&createPortal(
      <dialog ref={modal} className={s.modal} aria-label={tr("Vendor application")} onCancel={e=>{if(busy)e.preventDefault()}}>
        <div className={s.head}>
          <span>{tr("Vendor application ·")} {tr(status)}</span>
          <button type="button" disabled={busy} aria-label={tr("Close")} onClick={()=>modal.current.close()}>×</button>
          <h2>{v.storeName||v.name}</h2>
        </div>
        <dl>{fields.map(([label,value])=><div key={label}><dt>{tr(label)}</dt><dd>{tr(value||'Not added')}</dd></div>)}</dl>
        {!v.approved&&<section className={s.proofs}>
          <strong>{tr('Vendor documents')}</strong>
          {v.proofId?<><p>{tr(v.identityType==='voter'?'Voter ID':'Masked Aadhaar')}</p>
          {['ID front','ID back','PAN card front'].map((label,i)=><a key={label} target="_blank" rel="noopener noreferrer"
            href={'/api/vendor-proof?id='+v._id+'&version='+v.proofId+'&side='+['front','back','pan'][i]}>{tr(label)} ↗</a>)}</>:<p>{tr('Documents required before approval.')}</p>}
        </section>}
        {action?<form key={action} onSubmit={submit}>
          {action==='Approve'&&<label><input type="checkbox" required name="documentsReviewed" style={{width:18,height:18}}/>{tr('I reviewed both sides of the ID and the PAN photo.')}</label>}
          {action==='Decline'?<label>{tr("Why are you declining this application?")}
            <textarea name="reason" required maxLength={300} rows={3} placeholder={tr("Tell the vendor what needs to change.")}/>
            <small>{tr("The vendor can update their profile and resubmit.")}</small>
          </label>:<p>{action==='Delete'?tr('Permanently delete this vendor account? The vendor will lose access and must register again. This cannot be undone.'):tr('Approve this vendor to submit products for review?')}</p>}
          {error&&<p role="alert">{tr(error)}</p>}
          <div className={s.actions}>
            <button type="button" disabled={busy} onClick={()=>choose('')}>{tr("Back")}</button>
            <button data-choice={action} disabled={busy||demo}>{busy?tr('Saving…'):tr(action+' vendor')}</button>
          </div>
        </form>:buttons(true)}
      </dialog>,document.body)}
  </>;
}
