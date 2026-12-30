'use client';
import SeoManager from './SeoManager';
import VendorReview,{vendorStatus} from './VendorReview';
import {useDialog,logoutDialog} from '../../components/ActionDialog';
import Payments from '../../components/Payments';
import ListingActions,{listingStatus} from '../../components/ListingActions';
import {useRouter} from 'next/navigation';
import {useState,useEffect} from 'react';
import {categories} from '../../lib/categories';
import Icon from './Icon';
import s from './admin.module.css';

const money=n=>'₹'+n.toLocaleString('en-IN');
const date=value=>new Date(value).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'});
const sections=['Dashboard','Reviews','Orders','Payments','Products','Categories','Vendors','Customers','Reports','SEO'];
const colors=['#108354','#edae38','#68beb0','#df7469'];
const day=86400000;

function Graph({orders,now,days}) {
  const [metric,setMetric]=useState('Orders');
  const count=days===7?7:10;
  const values=Array(count).fill(0);
  for(const o of orders) {
    const i=Math.min(count-1,Math.floor((new Date(o.createdAt).getTime()-now+days*day)*count/(days*day)));
    values[i]+=metric==='Orders'?1:o.items.reduce((sum,item)=>sum+item.qty,0);
  }
  const max=Math.max(1,...values);
  const points=values.map((v,i)=>[10+i*480/(count-1),145-130*v/max]);
  const line=points.map(p=>p.join(',')).join(' ');
  return <section className={s.panel}>
    <div className={s.row}><h2>Order history</h2><select aria-label="Chart metric" value={metric} onChange={e=>setMetric(e.target.value)}><option>Units</option><option>Orders</option></select></div>
    <small>Peak {Math.max(...values)} per interval</small>
    <svg className={s.chart} viewBox="0 0 500 160" role="img" aria-label={metric+' by interval: '+values.join(', ')}>
      <defs><linearGradient id="fillSales" x2="0" y2="1"><stop stopColor="#47bd76" stopOpacity=".4"/><stop offset="1" stopColor="#47bd76" stopOpacity=".03"/></linearGradient></defs>
      {[15,47,80,112,145].map(y=><path key={y} d={'M10 '+y+'h480'} stroke="#ddebe3" strokeDasharray="4 3"/>)}
      <polygon points={'10,145 '+line+' 490,145'} fill="url(#fillSales)"/>
      <polyline points={line} stroke="#118751" strokeWidth="3" fill="none"/>
      {points.map(([x,y],i)=><circle key={i} cx={x} cy={y} r="5" fill="white" stroke="#128353" strokeWidth="2"><title>{date(now-days*day+i*days*day/count)+' · '+values[i]}</title></circle>)}
    </svg>
    <div className={s.row}><small>{date(now-days*day)}</small><small>{date(now)}</small></div>
  </section>;
}

function Status({orders}) {
  let sum=0;
  const parts=['Shipped','Processing','Partially shipped'].map((label,i)=>{
    const n=orders.filter(o=>o.status===label).length;
    const start=sum;
    sum+=orders.length?n*100/orders.length:0;
    return {label,n,color:colors[i],arc:colors[i]+' '+start+'% '+sum+'%'};
  });
  return <section className={s.panel}><h2>Orders by status</h2><div className={s.breakdown}>
    <div className={s.ring} style={{background:sum?'conic-gradient('+parts.map(p=>p.arc).join(',')+')':'#e4eee7'}}><b>{orders.length}<small>Orders</small></b></div>
    <div>{parts.map(p=><div key={p.label} className={s.legend}><i style={{background:p.color}}/>{p.label}<b>{p.n}</b></div>)}</div>
  </div></section>;
}

export default function Panel({demo=false,initialPage='Dashboard',users,products,orders,now,name}) {
  const ask=useDialog();
  const router=useRouter();
  useEffect(()=>{
    if(demo)return;
    const refresh=()=>{if(!document.hidden)router.refresh()};
    window.addEventListener('focus',refresh);
    return ()=>window.removeEventListener('focus',refresh);
  },[demo,router]);
  const [statusFilter,setStatusFilter]=useState('All');
  const [page,setPage]=useState(initialPage);
  const [days,setDays]=useState(30);
  const [q,setQ]=useState('');
  const [busy,setBusy]=useState(false);
  const vendors=users.filter(u=>u.role==='vendor'),customers=users.filter(u=>u.role==='customer');
  const recent=orders.filter(o=>new Date(o.createdAt).getTime()>=now-days*day);
  const isSample=p=>!demo && p.sample;
  const isPending=p=>!isSample(p) && !p.approved;
  const waiting=vendors.filter(v=>vendorStatus(v)==='Pending').length+products.filter(isPending).length;
  const ranks=new Map();
  for(const o of recent) for(const item of o.items) {
    const r=ranks.get(item.product)||{name:item.name,count:0,product:products.find(p=>p._id===item.product)};
    r.count+=item.qty;
    ranks.set(item.product,r);
  }
  const top=[...ranks.values()].sort((a,b)=>b.count-a.count);
  function go(p){if(!demo&&['Reviews','Vendors','Customers'].includes(p))router.refresh();setStatusFilter('All');setPage(p);setQ('');window.scrollTo(0,0)}
  async function logout(){
    if(demo||busy||!await ask(logoutDialog))return;
    setBusy(true);
    try {
      const r=await fetch('/api/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({logout:true})});
      if(!r.ok)throw new Error((await r.json()).error);
      location.replace('/dashboard');
    } catch(e){setBusy(false);await ask({notice:true,warning:true,title:'Action failed',message:e.message})}
  }
  function exportReport(){
    const rows=[['Order ID','Date','Amount INR','Shipment status'],...recent.map(o=>[o._id,date(o.createdAt),o.total,o.status])];
    const url=URL.createObjectURL(new Blob([rows.map(row=>row.join(',')).join('\r\n')],{type:'text/csv'}));
    const a=document.createElement('a');a.href=url;a.download=(demo?'demo-':'')+'orders-'+days+'d.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  const match=(...values)=>values.join(' ').toLowerCase().includes(q.trim().toLowerCase());
  function table(title,headers,rows,more) {
    return <section className={s.panel}><div className={s.row}><h2>{title}</h2>{more&&<button onClick={()=>go(more)}>See all →</button>}</div>
      <div className={s.scroll}><table><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((row,i)=><tr key={i}>{row.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table></div>
      {!rows.length&&<p>No matching records.</p>}</section>
  }
  function orderTable(list,short=false){
    return table(short?'Recent orders':'Orders',['Order ID','Customer','Amount','Status','Date',...short?[]:['Items']],
      list.map(o=>[o._id.slice(-8),o.name,money(o.total),<em>{o.status}</em>,date(o.createdAt),...short?[]:[
        o.items.map(i=>i.name+' × '+i.qty).join(', ')
      ]]),short?'Orders':null)
  }
  const searching=!!q.trim();
  const home=!searching&&page==='Dashboard';
  const report=!searching&&page==='Reports';
  const show=p=>searching||page===p;
  const vendorById=new Map(vendors.map(v=>[v._id,v]));
  const visibleProducts=products.filter(p=>(searching||page!=='Reviews'||isPending(p))&&(searching||page!=='Products'||statusFilter==='All'||listingStatus(p)===statusFilter)&&match(p.name,p.category,vendorById.get(p.vendor)?.name,vendorById.get(p.vendor)?.email,vendorById.get(p.vendor)?.storeName,p._id));
  const metrics=[['Orders','Total orders',recent.length,'Last '+days+' days'],['Customers','Total customers',customers.length,'All accounts'],['Vendors','Active vendors',vendors.filter(v=>v.approved).length,'Approved accounts'],['Products','Live products',products.filter(p=>p.approved&&!p.paused).length,'Approved listings']];
  return <div className={s.shell}>
    <aside className={s.side}>
      <a href="/" className={s.logo}><img src="/trolley.png" alt=""/>Reyalo <b>Market</b></a>
      <nav>{sections.filter(p=>!demo||!['Payments','SEO'].includes(p)).map(p=><button key={p} aria-current={!searching&&page===p?'page':undefined} onClick={()=>go(p)}><Icon name={p==='SEO'?'Search':p==='Reviews'?'Bell':p}/>{p}{p==='Reviews'&&<em>{waiting}</em>}</button>)}</nav>
      <div className={s.promo}><img src="/trolley.png" width="76" alt=""/><h2>Reyalo Market</h2><p>Explore the storefront from a shopper’s perspective.</p><a href="/">Visit store →</a></div>
    </aside>
    <div className={s.workspace}>
      <header className={s.bar}>
        <label><Icon name="Search"/><input type="search" placeholder="Search orders, products or people" aria-label="Search marketplace" value={q} onChange={e=>setQ(e.target.value)}/></label>
        <button title="Pending reviews" aria-label="Pending reviews" onClick={()=>go('Reviews')}><Icon name="Bell"/>{waiting}</button>
        <strong><b>{(name||'RM').slice(0,2).toUpperCase()}</b><span>{name}</span></strong>
        {demo?<a href="/admin">Sign in</a>:<button title="Logout" aria-label="Logout" onClick={logout}><Icon name="Logout"/></button>}
      </header>
      <div className={s.content}>
        <div className={s.heading}><div><h1>{searching?'Search results':home?'Welcome back, '+name+'!':page}</h1>
          <small>{demo?'Demo data · Live changes disabled':'Reyalo Market · Admin'}</small></div>
          {(home||report||page==='Orders')&&!searching&&<div className={s.row}><select aria-label="Order period" value={days} onChange={e=>setDays(+e.target.value)}>{[7,30,90,365].map(d=><option value={d} key={d}>Last {d} days</option>)}</select>
          <button className={s.primary} onClick={exportReport}><Icon name="Export"/>Export report</button></div>}
        </div>
        {!demo&&!searching&&page==='SEO'&&<SeoManager products={products}/>}
        {(home||report)&&<>
          <div className={s.metrics}>{metrics.map(([icon,label,value,hint])=><section key={icon} className={s.panel}><i><Icon name={icon}/></i><div>{label}<strong>{value}</strong><small>{hint}</small></div></section>)}</div>
          <div className={s.charts}><Graph orders={recent} days={days} now={now}/><Status orders={recent}/>
            <section className={s.panel}><h2>Quick actions</h2>{[['Reviews','Review requests'],['Vendors','Manage vendors'],['Orders','Order history'],['Reports','View reports']].map(([p,label])=><button className={s.quick} key={p} onClick={()=>go(p)}><Icon name={p==='Reviews'?'Bell':p}/>{label}</button>)}</section>
          </div>
          <div className={s.lower}>{orderTable(recent.slice(0,5),true)}
          <section className={s.panel}><div className={s.row}><h2>Top selling products</h2><button onClick={()=>go('Products')}>Products →</button></div>
          {!top.length&&<p>No sales in this period.</p>}
          {top.slice(0,5).map(({name,product:p,count},i)=><div className={s.seller} key={i}>
            {p?.sample?<i style={{backgroundPosition:(p.tile%4)*100/3+'% '+Math.floor(p.tile/4)*100/3+'%'}}/>:<img src={p?.image||'/trolley.png'} alt=""/>}
            <div>{name}<small>{p?.category}</small></div><em>{count} sold</em></div>)}</section></div>
        </>}
        {!demo&&(home||show('Orders')||page==='Vendors'||page==='Payments')&&<Payments role="admin"/>}
    {show('Orders')&&orderTable((searching?orders:recent).filter(o=>match(o.name,o._id,o.status,...o.items.map(i=>i.name))))}
        {!searching&&page==='Products'&&<div><select aria-label="Product status" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}>
          {['All','Live','Pending','Paused','Sample','Hidden sample'].map(f=><option key={f}>{f}</option>)}
        </select></div>}
        {(show('Products')||show('Reviews'))&&table((page==='Reviews'&&!searching?'Products awaiting review (':'Products (')+visibleProducts.length+')',
          ['Name','Category','Price','Stock','Vendor','Status','Actions'],
          visibleProducts.map(p=>{
            const vendor=isSample(p)?null:vendorById.get(p.vendor);
            const actions={product:p,admin:true,vendor,disabled:demo,refresh:()=>router.refresh()};
            const item=<span className={s.product}>
              {p.sample&&!p.image?<i style={{backgroundPosition:(p.tile%4)*100/3+'% '+Math.floor(p.tile/4)*100/3+'%'}}/>:
                <img src={p.image||'/trolley.png'} loading="lazy" alt=""/>}
              {p.name}
            </span>;
            return [
              isPending(p)?<ListingActions {...actions}>{item}</ListingActions>:p.paused||p.hidden?item:<a href={'/product/'+p._id}>{item}</a>,
              p.category,money(p.price),p.stock??'—',
              vendor?<span>{vendor.storeName||vendor.name}{isPending(p)&&<small style={{display:'block'}}>{vendor.email}</small>}</span>:'—',
              <em>{demo?(p.approved?'Live':'Pending'):listingStatus(p)}{p.paused&&isPending(p)?' · Pending':''}</em>,
              <ListingActions {...actions}/>
            ];
          }))}
        {show('Categories')&&table('Categories',['Category','Live','Samples','Pending','Paused'],
          [...new Set([...categories,...products.map(p=>p.category)])].filter(c=>match(c)).map(c=>{
            const group=products.filter(p=>p.category===c);
            return [c,group.filter(p=>p.approved&&!p.paused).length,group.filter(isSample).length,group.filter(isPending).length,group.filter(p=>p.paused).length];
          }))}
        {(show('Vendors')||show('Reviews'))&&table(page==='Reviews'?'Vendor applications':'Vendors',
          ['Store / Owner','Email','Phone','Address','Products','Status','Actions'],
          vendors.filter(v=>(searching||page!=='Reviews'||vendorStatus(v)==='Pending')&&match(v.name,v.email,v.storeName,v.phone)).map(v=>[
            <button className={s.vendorName} onClick={()=>document.getElementById('vendor-details-'+v._id)?.click()}>{v.storeName||v.name}{v.storeName&&<small style={{display:'block'}}>{v.name}</small>}</button>,
            v.email,v.phone||'—',[v.address,v.city,v.state,v.pinCode].filter(Boolean).join(', ')||'—',products.filter(p=>p.vendor===v._id).length,<em>{vendorStatus(v)}</em>,
            <VendorReview key={v._id+'-'+v.__v} vendor={v} demo={demo} count={products.filter(p=>p.vendor===v._id).length}/>
          ]))}
        {show('Customers')&&table('Customers',['Name','Mobile','Email','Delivery address','Account ID'],customers.filter(u=>match(u.name,u.email,u.phone,u._id)).map(u=>[u.name,u.phone||'—',u.email||'—',u.address||'—',u._id]))}
      </div>
    </div>
  </div>
}






