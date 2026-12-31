
import {serverText} from '../../lib/locale';
import { shipmentStatus } from '../../lib/shipment';
import { me } from '../../lib/server';
import { User, Order } from '../../lib/models';
import { samples } from '../../lib/samples';
import {listings} from '../../lib/listings';
import Panel from './Panel';
import s from './admin.module.css';

export const dynamic = 'force-dynamic';
export const metadata = {title:'Admin | Reyalo Market', robots:{index:false}};

function demoData(now) {
  const users = ['Amit Sharma','Priya Singh','Rahul Verma','Neha Patel','Arjun Kumar','Kavya Rao','Riya Das','Rohan Jain','Neem Studio','Earth Goods','Indigo House','Leaf & Loom'].map((name,i) => ({
    _id:String(i), name, role:i<8?'customer':'vendor', approved:i!==11, email:'demo'+i+'@example.invalid'
  }));
  const products = samples.map((p,i)=>({...p,approved:i!==3,vendor:String(8+i%3),stock:12+i}));
  const orders = Array.from({length:92},(_,i)=>{
    const p=products[(i*7)%16], qty=1+i%3;
    return {_id:'RM-'+(34821-i),name:users[i%8].name,total:p.price*qty,
      createdAt:new Date(now-(Math.floor(i/3)+i%3/4)*86400000).toISOString(),
      status:['Processing','Partially shipped','Shipped'][i%3],
      items:[{product:p._id,name:p.name,qty}]};
  });
  return {users,products,orders};
}

export default async function Admin({searchParams}) {
  const tr=serverText();
  const now=Date.now();
  if(searchParams.preview==='1') return <Panel key="preview" demo now={now} name="Reyalo Admin" {...demoData(now)} />;
  const user=await me();
  if(user?.role!=='admin') return <div className={s.gate}><section>
    <img src="/trolley.png" width="86" alt={tr("Reyalo Market")}/>
    <h1>{tr("Reyalo Market Admin")}</h1>
    <p>{user?tr('This account does not have admin access.'):tr('Sign in with your admin account to manage the marketplace.')}</p>
    <a href="/dashboard">{user?tr('My account'):tr('Admin login')}</a>
    <a href="/admin?preview=1">{tr("Explore demo dashboard →")}</a>
  </section></div>;
  const [users, products, orders] = await Promise.all([
    User.find({role:{$in:['customer','vendor']}}).select('name email role approved phone address storeName city state pinCode declineReason proofId identityType __v').lean(),
    listings(true),
    Order.find({status:'Verified'}).select('name total createdAt items deliveredAt subs.awb').sort('-createdAt').lean()
  ]);
  for(const order of orders){
    order.status=order.deliveredAt?'Delivered':shipmentStatus(order.subs);
    delete order.subs;
  }
  const data=JSON.parse(JSON.stringify({users,products,orders}));
  return <Panel initialPage={searchParams.section==='coupons'?'Coupons':searchParams.section==='business'?'Business':searchParams.section==='seo'?'SEO':searchParams.section==='reviews'?'Reviews':searchParams.section==='products'?'Products':'Dashboard'} key="live" now={now} name={user.name} {...data}/>;
}


