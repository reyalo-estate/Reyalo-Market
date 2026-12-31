'use client';
import {useText} from './Language';

import {useEffect,useState} from 'react';
import {allowed,gaId} from '../lib/analytics';

export default function Analytics(){
  useEffect(()=>{
    if(!allowed()||window.reyaloTag||/^\/(admin|vendor-preview)/.test(location.pathname))return;
    window.reyaloTag=true;
    window.dataLayer ||= [];
    function push(){window.dataLayer.push(arguments)}
    push('js',new Date());
    push('config',gaId,{page_location:location.origin+location.pathname,page_referrer:document.referrer.split('?')[0],allow_google_signals:false,allow_ad_personalization_signals:false});
    const script=document.createElement('script');
    script.async=true;
    script.src='https://www.googletagmanager.com/gtag/js?id='+gaId;
    document.head.appendChild(script);
  },[]);
  return null;
}
export function AnalyticsChoice(){
  const tr=useText();
  const [enabled,setEnabled]=useState(false);
  useEffect(()=>setEnabled(allowed()),[]);
  if(!gaId)return null;
  return <section><h2>{tr("Optional analytics")}</h2>
    <p>{tr("Allow Google Analytics cookies to measure visits, product views, cart additions and verified purchases on this browser. You can change this choice here.")}</p>
    <button onClick={()=>{localStorage.setItem('reyalo.analytics',enabled?'no':'yes');location.reload()}}>{enabled?tr('Disable analytics'):tr('Allow analytics')}</button>
  </section>
}
