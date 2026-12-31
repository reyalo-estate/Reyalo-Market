'use client';
import {useText} from './Language';

import {createContext,useContext,useEffect,useRef,useState} from 'react';
import {usePathname} from 'next/navigation';
import s from './ActionDialog.module.css';

const DialogContext=createContext(null);
export const useDialog=()=>useContext(DialogContext);
export const logoutDialog={title:'Log out?',message:'You can sign back in anytime. Your cart and wishlist will stay on this device.',accept:'Log out',cancel:'Stay signed in',icon:'logout'};

export default function ActionDialog({children}){
  const tr=useText();
  const [options,setOptions]=useState(null);
  const pending=useRef(null);
  const dialog=useRef(null);
  const path=usePathname();
  function ask(config){
    if(pending.current)return Promise.resolve(null);
    return new Promise(resolve=>{
      pending.current=resolve;
      setOptions(config);
    });
  }
  function finish(result){
    dialog.current?.close();
    const resolve=pending.current;
    pending.current=null;
    setOptions(null);
    resolve?.(result);
  }
  useEffect(()=>{
    if(options){
      dialog.current.showModal();
      dialog.current.querySelector('input,button[data-focus]')?.focus();
    }
  },[options]);
  useEffect(()=>{finish(null)},[path]);

  return <DialogContext.Provider value={ask}>
    {children}
    {options&&<dialog ref={dialog} className={s.card} aria-labelledby="action-title" aria-describedby="action-message"
      onCancel={e=>{e.preventDefault();finish(null)}} onClick={e=>{if(e.target===e.currentTarget)finish(null)}}>
      <form onSubmit={e=>{
        e.preventDefault();
        const value=e.currentTarget.elements.answer?.value.trim();
        if(options.field&&!value)return;
        finish(options.field?value:true);
      }}>
        <button type="button" className={s.close} aria-label={tr("Close")} onClick={()=>finish(null)}>×</button>
        <span className={s.icon}>
          <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={options.icon==='logout'?'M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5 M9 12h12m-5-5 5 5-5 5':options.warning?'M12 8v5m0 4h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0':'M12 2 3 6v6q0 6 9 10 9-4 9-10V6Z M8 12l3 3 5-6'}/>
          </svg>
        </span>
        <h2 id="action-title">{tr(options.title)}</h2>
        <p id="action-message">{tr(options.message)}</p>
        {options.field&&<label>{tr(options.field)}<input name="answer" autoComplete="off" required maxLength={options.limit} pattern=".*\S.*" title={tr("Enter at least one non-space character")}/></label>}
        <div className={s.actions}>
          {!options.notice&&<button type="button" data-focus onClick={()=>finish(null)}>{tr(options.cancel||'Cancel')}</button>}
          <button type="submit" data-focus>{tr(options.accept||'OK')}</button>
        </div>
      </form>
    </dialog>}
  </DialogContext.Provider>;
}
