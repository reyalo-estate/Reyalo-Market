'use client';
import {useText} from './Language';

import {useState,useEffect} from 'react';
import s from './ProductMedia.module.css';

export function productRequest(data){
  const form=new FormData();
  for(const [key,value] of Object.entries(data))form.set(key,value);
  return {body:form};
}

function Upload({video=false,existing,suffix=""}){
  const tr=useText();
  const [file,setFile]=useState(null);
  const [preview,setPreview]=useState('');
  const [removed,setRemoved]=useState(false);
  useEffect(()=>{
    if(!file){setPreview('');return;}
    const url=URL.createObjectURL(file);
    setPreview(url);
    return ()=>URL.revokeObjectURL(url);
  },[file]);
  const src=preview||(!removed&&existing);
  const limit=video?12:8;
  return <div className={s.upload}>
    <label>{video?tr('Product video'):suffix?tr('Photo '+suffix):tr('Photo 1 · Cover')}
      <small>{video?tr('MP4 · Up to 12 MB'):tr('JPG, PNG or WebP · Up to 8 MB')}</small>
      <input type="file" name={video?'clip':'photo'+suffix} accept={video?'video/mp4':'image/jpeg,image/png,image/webp'} onChange={e=>{
        const f=e.target.files[0];
        e.target.setCustomValidity(f?.size>limit*1024*1024?'Maximum size is '+limit+' MB.':'');
        e.target.reportValidity();
        setFile(f);
        if(f)setRemoved(false);
      }}/>
    </label>
    {src&&(video?<video src={src} controls playsInline preload="metadata"/>:<img src={src} alt={tr("Product preview")}/>)}
    {existing&&!file&&<label className={s.remove}><input type="checkbox" name={video?'removeVideo':'removePhoto'+suffix} checked={removed} onChange={e=>setRemoved(e.target.checked)}/> {tr("Remove current")} {video?tr('video'):tr('photo')}</label>}
  </div>;
}

export default function ProductMedia({product={}}){
  const tr=useText();
  const uploaded=product.image?.startsWith('/api/media/');
  return <section className={s.media}>
    <Upload existing={uploaded?product.image:null}/>
    {['2','3','4'].map(n=><Upload key={n} suffix={n} existing={product['image'+n]}/>)}
    <Upload video existing={product.video}/>
    <label>{tr("Or use a URL for the cover photo")}<input name="image" type="url" defaultValue={uploaded?'':product.image} placeholder={tr("https://…")}/></label>
    <small>{tr("Up to 4 photos and 1 video. Uploaded photos are saved as WebP. The first photo takes priority over the URL.")}</small>
  </section>;
}
