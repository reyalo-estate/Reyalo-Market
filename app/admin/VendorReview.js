'use client';
import {useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {useRouter} from 'next/navigation';
import s from './VendorReview.module.css';

export function vendorStatus(v){
  return v.approved?'Approved':v.declineReason?'Declined':'Pending';
}

export default function VendorReview({vendor:v,demo,count}){
  const modal=useRef(null);
  const router=useRouter();
  const [action,setAction]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const status=vendorStatus(v);
  const actions=status==='Approved'?[]:status==='Pending'?['Approve','Decline','Delete']:['Delete'];
  const address=[v.address,v.city,v.state,v.pinCode].filter(Boolean).join(', ');
  const fields=[['Owner',v.name],['Store',v.storeName],['Email',v.email],['Mobile',v.phone],['Business address',address],['UPI ID',v.upiId],['Vendor ID',v._id],['Products',String(count)]];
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
    const reason=new FormData(e.currentTarget).get('reason');
    setBusy(true);setError('');
    try{
      const result=await fetch('/api/auth',{method:'PATCH',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({id:v._id,action:action.toLowerCase(),reason,version:v.__v??0})});
      if(!result.ok)throw new Error((await result.json()).error);
      modal.current.close();
      router.refresh();
    }catch(err){setError(err.message||'Could not update this application.');}
    finally{setBusy(false);}
  }
  function buttons(inDialog){
    return <div className={s.actions}>
      {!inDialog&&<button id={"vendor-details-"+v._id} type="button" onClick={()=>open('')}>Details</button>}
      {actions.map(a=><button type="button" key={a} data-choice={a} disabled={demo||busy} onClick={()=>inDialog?choose(a):open(a)}>{a}</button>)}
    </div>;
  }
  return <>
    {buttons(false)}
    {typeof document!=='undefined'&&createPortal(
      <dialog ref={modal} className={s.modal} aria-label="Vendor application" onCancel={e=>{if(busy)e.preventDefault()}}>
        <div className={s.head}>
          <span>Vendor application · {status}</span>
          <button type="button" disabled={busy} aria-label="Close" onClick={()=>modal.current.close()}>×</button>
          <h2>{v.storeName||v.name}</h2>
        </div>
        <dl>{fields.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value||'Not added'}</dd></div>)}</dl>
        {action?<form key={action} onSubmit={submit}>
          {action==='Decline'?<label>Why are you declining this application?
            <textarea name="reason" required maxLength={300} rows={3} placeholder="Tell the vendor what needs to change."/>
            <small>The vendor can update their profile and resubmit.</small>
          </label>:<p>{action==='Delete'?'Permanently delete this vendor account? The vendor will lose access and must register again. This cannot be undone.':'Approve this vendor to submit products for review?'}</p>}
          {error&&<p role="alert">{error}</p>}
          <div className={s.actions}>
            <button type="button" disabled={busy} onClick={()=>choose('')}>Back</button>
            <button data-choice={action} disabled={busy||demo}>{busy?'Saving…':action+' vendor'}</button>
          </div>
        </form>:buttons(true)}
      </dialog>,document.body)}
  </>;
}
