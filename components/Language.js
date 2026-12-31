'use client';
import {createContext,useContext,useEffect,useState} from 'react';
import {useRouter} from 'next/navigation';
import {english,translate} from '../lib/translate';

const Language=createContext(null);
export function LanguageProvider({initial,children}){
 const [hi,set]=useState(initial);
 const router=useRouter();
 function change(next){
   try{localStorage.language=next?'hi':'en'}catch{}
   document.cookie='reyalo_lang='+(next?'hi':'en')+'; Path=/; Max-Age=31536000; SameSite=Lax';
   document.documentElement.lang=next?'hi':'en';
   set(next);router.refresh();
 }
 useEffect(()=>{
   try{if(!document.cookie.includes('reyalo_lang=')&&localStorage.language==='hi')change(true)}catch{}
   const sync=e=>{if(e.key==='language')change(e.newValue==='hi')};
   window.addEventListener('storage',sync);
   return ()=>window.removeEventListener('storage',sync);
 },[]);
 return <Language.Provider value={{hi,change}}>{children}</Language.Provider>
}
export function useText(){
 const ctx=useContext(Language);
 return ctx?.hi?translate:english;
}
export function LanguageButton(){
 const {hi,change}=useContext(Language);
 return <button type="button" className="language-switch" lang={hi?'en':'hi'} onClick={()=>change(!hi)}>{hi?'English':'हिन्दी'}</button>;
}
