import {useDialog,logoutDialog} from '../../components/ActionDialog';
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
      <div><small>MY ACCOUNT</small><h1>Welcome, {name.split(' ')[0]}!</h1><span>{user.email||user.phone}</span></div>
      <button disabled={busy} onClick={async()=>{if(await ask(logoutDialog))save('/api/auth','POST',{logout:true})}}><Icon name="Logout"/>Log out</button>
    </section>
    <div className={s.shortcuts}>
      {[['Orders',orders.length,'#orders'],['Wishlist',counts[0],'/?view=wishlist'],['Cart',counts[1],'/checkout']].map(([title,count,href])=>
        <a key={title} href={href}><i><Icon name={title}/></i><div><strong>{count}</strong>{title}</div><b>→</b></a>)}
    </div>
    {message&&<p role="status">{message}</p>}
    <Payments role="customer"/>
    <div className={s.columns}>
      <section className={s.panel}>
        <div className={s.row}><h2>My profile</h2>
          {!editing&&<button onClick={()=>{setMessage('');setEditing(true);}}><Icon name="Edit"/> Edit</button>}
        </div>
        {editing?<form onSubmit={e=>{e.preventDefault();save('/api/auth','PUT',Object.fromEntries(new FormData(e.currentTarget)));}}>
          <label>Full name<input name="name" defaultValue={user.name} autoComplete="name" required maxLength={80}/></label>
          <label>Mobile number<input name="phone" type="tel" required defaultValue={user.phone} autoComplete="tel" placeholder="10-digit number"/></label>
          <label>Delivery address<textarea name="address" autoComplete="street-address" defaultValue={user.address} rows="3" maxLength={400} placeholder="House, street, city and PIN code"/></label>
          <div className={s.row}><button type="submit" className={s.primary} disabled={busy}>Save changes</button>
          <button type="button" disabled={busy} onClick={()=>{setEditing(false);setMessage('');}}>Cancel</button></div>
        </form>:<dl>
          <dt>Full name</dt><dd>{name}</dd>
          <dt>Email address</dt><dd>{user.email||'Not added'}</dd>
          <dt>Mobile number</dt><dd>{user.phone||'Not added'}</dd>
          <dt>Delivery address</dt><dd>{user.address||'Not added'}</dd>
        </dl>}
      </section>
      <section className={s.panel} id="orders">
        <div className={s.row}><h2>My orders</h2>
          {!!orders.length&&<select aria-label="Filter orders" value={filter} onChange={e=>setFilter(e.target.value)}>
            <option value="All">All orders</option>{['Processing','Partially shipped','Shipped'].map(status=><option key={status}>{status}</option>)}
          </select>}
        </div>
        {!list.length&&<div className={s.empty}>
          <img src="/trolley.png" width="98" alt=""/>
          <h3>{orders.length?'No orders with this status':'No orders yet'}</h3>
          <p>{orders.length?'Choose another filter to see your orders.':'Open your cart to send an enquiry on WhatsApp.'}</p>
          <a className={s.primary} href="/#products">Explore products →</a>
        </div>}
        {list.map(o=><article key={o._id}>
          <div className={s.row}><b>Order #{o._id.slice(-6).toUpperCase()}</b><span>{o.status}</span></div>
          <small>{new Date(o.createdAt).toLocaleDateString('en-IN',{dateStyle:'medium'})}</small>
          <p>{o.items.map(i=>i.name+' × '+i.qty).join(' · ')}</p>
          <strong>₹{o.total.toLocaleString('en-IN')}</strong>
          <details><summary>Delivery details</summary><p>{o.name} · {o.phone}<br/>{o.address}</p>
            {o.subs.map((sub,i)=><p key={i}>Shipment {i+1} · {sub.status} {sub.courier} {sub.awb}</p>)}
          </details>
        </article>)}
      </section>
    </div>
  </div>;
}
