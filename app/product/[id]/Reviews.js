'use client';
import {useEffect,useState} from 'react';
import {useDialog} from '../../../components/ActionDialog';
import AuthForm from '../../dashboard/AuthForm';
import s from './reviews.module.css';

function Editor({mine,busy,save}){
  const [rating,setRating]=useState(mine?.rating||0);
  const [file,setFile]=useState(null);
  const [preview,setPreview]=useState('');
  useEffect(()=>{
    if(!file){setPreview('');return;}
    const url=URL.createObjectURL(file);
    setPreview(url);
    return ()=>URL.revokeObjectURL(url);
  },[file]);
  return <form onSubmit={e=>{e.preventDefault();save('POST',new FormData(e.currentTarget))}}>
    <div role="group" aria-label="Your rating" className={s.stars}>
      {[1,2,3,4,5].map(n=><button type="button" key={n} aria-label={n+' stars'} aria-pressed={rating===n}
        data-lit={n<=rating} onClick={()=>setRating(n)}>★</button>)}
      <span>{rating?rating+'/5':'Tap to rate'}</span>
    </div>
    <input type="hidden" name="rating" value={rating}/>
    <label>Your review<textarea name="comment" defaultValue={mine?.comment} required maxLength={1000} rows={3} placeholder="What did you like about this product?"/></label>
    <label>Add a photo (optional)<input type="file" name="photo" accept="image/jpeg,image/png,image/webp" onChange={e=>setFile(e.target.files[0])}/></label>
    <small>JPG, PNG or WebP · Up to 4 MB. Your first name, review and photo will be public.</small>
    {preview&&<img className={s.thumb} src={preview} alt="Photo preview"/>}
    {!file&&mine?.image&&<label><input type="checkbox" name="remove"/> Remove existing photo</label>}
    <button disabled={!rating||busy}>{busy?'Saving…':mine?'Update review':'Post review'}</button>
  </form>;
}

export default function Reviews({id,initial}){
  const url='/api/reviews/'+id;
  const ask=useDialog();
  const [data,setData]=useState(initial);
  const [open,setOpen]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [page,setPage]=useState(0);
  const [reload,setReload]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    setError('');
    fetch(url+'?page='+page,{signal:controller.signal,cache:'no-store'}).then(async response=>{
      if(!response.ok)throw Error();
      const result=await response.json();
      if(!controller.signal.aborted)setData(result);
    }).catch(()=>{if(!controller.signal.aborted)setError('Reviews could not load. Please retry.')});
    return ()=>controller.abort();
  },[url,page,reload]);

  async function save(method,body){
    if(busy)return;
    if(method==='DELETE'&&!await ask({title:'Delete review?',message:'Your comment, rating and photo will be removed.',accept:'Delete',warning:true}))return;
    setBusy(true);setError('');
    try{
      const response=await fetch(url,{method,body});
      const result=await response.json().catch(()=>null);
      if(!response.ok)return setError(result?.error||'Could not save. Check the photo size and try again.');
      setData(result);setOpen(false);setPage(0);
    }catch{setError('Could not save. Please try again.')}
    finally{setBusy(false)}
  }
  return <section className={s.reviews} aria-label="Customer reviews">
    <div className={s.head}>
      <div><h2>Customer reviews</h2>
        {data&&<span>{data.count?<><b>★ {data.average.toFixed(1)}</b> / 5 · {data.count} review{data.count===1?'':'s'}</>:'No reviews yet'}</span>}
      </div>
      {data&&['customer','guest'].includes(data.role)&&<button disabled={busy} aria-expanded={open} onClick={()=>{setOpen(!open);setError('')}}>{open?'Close':data.mine?'Edit review':'Write a review'}</button>}
    </div>
    {open&&data?.role==='guest'&&<><p>Sign in as a customer to leave a review.</p>
      <AuthForm shopping onSuccess={user=>{window.dispatchEvent(new CustomEvent('accountchange',{detail:user.name}));setReload(n=>n+1)}}/></>}
    {open&&data?.role==='customer'&&<Editor mine={data.mine} save={save} busy={busy}/>}
    {open&&data?.mine&&<button className={s.remove} disabled={busy} onClick={()=>save('DELETE')}>Delete my review</button>}
    {error&&<p role="alert">{error} {!data&&<button onClick={()=>setReload(n=>n+1)}>Retry</button>}</p>}
    {data?.rows.map(item=><div key={item._id} className={s.entry}>
      <div className={s.by}><strong>{item.author}</strong>
        <small>{new Date(item.updatedAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</small></div>
      <b aria-label={item.rating+' out of 5 stars'}>{'★'.repeat(item.rating)}{'☆'.repeat(5-item.rating)}</b>
      <p>{item.comment}</p>
      {item.image&&<a href={url+'?photo='+item.image} target="_blank" rel="noopener noreferrer">
        <img className={s.thumb} src={url+'?photo='+item.image} alt={'Review photo by '+item.author} loading="lazy"/></a>}
    </div>)}
    {data?.count>5&&<div className={s.by}>
      <button disabled={!page||busy} onClick={()=>setPage(page-1)}>Previous</button>
      <button disabled={(page+1)*5>=data.count||busy} onClick={()=>setPage(page+1)}>Next</button>
    </div>}
  </section>;
}
