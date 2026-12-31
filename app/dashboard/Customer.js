
import {useText} from '../../components/Language';
import {useDialog,logoutDialog} from '../../components/ActionDialog';
import Club from '../../components/Club';
import Payments from '../../components/Payments';
import { useEffect, useState } from 'react';
import s from './Customer.module.css';

const icons = {
  Orders:'M12 2l10 5v10l-10 5-10-5V7zM2 7l10 5 10-5M12 12v10M7 5l10 5',
  Wishlist:'M12 21 3 12C-3 4 7 0 12 6c5-6 15-2 9 6Z',
  Cart:'M2 3h3l3 13h12l2-10H6M10 20a1 1 0 1 1-2 0 1 1 0 1 1 2 0M20 20a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  Edit:'M4 16 17 3l4 4-13 13-5 1zM14 6l4 4',
  Logout:'M10 3H3v18h7M9 12h12m-5-5 5 5-5 5'
};
function Icon({name}) {
  return <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[name]}/></svg>;
}
export default function Customer({user,orders,refresh}) {
  const tr=useText();
  const ask=useDialog();
  const [editing,setEditing]=useState(false);
  const [counts,setCounts]=useState([0,0]);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [filter,setFilter]=useState('All');
  const name=user.name?.trim() || 'Customer';
  const initials=name.split(/\s+/).slice(0,2).map(part=>part[0]).join('').toUpperCase();
  useEffect(()=>{
    function update(){
      setCounts([JSON.parse(localStorage.wishlist || '[]').length,JSON.parse(localStorage.cart || '[]').reduce((n,p)=>n+p.qty,0)]);
    }
    update();
    window.addEventListener('storage',update);
    return ()=>window.removeEventListener('storage',update);
  },[]);
  async function save(url,method,body) {
    if(busy)return;
    setBusy(true);
    setMessage('');
    try {
      const response=await fetch(url,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      if(!response.ok)throw new Error((await response.json()).error || 'Please try again.');
      await refresh();
      if(method==='PUT') {setEditing(false);setMessage('Profile updated.');}
    } catch(error){setMessage(error.message);}
    finally {setBusy(false);}
  }
  const list=orders.filter(o=>filter==='All'||o.status===filter);
  return <div className={s.account}>
    <section className={s.hero}>
      <div className={s.avatar}>{initials}</div>
      <div><small>{tr("MY ACCOUNT")}</small><h1>{tr("Welcome,")} {tr(name.split(' ')[0])}!</h1><span>{user.email||user.phone}</span></div>
      <button disabled={busy} onClick={async()=>{if(await ask(logoutDialog))save('/api/auth','POST',{logout:true})}}><Icon name="Logout"/>{tr("Log out")}</button>
    </section>
    <div className={s.shortcuts}>
      {[['Orders',orders.length,'#orders'],['Wishlist',counts[0],'/?view=wishlist'],['Cart',counts[1],'/checkout']].map(([title,count,href])=>
        <a key={title} href={href}><i><Icon name={title}/></i><div><strong>{count}</strong>{tr(title)}</div><b>→</b></a>)}
    </div>
    {message&&<p role="status">{tr(message)}</p>}
    <Club role="customer"/>
    <Payments role="customer"/>
    <div className={s.columns}>
      <section className={s.panel}>
        <div className={s.row}><h2>{tr("My profile")}</h2>
          {!editing&&<button onClick={()=>{setMessage('');setEditing(true);}}><Icon name="Edit"/> {tr("Edit")}</button>}
        </div>
        {editing?<form onSubmit={e=>{e.preventDefault();save('/api/auth','PUT',Object.fromEntries(new FormData(e.currentTarget)));}}>
          <label>{tr("Full name")}<input name="name" defaultValue={user.name} autoComplete="name" required maxLength={80}/></label>
          <label>{tr("Mobile number")}<input name="phone" type="tel" required defaultValue={user.phone} autoComplete="tel" placeholder={tr("10-digit number")}/></label>
          <label>{tr("Delivery address")}<textarea name="address" autoComplete="street-address" defaultValue={user.address} rows="3" maxLength={400} placeholder={tr("House, street, city and PIN code")}/></label>
          <div className={s.row}><button type="submit" className={s.primary} disabled={busy}>{tr("Save changes")}</button>
          <button type="button" disabled={busy} onClick={()=>{setEditing(false);setMessage('');}}>{tr("Cancel")}</button></div>
        </form>:<dl>
          <dt>{tr("Full name")}</dt><dd>{name}</dd>
          <dt>{tr("Email address")}</dt><dd>{user.email||tr('Not added')}</dd>
          <dt>{tr("Mobile number")}</dt><dd>{tr(user.phone||'Not added')}</dd>
          <dt>{tr("Delivery address")}</dt><dd>{user.address||tr('Not added')}</dd>
        </dl>}
      </section>
      <section className={s.panel} id="orders">
        <div className={s.row}><h2>{tr("My orders")}</h2>
          {!!orders.length&&<select aria-label={tr("Filter orders")} value={filter} onChange={e=>setFilter(e.target.value)}>
            <option value="All">{tr("All orders")}</option>{['Processing','Partially shipped','Shipped','Delivered'].map(status=><option key={status} value={status}>{tr(status)}</option>)}
          </select>}
        </div>
        {!list.length&&<div className={s.empty}>
          <img src="/trolley.png" width="98" alt=""/>
          <h3>{orders.length?tr('No orders with this status'):tr('No orders yet')}</h3>
          <p>{orders.length?tr('Choose another filter to see your orders.'):tr('Open your cart to send an enquiry on WhatsApp.')}</p>
          <a className={s.primary} href="/#products">{tr("Explore products →")}</a>
        </div>}
        {list.map(o=><article key={o._id}>
          <div className={s.row}><b>{tr("Order #")}{o._id.slice(-6).toUpperCase()}</b><span>{tr(o.status)}</span></div>
          <small>{new Date(o.createdAt).toLocaleDateString('en-IN',{dateStyle:'medium'})}</small>
          <p>{o.items.map(i=>i.name+' × '+i.qty).join(' · ')}</p>
          <strong>₹{o.total.toLocaleString('en-IN')}</strong>
          <details><summary>{tr("Delivery details")}</summary><p>{o.name} · {o.phone}<br/>{o.address}</p>
            {o.subs.map((sub,i)=><p key={i}>{tr("Shipment")} {i+1} · {o.deliveredAt?tr('Delivered'):tr(sub.status)} {sub.courier} {sub.awb}</p>)}
          </details>
        </article>)}
      </section>
    </div>
  </div>;
}
