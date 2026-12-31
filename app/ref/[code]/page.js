'use client';
import {useText} from '../../../components/Language';

import {useEffect} from 'react';
export default function Referral({params}){
  const tr=useText();
  useEffect(()=>{
    if(/^RY[A-F0-9]{12}$/i.test(params.code)){
      sessionStorage.setItem('reyalo.ref',params.code.toUpperCase());
      navigator.sendBeacon('/api/club/visit',params.code.toUpperCase());
    }
    location.replace('/dashboard?register=1');
  },[params.code]);
  return <a href="/dashboard?register=1">{tr("Create your account")}</a>;
}
