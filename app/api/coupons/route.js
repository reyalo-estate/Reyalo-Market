import mongoose from 'mongoose';
import {me,fail} from '../../../lib/server.js';
import {Product} from '../../../lib/models.js';
import {couponFields,dayIST,usedOrders,quoteCoupon} from '../../../lib/coupons.js';

export const dynamic='force-dynamic';
const table=name=>mongoose.connection.db.collection(name);
const valid=id=>typeof id==='string'&&/^[a-f0-9]{24}$/.test(id);
const oid=id=>new mongoose.Types.ObjectId(id);
const manager=u=>u?.role==='admin'||(u?.role==='vendor'&&u.approved);
const scope=u=>u?.role==='admin'?{}:{vendor:u._id};
export async function GET(req){
 const user=await me(),manage=new URL(req.url).searchParams.has('manage');
 if(manage&&!manager(user))return fail('Access denied.',403);
 const today=dayIST();
 const filter=manage?scope(user):{active:true,start:{$lte:today},end:{$gte:today}};
 const coupons=await table('coupons').find({...filter,deleted:false}).sort({_id:-1}).toArray();
 if(!coupons.length)return Response.json([]);
 const ids=coupons.map(c=>c._id);
 const usage=await table('orders').aggregate([
  {$match:{...usedOrders(new Date()),'items.couponId':{$in:ids}}},
  {$unwind:'$items'},{$match:{'items.couponId':{$in:ids}}},
  {$group:{_id:'$items.couponId',used:{$sum:1},
   mine:{$sum:{$cond:[{$eq:['$customer',user?._id||null]},1,0]}},
   verified:{$sum:{$cond:[{$eq:['$status','Verified']},1,0]}},
   discount:{$sum:{$cond:[{$eq:['$status','Verified']},'$items.couponDiscount',0]}}}}
 ]).toArray();
 const totals=new Map(usage.map(row=>[String(row._id),row]));
 const products=await Product.find({_id:{$in:coupons.map(c=>c.product)}}).select('name vendor approved paused deleted stock price').lean();
 const byId=new Map(products.map(p=>[String(p._id),p]));
 const rows=[];
 for(const c of coupons){
   const p=byId.get(String(c.product)),stats=totals.get(String(c._id))||{used:0,verified:0,discount:0,mine:0};
   if(manage){
    rows.push({...c,name:p?.name||c.name,used:stats.used,verified:stats.verified,discount:stats.discount});
   }else if(p?.approved&&!p.paused&&!p.deleted&&p.stock>=c.minQty&&quoteCoupon({_id:p._id,price:p.price,qty:c.minQty},c,today)&&String(p.vendor)===String(c.vendor)&&stats.used<c.limit&&stats.mine<c.perUser){
    const {_id,product,code,kind,value,cap,minQty,start,end,active,version}=c;
    rows.push({_id,product,code,kind,value,cap,minQty,start,end,active,version});
   }
 }
 return Response.json(rows,{headers:{'Cache-Control':'private, no-store'}});
}
export async function POST(req){
 const u=await me(),b=await req.json().catch(()=>null);
 if(!manager(u)||!b)return fail('Access denied.',403);
 const admin=u.role==='admin',create=b.action==='create';
 if(!['create','edit','delete','toggle'].includes(b.action)||admin&&(create||b.action==='delete'))return fail('Access denied.',403);
 const col=table('coupons'),now=new Date();
 if(!create&&(!valid(b.id)||!Number.isSafeInteger(b.version)))return fail('Invalid coupon.');
 const query=create?null:{_id:oid(b.id),...scope(u),deleted:false,version:b.version};
 const prior=query&&await col.findOne(query);
 if(!create&&!prior)return fail('Coupon changed. Refresh and retry.',409);
 const fields={updatedAt:now,updatedBy:u._id};
 if(b.action==='delete')Object.assign(fields,{deleted:true,active:false});
 else if(b.action==='toggle')fields.active=!prior.active;
 else{
   const values=couponFields(b);
   if(!values||create&&!valid(b.product))return fail('Check coupon code, dates, discount and limits.');
   const p=await Product.findOne({_id:create?b.product:prior.product,...scope(u),deleted:{$ne:true},approved:true}).select('name vendor price').lean();
   if(!p||prior&&String(p.vendor)!==String(prior.vendor))return fail('Select an approved product.');
   if(values.kind==='fixed'&&values.value>=p.price)return fail('Discount must be below the selling price.');
   Object.assign(fields,values,{name:p.name});
   if(create)Object.assign(fields,{product:p._id,vendor:u._id,version:0,createdAt:now,deleted:false});
 }
 try{
   if(create){
     await col.createIndex({product:1,code:1},{unique:true,partialFilterExpression:{deleted:false}});
     await col.insertOne(fields);
   }else if(!(await col.updateOne(query,{$set:fields,$inc:{version:1}})).matchedCount)return fail('Coupon changed. Refresh and retry.',409);
 }catch(e){if(e.code===11000)return fail('This product already has that code.',409);throw e}
 return Response.json({ok:true});
}
