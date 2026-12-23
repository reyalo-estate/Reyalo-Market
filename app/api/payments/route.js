import {adminUpi} from '../../../lib/upi.js';
import mongoose from 'mongoose';
import {me,fail} from '../../../lib/server.js';
import {Order,Product,User} from '../../../lib/models.js';
import {releaseExpired} from '../../../lib/reservations.js';

const valid=id=>typeof id==='string'&&/^[a-f\d]{24}$/i.test(id);
const clean=v=>typeof v==='string'?v.trim():'';
const pending='Pending Payment', review='Pending Verification', confirmed='Awaiting Admin Approval';
const customerFields='name items total status createdAt expiresAt store adminCollected upiId utr payer paid submittedAt reason';
const fields=customerFields+' payoutAmount commission settlement settledAt';
const scope=u=>u.role==='admin'?{}:u.role==='vendor'?{'items.vendor':u._id}:{customer:u._id};
export async function GET(req){
  const u=await me();
  if(!u)return fail('Please sign in.',401);
  await releaseExpired();
  const id=req?.url&&new URL(req.url).searchParams.get('order');
  if(id&&!valid(id))return fail('Invalid order.');
  const submitted={utr:{$type:'string',$ne:''},status:{$in:[review,'Verified','Rejected',confirmed]}};
  const filter=u.role!=='customer'?submitted:id?{_id:id}:{$or:[submitted,{status:pending,expiresAt:{$gt:new Date()}}]};
  const rows=await Order.find({...scope(u),direct:true,...filter})
    .select(u.role==='customer'?customerFields:fields).sort('-createdAt').lean();
  return Response.json(rows);
}

export async function POST(req){
  const u=await me();
  if(u?.role!=='customer')return fail('Sign in as a customer.',403);
  const b=await req.json().catch(()=>null);
  const phone=clean(b?.phone),address=clean(b?.address),qty=b?.qty;
  if(!valid(b?.product)||!Number.isSafeInteger(qty)||qty<1||!/^(\+91[ -]?)?\d{10}$/.test(phone)||!address||address.length>400)
    return fail('Check quantity, mobile number and delivery address.');
  await Order.init();
  await releaseExpired();
  const minutes=Number(process.env.UPI_RESERVE_MINUTES)||30;
  try {
    return await mongoose.connection.transaction(async session=>{
      const active=await Order.findOne({customer:u._id,direct:true,status:pending}).select(fields).session(session);
      if(active)return fail('Resume or cancel your open payment in My Account first.');
      const p=await Product.findOne({_id:b.product,approved:true,paused:{$ne:true},deleted:{$ne:true},stock:{$gte:qty}}).session(session);
      if(!p||p.price!==b.price)return fail('Stock or price changed. Refresh the product.');
      const vendor=await User.findOne({_id:p.vendor,approved:true,role:'vendor'}).session(session);
      if(!vendor)return fail('Seller unavailable.');
      const paise=Math.round(p.price*100)*qty;
      if(!Number.isSafeInteger(paise)||Math.round(p.price*100)/100!==p.price)return fail('Invalid price.');
      await Product.updateOne({_id:p._id},{$inc:{stock:-qty,__v:1}},{session});
      const fee=Math.round(paise/20);
      const [order]=await Order.create([{direct:true,customer:u._id,name:u.name,phone,address,
        store:vendor.storeName||vendor.name,adminCollected:true,upiId:adminUpi,
        total:paise/100,commission:fee/100,payoutAmount:(paise-fee)/100,
        items:[{product:p._id,vendor:p.vendor,name:p.name,price:p.price,qty}],
        status:pending,expiresAt:new Date(Date.now()+Math.min(1440,Math.max(1,minutes))*60000)}],{session});
      return Response.json({_id:order._id,items:order.items,store:order.store,adminCollected:order.adminCollected,upiId:order.upiId,total:order.total,status:order.status,expiresAt:order.expiresAt});
    });
  }catch(e){return fail(e.code===11000?'Open My Account to resume your payment.':'Could not reserve stock. Please check My Account before retrying.',409);}
}

export async function PATCH(req){
  const u=await me(),b=await req.json().catch(()=>null);
  if(!u||!valid(b?.id))return fail('Invalid request.',403);
  const now=new Date(),query={_id:b.id,direct:true,...scope(u)};
  const o=await Order.findOne(query);
  if(!o)return fail('Order unavailable.',404);
  query.status=o.status;
  let changes;
  if(u.role==='customer'&&o.status===pending){
    if(o.expiresAt<=now){
      await releaseExpired();
      return fail('Expired. If already paid, contact support with your reference. Do not pay again.');
    }
    query.expiresAt={$gt:now};
    if(b.action==='cancel')return release(query,'Cancelled');
    const utr=clean(b.utr),payer=clean(b.payer),paid=clean(b.paid);
    if(b.action!=='submit'||!/^\d{12}$/.test(utr)||!payer||payer.length>100||!/^\d{1,10}(\.\d{1,2})?$/.test(paid)||Number(paid)<=0)
      return fail('Enter the 12-digit UTR, payer name and amount.');
    changes={utr,payer,paid:Number(paid),submittedAt:now,status:review};
  }else if(!o.adminCollected&&u.role==='vendor'&&u.approved&&o.status===review){
    if(b.action==='reject'&&clean(b.reason)&&b.reason.length<=300)return release(query,'Rejected',b.reason.trim());
    if(b.action!=='verify'||!o.utr||o.total!==o.paid)return fail('Check amount or enter a rejection reason.');
    changes={status:confirmed,vendorConfirmedAt:now,vendorConfirmedBy:u._id};
  }else if(u.role==='admin'&&(o.adminCollected?o.status===review:
    o.status===confirmed&&o.vendorConfirmedAt&&String(o.vendorConfirmedBy)===String(o.items[0].vendor))){
    if(o.adminCollected&&b.action==='reject'&&clean(b.reason)&&b.reason.length<=300)
      return release(query,'Rejected',b.reason.trim());
    if(b.action!=='approve'||!o.utr||o.total!==o.paid)return fail('Check the bank credit, UTR and amount.');
    changes={status:'Verified',verifiedAt:now,verifiedBy:u._id,subs:[{vendor:o.items[0].vendor,status:'Processing'}]};
  }else if(u.role==='admin'&&o.status==='Verified'&&!o.settledAt&&b.action===(o.adminCollected?'payout':'settle')){
    const settlement=clean(b.reference);
    if(!settlement||settlement.length>100)return fail('Enter a valid transfer reference.');
    query.settledAt=null;
    changes={settledAt:now,settledBy:u._id,settlement};
  }else return fail('Action unavailable.',403);
  try{
    const updated=await Order.findOneAndUpdate(query,{$set:changes},{new:true}).select(u.role==='customer'?customerFields:fields);
    return updated?Response.json(updated):fail('Order changed. Refresh to check its status.',409);
  }catch(e){if(e.code===11000)return fail('UTR already submitted. Check My Account or contact support.');throw e;}
}

async function release(query,status,reason){
  const ok=await releaseExpired(query,status,reason);
  return ok?Response.json({status}):fail('Order changed. Refresh to check its status.',409);
}
