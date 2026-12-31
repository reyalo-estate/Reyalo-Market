'use client';
import {LanguageButton,useText} from './Language';
import {useState,useEffect} from 'react';
import s from './Extras.module.css';
export function Preferences(){
  const tr=useText();
 const [dark,set]=useState(false);
 useEffect(()=>{
  if(!navigator.serviceWorker?.controller&&'serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
  set(localStorage.theme==='dark');
 },[]);
 useEffect(()=>{document.documentElement.dataset.theme=dark?'dark':'light'},[dark]);
 return <div className={s.preferences}>
  <button onClick={()=>{localStorage.theme=dark?'light':'dark';set(!dark)}}>{dark?tr('☀ Light'):tr('☾ Dark')}</button>
  <LanguageButton/>
 </div>
}
export function useLanguage(){
 return useText();
}
