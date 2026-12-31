
import {useText} from './Language';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import AuthForm from '../app/dashboard/AuthForm';
import s from './CartPrompt.module.css';

export default function CartPrompt({product,qty,finish,cancel}) {
  const tr=useText();
  const dialog=useRef(null);
  const attempt=useRef(0);
  const current=attempt.current;
  function dismiss(){attempt.current++;cancel()}
  const [mode,setMode]=useState('choose');
  useEffect(()=>{
    const element=dialog.current;
    element.showModal();
    return ()=>element.close();
  },[]);
  useEffect(()=>{
    dialog.current.querySelector('input, [data-login]')?.focus();
  },[mode]);
  return createPortal(
    <dialog className={s.dialog} ref={dialog} onCancel={dismiss} aria-label={tr("Add to cart")}>
      <button className={s.close} onClick={dismiss} aria-label={tr("Close")}>×</button>
      {mode==='choose'?<div className={s.choice}>
        <img src="/trolley.png" width="80" alt=""/>
        <h2>{tr("Add to cart")}</h2>
        <p>{product.name} × {qty} · ₹{(product.price*qty).toLocaleString('en-IN')}</p>
        <button data-login onClick={()=>setMode('login')}>{tr("Login")}</button>
        <button onClick={()=>setMode('register')}>{tr("Create Account")}</button>
        <button onClick={()=>finish()}>{tr("Continue as Guest →")}</button>
        <small>{tr("Guests can save items in this browser and enquire on WhatsApp.")}</small>
      </div>:<>
        <button className={s.back} onClick={()=>{attempt.current++;setMode('choose')}}>{tr("← Back")}</button>
        <AuthForm shopping initialRegister={mode==='register'} onSuccess={user=>{if(current===attempt.current && dialog.current?.open)finish(user)}}/>
      </>}
    </dialog>,document.body
  );
}

