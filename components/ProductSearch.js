'use client';
import {useText} from './Language';

import {useEffect,useState,useId} from 'react';
import {suggestions} from '../lib/suggestions';

export default function ProductSearch({children}){
  const tr=useText();
  const id=useId();
  const [query,setQuery]=useState('');
  const [items,setItems]=useState(null);
  const [focused,setFocused]=useState(false);
  const [index,setIndex]=useState(-1);
  const [failed,setFailed]=useState(false);
  const term=query.trim();
  const open=focused&&!!term;
  const rows=open&&items?suggestions(items,term,tr):[];
  useEffect(()=>{setQuery(new URLSearchParams(location.search).get('q')||'')},[]);
  useEffect(()=>{
    if(!focused)return;
    const controller=new AbortController();
    setFailed(false);
    fetch('/api/products',{signal:controller.signal,cache:'no-store'})
      .then(r=>{if(!r.ok)throw Error();return r.json()})
      .then(data=>{if(!controller.signal.aborted){setItems(data);setIndex(-1)}})
      .catch(()=>{if(!controller.signal.aborted){setFailed(true);setItems(null)}});
    return ()=>controller.abort();
  },[focused]);
  useEffect(()=>{
    if(index>=0)document.getElementById(id+'-'+index)?.scrollIntoView({block:'nearest'});
  },[index,id]);
  function close(){setFocused(false);setIndex(-1)}
  function handleKey(e){
    if(e.nativeEvent.isComposing)return;
    if(e.key==='Escape'){close();return;}
    if(!open||!rows.length)return;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault();
      setIndex(i=>e.key==='ArrowDown'?(i+1)%rows.length:i<=0?rows.length-1:i-1);
    }else if(e.key==='Enter'&&rows[index]){
      e.preventDefault();
      location.assign(rows[index].href);
    }
  }
  return <form action="/" role="search" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))close()}}>
    <input name="q" aria-label={tr("Search products")} role="combobox" aria-autocomplete="list" autoComplete="off"
      aria-expanded={open} aria-controls={open?id:undefined} aria-activedescendant={open&&rows[index]?id+'-'+index:undefined}
      placeholder={tr("Search for products, brands and more...")} value={query}
      onFocus={()=>setFocused(true)} onClick={()=>setFocused(true)} onKeyDown={handleKey}
      onChange={e=>{setQuery(e.target.value);setFocused(true);setIndex(-1)}}/>
    {children}
    {open&&<div className="search-results" id={id} role="listbox" aria-label={tr("Search suggestions")}>
      {!rows.length&&<div role="status">{failed?tr('Press Enter to search'):!items?tr('Searching…'):tr('No matching products')}</div>}
      {rows.map(({href,label,product},i)=><a key={href} href={href} id={id+'-'+i} role="option" tabIndex={-1}
        aria-selected={index===i} onMouseDown={e=>e.preventDefault()}>
        {product?<>
          {product.sample&&!product.image?
            <i style={{backgroundPosition:product.tile%4*100/3+'% '+Math.floor(product.tile/4)*100/3+'%'}}/>:
            <img src={product.image||'/trolley.png'} alt=""/>}
          <span>{label}<small>{tr(product.category)}</small></span>
          <b>₹{product.price.toLocaleString('en-IN')}</b>
        </>:<><span>{tr(label)}<small>{tr("Category")}</small></span><b>↗</b></>}
      </a>)}
    </div>}
  </form>;
}
