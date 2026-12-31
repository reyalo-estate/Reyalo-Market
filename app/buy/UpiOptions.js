'use client';
import {useText} from '../../components/Language';

import {useState,useId} from 'react';
import {QRCodeSVG} from 'qrcode.react';
import {payeeName,upiPayment,upiApps} from '../../lib/upi';
import s from './UpiOptions.module.css';

export default function UpiOptions({order}){
  const tr=useText();
  const [choices,setChoices]=useState(null);
  const [selected,setSelected]=useState('');
  const id=useId();
  const uri=upiPayment(order);
  const amount='₹'+order.total.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
  function toggle(){
    setSelected('');
    setChoices(choices?null:upiApps(uri,navigator.userAgent));
  }
  return <section className={s.pay} aria-label={tr("UPI payment options")}>
    <div className={s.row}>
      <div className={s.scan}>
        <QRCodeSVG value={uri} title={tr('Scan to pay '+amount+' to '+payeeName)} size={208} level="M" marginSize={4}/>
        <strong>{tr("Scan to pay")} {amount}</strong>
      </div>
      <div className={s.mobile}>
        <small>{tr("PAY ON THIS PHONE")}</small>
        <button type="button" aria-controls={id} aria-expanded={!!choices} onClick={toggle}>{tr("Open UPI app")} <span aria-hidden="true">{choices?'⌃':'⌄'}</span></button>
        <p>{tr("Check the payee and amount in your app before paying.")}</p>
      </div>
    </div>
    <div id={id} hidden={!choices} className={s.picker}>
      <strong>{tr("Choose a UPI app")}</strong>
      <div className={s.apps}>
        {choices?.map(({name,href})=>href?
          <a key={name} href={href} onClick={()=>setSelected(name)}>{name} ↗</a>:
          <button type="button" key={name} onClick={()=>setSelected(name)}>{name}</button>)}
      </div>
      <p role="status">{choices?.[0].href?
        selected?tr('If the app did not open, try another installed app or scan the QR. Check payment status before retrying.'):tr('Select an app installed on this phone.'):
        tr('On a computer, scan the QR with '+(selected&&selected!=='Other UPI apps'?selected:'a UPI app')+' on your phone.')}</p>
    </div>
  </section>;
}
