'use client';
import {useText} from '../../components/Language';

import {useState,useEffect} from 'react';
import {categories} from '../../lib/categories';
import {absolute,categoryPath,defaults,indexable,productPath} from '../../lib/seo';
import s from './admin.module.css';
import css from './seo.module.css';

export default function SeoManager({products}){
  const tr=useText();
  const [key,select]=useState('home'),[settings,setSettings]=useState(null);
  const [status,setStatus]=useState(''),[map,setMap]=useState(null);
  useEffect(()=>{
    fetch('/api/seo',{cache:'no-store'}).then(r=>r.json()).then(rows=>setSettings(Object.fromEntries(rows.map(r=>[r._id,r]))))
      .catch(()=>setStatus('Unable to load settings. Refresh and try again.'));
    fetch('/sitemap.xml',{cache:'no-store'}).then(r=>r.text()).then(xml=>{
      const doc=new DOMParser().parseFromString(xml,'application/xml');
      if(doc.documentElement.localName!=='urlset')throw Error();
      setMap(doc.querySelectorAll('url').length+' URLs');
    }).catch(()=>setMap('Unavailable'));
  },[]);
  const published=products.filter(indexable);
  const pages=[
    {key:'home',label:'Homepage',path:'/'},{key:'deals',label:'Deals',deals:true,path:'/deals'},
    ...Array.from(new Set([...categories,...published.map(p=>p.category)]),category=>({key:'category:'+category,label:'Category · '+category,category,path:categoryPath(category)})),
    ...published.map(p=>({...p,product:true,key:'product:'+p._id,label:'Product · '+p.name+' · '+p._id.slice(-6),path:productPath(p)}))
  ];
  const page=pages.find(p=>p.key===key)||pages[0];
  const missing=published.filter(p=>!p.image||!p.description||!p.name);
  return <section className={s.panel+' '+css.wrap}>
    <h2>{tr("Search appearance")}</h2>
    <p><a href="/sitemap.xml" target="_blank" rel="noreferrer">{tr("Sitemap ↗")}</a> · {tr(map||'Checking…')} · <a href="/merchant.xml" target="_blank" rel="noreferrer">{tr("Merchant feed ↗")}</a></p>
    <p>{published.length} {tr("live products ·")} {missing.length} {tr("missing a name, description or image")}</p>
    {missing.map(p=><p key={p._id}>{p.name||p._id} · {[!p.name&&'Name',!p.description&&'Description',!p.image&&'Image'].filter(Boolean).join(', ')}</p>)}
    {settings&&<>
      <label>{tr("Choose a page")}<select value={page.key} onChange={e=>{select(e.target.value);setStatus('')}}>
        {pages.map(p=><option key={p.key} value={p.key}>{tr(p.label)}</option>)}
      </select></label>
      <Editor key={page.key} page={page} saved={settings[page.key]||{}} update={row=>setSettings(old=>({...old,[row._id]:row}))} notify={setStatus}/>
    </>}
    <p role="status">{tr(status)}</p>
  </section>;
}
function Editor({page,saved,update,notify}){
  const tr=useText();
  const base=defaults(page);
  const [data,set]=useState(saved),[busy,setBusy]=useState(false);
  const field=k=>({value:data[k]||'',onChange:e=>{set({...data,[k]:e.target.value});notify('')}});
  async function save(e){
    e.preventDefault();setBusy(true);
    try{
      const r=await fetch('/api/seo',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,key:page.key})});
      const row=await r.json();
      if(!r.ok)throw Error(row.error);
      update(row);set(row);notify('Saved for '+page.label);
    }catch(e){notify(e.message||'Unable to save.')}finally{setBusy(false)}
  }
  return <form onSubmit={save}>
    <p>{tr("Leave a field blank to use automatic text. Custom titles stay fixed when prices change.")}</p>
    <label>{tr("Page title")}<input maxLength={120} placeholder={tr(base.title)} {...field('title')}/></label>
    <label>{tr("Meta description")}<textarea maxLength={320} rows={3} placeholder={tr(base.description)} {...field('description')}/></label>
    {page.key==='home'&&<label>{tr("Google verification token (content value only)")}<input maxLength={200} {...field('verification')}/></label>}
    <div className={css.preview}><small>{tr("Search preview ·")} {absolute(page.path)}</small>
      <h3><a href={page.path} target="_blank" rel="noreferrer">{tr(data.title||base.title)}</a></h3>
      <p>{tr(data.description||base.description)}</p>
    </div>
    <button className={s.primary} disabled={busy}>{busy?tr('Saving…'):tr('Save SEO settings')}</button>
  </form>;
}
