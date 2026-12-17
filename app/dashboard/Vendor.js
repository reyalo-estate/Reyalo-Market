'use client';
import {useDialog,logoutDialog} from '../../components/ActionDialog';
import ProductMedia,{productRequest} from '../../components/ProductMedia';
import Payments from '../../components/Payments';
import {useState} from 'react';
import ListingActions,{listingStatus} from '../../components/ListingActions';
import VendorFields from '../../components/VendorFields';
import Icon from '../admin/Icon';
import CategoryField from '../../components/CategoryField';
import s from './Vendor.module.css';

const money=n=>'₹'+n.toLocaleString('en-IN');
const sum=items=>items.reduce((total,i)=>total+i.qty*i.price,0);
const fields=e=>Object.fromEntries(new FormData(e.currentTarget));

export default function Vendor({user,products,orders,refresh,preview=false}) {
  const ask=useDialog();
  const [tab,setTab]=useState('Products');
  const [query,setQuery]=useState('');
  const [filter,setFilter]=useState('All');

  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const active=products.filter(p=>p.approved&&!p.paused).length;
  const low=products.filter(p=>p.stock<=5).length;
  const dispatch=orders.filter(o=>!o.subs[0]?.awb).length;

  const sold=new Map();
  for(const o of orders) for(const i of o.items) sold.set(i.product,(sold.get(i.product)||0)+i.qty);
  const visible=products.filter(p=>
    [p.name,p.category].join(' ').toLowerCase().includes(query.trim().toLowerCase()) &&
    (filter==='All'||(filter==='Live'&&p.approved&&!p.paused)||(filter==='Paused'&&p.paused)||(filter==='Pending'&&!p.approved)||(filter==='Low stock'&&p.stock<=5)));
  const locked=preview||busy;
  function open(next){
    setTab(next);setQuery('');setFilter('All');setMessage('');
  }
  async function save(endpoint,method,body,notice){
    if(locked)return;
    setBusy(true);setMessage('');
    try{
      const options=endpoint==='products'?productRequest(body):{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)};
      const response=await fetch('/api/'+endpoint,{method,...options});
      if(!response.ok)throw new Error((await response.json()).error);
      await refresh();
      if(method==='POST'&&endpoint==='products')open('Products');
      
      setMessage(notice);
    }catch(error){setMessage(error.message||'Please try again.')}
    finally{setBusy(false)}
  }
  const stats=[
    ['Products','My products',products.length,active+' live · '+products.filter(p=>!p.approved).length+' pending'],
    ['Categories','Stock on hand',products.reduce((n,p)=>n+(p.stock||0),0),low+' low stock'],
    ['Orders','Order history',orders.length,dispatch+' to dispatch'],
    ['Reports','Units sold',[...sold.values()].reduce((a,b)=>a+b,0),'Order history']
  ];
  return <div className={s.wrap}>
    <section className={s.cover}>
      <div className={s.avatar}>{(user.name||'V').trim().split(/\s+/).slice(0,2).map(n=>n[0]).join('').toUpperCase()}</div>
      <div className={s.identity}><small>{preview?'VENDOR PREVIEW · SAMPLE DATA':'VENDOR DASHBOARD'}</small>
        <h1>{user.storeName||user.name}</h1><span>{user.approved?'✓ Approved vendor':user.declineReason?'Application declined':'Awaiting approval'}</span></div>
      <div className={s.tools}>
        <button onClick={()=>open('Profile')}>Edit profile</button>
        {!preview&&<button aria-label="Log out" title="Log out" disabled={busy} onClick={async()=>{if(await ask(logoutDialog))save('auth','POST',{logout:true},'')}}><Icon name="Logout"/></button>}
      </div>
    </section>
    {user.declineReason&&<p role="status"><strong>Application declined</strong> · {user.declineReason} <button onClick={()=>open('Profile')}>Update and resubmit</button></p>}
    {!user.approved&&!user.declineReason&&<p role="status">Application submitted to the Super Admin. You can add products after approval. <button type="button" disabled={busy} onClick={()=>refresh()}>Check status</button></p>}
    {user.approved&&!preview&&<Payments role="vendor"/>}
    <div className={s.stats}>{stats.map(([icon,label,value,note])=><button key={label} onClick={()=>{
      open(icon==='Products'||icon==='Categories'?'Products':'Orders');
      if(icon==='Categories')setFilter('Low stock');
    }}>
      <i><Icon name={icon}/></i><div>{label}<strong>{value}</strong><small>{note}</small></div>
    </button>)}</div>
    <div className={s.body}>
      <aside className={s.panel}>
        <h2>Store profile</h2>
        <dl><dt>Owner</dt><dd>{user.name}</dd><dt>Email</dt><dd>{user.email}</dd><dt>Mobile</dt><dd>{user.phone||'Not added'}</dd>
          <dt>Business address</dt><dd>{[user.address,user.city,user.state,user.pinCode].filter(Boolean).join(', ')||'Not added'}</dd>
          <dt>UPI ID</dt><dd>{user.upiId||'Not added'}</dd></dl>
        <h3>Inventory</h3>
        <progress value={active} max={products.length||1}/>
        <p>{active} of {products.length} listings live</p>
        <button onClick={()=>{open('Products');setFilter('Low stock')}}>Low stock · {low} →</button>
        <button onClick={()=>open('Orders')}>To dispatch · {dispatch} →</button>
      </aside>
      <section className={s.panel}>
        <div className={s.tabs}>{['Products','Orders','Profile',...(user.approved?['Add product']:[])].map(t=>
          <button key={t} aria-pressed={tab===t} disabled={busy} onClick={()=>open(t)}>{t==='Add product'?'+ Add product':t}</button>)}</div>
        {message&&<p role="status">{message}</p>}
        {tab==='Products'&&<>
          <div className={s.search}>
            <input type="search" aria-label="Search products" placeholder="Search products or categories" value={query} onChange={e=>setQuery(e.target.value)}/>
            <select aria-label="Listing status" value={filter} onChange={e=>setFilter(e.target.value)}>{['All','Live','Pending','Paused','Low stock'].map(f=><option key={f}>{f}</option>)}</select>
          </div>
          {!visible.length&&<div className={s.empty}><Icon name="Products"/><h3>{products.length?'No matching products':'Your store has no products yet'}</h3>
            {user.approved&&!products.length&&<button onClick={()=>open('Add product')}>Add your first product</button>}</div>}
          {visible.map(p=><article className={s.product} key={p._id}>
            {p.sample?<div className={s.photo} style={{backgroundPosition:p.tile%4*100/3+'% '+Math.floor(p.tile/4)*100/3+'%'}}/>:
              <img src={p.image||'/trolley.png'} alt=""/>}
            <div><small>{p.category}</small><h3>{p.approved&&!p.paused&&!preview?<a href={'/product/'+p._id}>{p.name} ↗</a>:p.name}</h3>
              <p>{p.description}</p><b>{money(p.price)}</b> {p.originalPrice>p.price&&<del>{money(p.originalPrice)}</del>} · {sold.get(p._id)||0} sold</div>
            <div className={s.right}><span data-warn={!p.approved||p.paused}>{p.sample?(p.approved?'Live':'Pending'):listingStatus(p)}{p.paused&&!p.approved?' · Pending':''}</span>
              <strong data-warn={p.stock<=5}>{p.stock? p.stock+' in stock':'Out of stock'}</strong>
            </div>
            <ListingActions product={p} disabled={locked||!user.approved} refresh={refresh}/>
          </article>)}
        </>}
        {tab==='Profile'&&<form className={s.form} onSubmit={e=>{e.preventDefault();save('auth','PUT',fields(e),'Profile saved.')}}>
          <label>Owner name<input name="name" defaultValue={user.name} required maxLength={80}/></label>
          <VendorFields user={user}/>
          <button disabled={locked}>{user.declineReason?'Save and resubmit':'Save profile'}</button>
        </form>}
        {user.approved&&tab==='Add product'&&<form className={s.form} onSubmit={e=>{e.preventDefault();save('products','POST',fields(e),'Product submitted for approval.')}}>
          <label>Product name<input name="name" required/></label>
          <CategoryField products={products}/>
          <label>Price (₹)<input type="number" min="1" name="price" required/></label>
          <label>Original price (optional)<input type="number" min="1" name="originalPrice"/></label>
          <label>Stock<input type="number" min="0" name="stock" required/></label>
          <ProductMedia/>
          <label className={s.wide}>Description<textarea rows="4" name="description" required/></label>
          <button disabled={locked}>Submit for approval</button>
        </form>}
        {tab==='Orders'&&<>
          {!orders.length&&<div className={s.empty}><Icon name="Orders"/><h3>No orders yet</h3></div>}
          {orders.map(o=><article key={o._id}>
            <div className={s.search}><b>#{o._id.slice(-6)} · {new Date(o.createdAt).toLocaleDateString('en-IN')}</b><strong>{money(sum(o.items))}</strong></div>
            {o.items.map((item,index)=><p key={index}>{item.name} × {item.qty} · {money(item.price*item.qty)}</p>)}
            <h3>{o.name} · {o.phone}</h3><p>{o.address}</p>
            {o.subs[0]?.awb?<b>Shipped · {o.subs[0].courier} · {o.subs[0].awb}</b>:
              <form className={s.form} onSubmit={e=>{e.preventDefault();save('orders','PATCH',{id:o._id,...fields(e)},'Shipment updated.')}}>
                <label>Courier<input name="courier" required/></label><label>Tracking number<input name="awb" required/></label>
                <button disabled={locked}>Mark shipped</button>
              </form>}
          </article>)}
        </>}
      </section>
    </div>
  </div>;
}

