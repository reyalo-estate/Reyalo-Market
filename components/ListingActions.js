'use client';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {categories} from '../lib/categories';
import s from './ListingActions.module.css';

export function listingStatus(product) {
  if (product.paused) return 'Paused';
  if (product.sample) return product.hidden?'Hidden sample':'Sample';
  return product.approved?'Live':'Pending';
}

export default function ListingActions({product:p,admin=false,disabled=false,refresh}) {
  const [mode,setMode]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const ref=useRef(null);
  function open(next) {
    setError('');
    setMode(next);

  }
  useEffect(()=>{ if(mode)ref.current?.showModal(); },[mode]);
  async function submit(event) {
    event.preventDefault();
    if(disabled||busy)return;
    const data=Object.fromEntries(new FormData(event.currentTarget));
    const method=mode==='Delete'?'DELETE':mode==='Edit'||mode==='Stock'?'PUT':'PATCH';
    if(mode==='Stock')data.stock=Number(data.stock);
    setBusy(true);
    try{
      const response=await fetch('/api/products',{method,headers:{'Content-Type':'application/json'},
        body:JSON.stringify({...data,id:p._id,version:p.__v??0,action:mode.toLowerCase()})});
      if(!response.ok) throw new Error((await response.json()).error);
      ref.current?.close();
      await refresh();
    }catch(e){setError(e.message)}
    finally{setBusy(false)}
  }
  const controls=['Details',...(admin&&!p.sample&&!p.approved?['Approve']:[]),
    ...(admin?[p.paused?'Resume':'Pause']:[]),'Edit',...(!p.sample?['Stock']:[]),'Delete'];
  const price=p.originalPrice;
  return <div className={s.controls}>
    {controls.map(action=><button key={action} data-action={action} disabled={busy||(disabled&&action!=='Details')} onClick={()=>open(action)}>{action}</button>)}
    {mode&&createPortal(
      <dialog className={s.modal} ref={ref} onClose={()=>setMode('')} aria-label={mode+' product'}>
        <form onSubmit={submit} key={mode}>
          <h2>{mode} · {p.name}</h2>
          {mode==='Edit'?<>
            <label>Product name<input name="name" defaultValue={p.name} required maxLength={140}/></label>
            <label>Category<select name="category" defaultValue={p.category}>{[...new Set([...categories,p.category])].map(c=><option key={c}>{c}</option>)}</select></label>
            <label>Description<textarea name="description" rows={4} required maxLength={4000} defaultValue={p.description}/></label>
            <label>Image URL<input name="image" type="url" defaultValue={p.image}/></label>
            <label>Selling price (₹)<input name="price" type="number" step=".01" min="1" required defaultValue={p.price}/></label>
            <label>Original price (optional)<input name="originalPrice" type="number" step=".01" min="1" defaultValue={price??''}/></label>
            {!admin&&<small>Saving changes sends this listing back for admin approval. Use Stock for quantity-only changes.</small>}
          </>:mode==='Delete'?<p>Remove this product from the catalog and management lists? Previous orders will be kept.</p>:
            mode==='Pause'?<p>Hide this product from shoppers until you resume it.</p>:
            mode==='Resume'?<p>Remove the pause. Pending listings still need approval.</p>:
            mode!=='Stock'&&<>
              {p.sample&&!p.image?<div className={s.tile} style={{backgroundPosition:p.tile%4*100/3+'% '+Math.floor(p.tile/4)*100/3+'%'}}/>:<img src={p.image||'/trolley.png'} alt={p.name}/>}
              <strong>{p.category} · {listingStatus(p)}</strong>
              <p>{p.description}</p>
              <b>₹{p.price} {price&&<del>₹{price}</del>} {p.stock!=null&&' · '+p.stock+' units'}</b>
              <small>Product ID · {p._id}</small>
              {p.submittedAt&&<small>Submitted · {new Date(p.submittedAt).toLocaleString('en-IN')}</small>}
              {p.reviewedAt&&<small>Approved · {new Date(p.reviewedAt).toLocaleString('en-IN')}</small>}
              {p.paused&&<small>This product will stay hidden until resumed.</small>}
            </>}
          {!p.sample&&['Edit','Stock'].includes(mode)&&<label>Available stock<input type="number" name="stock" required min="0" defaultValue={p.stock}/></label>}
          {error&&<p role="alert">{error}</p>}
          <div className={s.buttons}>
            <button type="button" disabled={busy} onClick={()=>ref.current.close()}>{mode==='Details'?'Close':'Cancel'}</button>
            {mode&&mode!=='Details'&&<button disabled={disabled||busy} data-action={mode}>{busy?'Saving…':mode==='Edit'&&!admin?'Submit for approval':method==='PUT'?'Save changes':mode}</button>}
          </div>
        </form>
      </dialog>,document.body)}
  </div>;
}

