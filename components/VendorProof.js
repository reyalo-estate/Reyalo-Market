'use client';
import {useEffect,useState} from 'react';
import {useText} from './Language';
import s from './VendorProof.module.css';

export async function accountRequest(fields){
  if(!fields.identityType)return {headers:{'Content-Type':'application/json'},body:JSON.stringify(fields)};
  const body=new FormData();
  for(const [key,value] of Object.entries(fields)){
    if(!['front','back','pan'].includes(key)){body.set(key,value);continue}
    if(!value?.size||value.size>12000000)throw Error('Choose a document photo up to 12 MB.');
    let image;
    try{
      image=await createImageBitmap(value);
      const scale=Math.min(1,1700/Math.max(image.width,image.height));
      const canvas=document.createElement('canvas');
      canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);
      canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
      let blob;
      for(const quality of [.92,.82,.7]){
        blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
        if(blob&&blob.size<=1250000)break;
      }
      if(!blob||blob.size>1250000)throw Error();
      body.set(key,blob,key+'.jpg');
    }catch{throw Error('Choose clear JPG, PNG or WebP document photos.')}
    finally{image?.close()}
  }
  return {body};
}

function Photo({name,label}){
 const tr=useText();
 const [url,setUrl]=useState('');
 useEffect(()=>()=>{if(url)URL.revokeObjectURL(url)},[url]);
 return <label className={s.tile}>
  {tr(label)}
  {url?<img src={url} alt={tr(label)}/>:<span aria-hidden="true">＋</span>}
  <input type="file" name={name} accept="image/jpeg,image/png,image/webp" required onChange={e=>{
    const file=e.target.files[0];
    setUrl(file?URL.createObjectURL(file):'');
  }}/>
 </label>
}
export default function VendorProof(){
 const tr=useText();
 const [type,setType]=useState('aadhaar');
 return <fieldset className={s.proof}>
  <legend>{tr('Vendor documents')}</legend>
  <label>{tr('Identity proof')}<select name="identityType" value={type} onChange={e=>setType(e.target.value)}>
   <option value="aadhaar">{tr('Masked Aadhaar')}</option><option value="voter">{tr('Voter ID')}</option>
  </select></label>
  {type==='aadhaar'&&<p>{tr('Use Masked Aadhaar only. Hide the first 8 digits on both sides before taking photos. Full numbers are not automatically hidden.')}</p>}
  <p>{tr('Take a photo or choose a file. JPG, PNG or WebP, up to 12 MB each.')}</p>
  <div className={s.photos}>
    <Photo key={type+'front'} name="front" label="ID front"/>
    <Photo key={type+'back'} name="back" label="ID back"/>
    <Photo name="pan" label="PAN card front"/>
  </div>
  <label className={s.consent} key={type}><input type="checkbox" name="documentConsent" required/>
  {tr('I consent to private admin review of these documents for vendor registration. Photos are removed after approval or decline.')}</label>
 </fieldset>
}
