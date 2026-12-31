'use client';
import {useText} from './Language';

import {useEffect,useState} from 'react';
import {categories,normalizeCategory} from '../lib/categories';

export function useCategories(enabled=true){
  const [options,setOptions]=useState(categories);
  useEffect(()=>{
    if(!enabled)return;
    const controller=new AbortController();
    fetch('/api/products?categories',{signal:controller.signal})
      .then(r=>r.json()).then(data=>{if(Array.isArray(data))setOptions(data)})
      .catch(()=>{});
    return ()=>controller.abort();
  },[enabled]);
  return options;
}

export default function CategoryField({current,products=[],admin=false}){
  const tr=useText();
  const options=useCategories();
  const [value,setValue]=useState(current||categories[0]);
  const choices=[...new Set([...options,...products.map(p=>p.category),current].filter(Boolean))];
  return <>
    <label>{tr("Category")}
      <select name={value?'category':undefined} value={value} onChange={e=>setValue(e.target.value)}>
        {choices.map(c=><option key={c} value={c}>{tr(c)}</option>)}
        <option value="">{tr("＋ Add new category")}</option>
      </select>
    </label>
    {!value&&<label>{tr("New category name")}
      <input required autoFocus name="category" maxLength={40} placeholder={tr("e.g. Electronics")} onChange={e=>{
        e.target.setCustomValidity(normalizeCategory(e.target.value)?'':'Enter a category starting with a letter or number. Avoid reserved names like All and Deals.');
      }}/>
      {!admin&&<small>{tr("Your new category will appear in the store after product approval.")}</small>}
    </label>}
  </>;
}
