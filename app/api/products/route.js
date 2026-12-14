import {readProduct,applyMedia} from '../../../lib/productMedia.js';
import {releaseExpired} from '../../../lib/reservations.js';
import { me, db, fail } from '../../../lib/server.js';
import { Product, SampleListing, User } from '../../../lib/models.js';
import { listings } from '../../../lib/listings.js';
import { samples } from '../../../lib/samples.js';
import { categories,normalizeCategory } from '../../../lib/categories.js';

export const dynamic = 'force-dynamic';
const ok = () => Response.json({ok:true});
const conflict = () => fail('Listing changed. Refresh and review the latest details.',409);
const isVendor = user => user?.role==='vendor' && user.approved;
const read = req => req.json().catch(()=>null);

export async function GET(req) {
  if (!new URL(req.url).searchParams.has('manage')) {
    await db();
    await releaseExpired();
    const items=await listings();
    if(new URL(req.url).searchParams.has('categories')){
      return Response.json([...new Set([...categories,...items.map(p=>p.category).filter(Boolean)])]);
    }
    return Response.json(items);
  }
  const user = await me();
  if (user?.role==='admin') return Response.json(await listings(true));
  if (user?.role!=='vendor') return fail('Vendor or admin access required',403);
  return Response.json(await Product.find({vendor:user._id,deleted:{$ne:true}}).sort('-_id').lean());
}

function fields(body,sample=false) {
  const text = key => typeof body?.[key]==='string' ? body[key].trim() : '';
  const name=text('name'), category=normalizeCategory(text('category')), description=text('description'), image=text('image');
  const price=Number(body?.price), stock=Number(body?.stock);
  const originalPrice=body?.originalPrice ? Number(body.originalPrice) : null;
  if (!name || name.length>140 || !description || description.length>4000 || !category) return null;
  if (image && (image.length>2048 || !/^https?:\/\/[^\s]+$/i.test(image))) return null;
  if (Math.round(price*100)/100!==price || !Number.isFinite(price) || price<1 || (originalPrice!==null && (!Number.isFinite(originalPrice)||originalPrice<=price))) return null;
  if (!sample && (!Number.isSafeInteger(stock)||stock<0)) return null;
  return {name,category,description,image,price,originalPrice,...(sample?{}:{stock})};
}

async function matchCategory(data,user){
  if(categories.includes(data.category))return;
  const scope={deleted:{$ne:true}};
  if(user.role!=='admin')scope.$or=[{approved:true,paused:{$ne:true}},{vendor:user._id}];
  const existing=await Product.distinct('category',scope);
  data.category=normalizeCategory(data.category,existing.filter(Boolean));
}

export async function POST(req) {
  const user=await me();
  if (!isVendor(user)) return fail('Vendor approval required.',403);
  const upload=await readProduct(req);
  if(upload.error)return fail(upload.error,413);
  const data=fields(upload.body);
  if (!data) return fail('Check the product details, prices, stock and image URL.');
  const error=await applyMedia(data,upload);
  if(error)return fail(error);
  await matchCategory(data,user);
  await Product.create({...data,vendor:user._id,approved:false,paused:false,submittedAt:new Date()});
  return ok();
}

async function change(req,operation) {
  const user=await me(), admin=user?.role==='admin';
  if (!admin && (!isVendor(user)||operation==='moderate')) return fail('Access denied.',403);
  const upload=operation==='edit'?await readProduct(req):{body:await read(req)};
  if(upload.error)return fail(upload.error,413);
  const {body}=upload;
  const id=body?.id;
  const sample=samples.find(p=>p._id===id);
  if (typeof id!=='string'||(!sample&&!/^[a-f0-9]{24}$/i.test(id))) return fail('Invalid product.');
  if (sample&&!admin) return fail('Admin only.',403);
  const model=sample?SampleListing:Product;
  const scope={_id:id,deleted:{$ne:true},...(!admin?{vendor:user._id}:{})};
  const current=await model.findOne(scope).lean();
  if (!current&&!sample) return fail('Product not found.',404);
  const version=current?.__v??0;
  if (body.version!==version) return conflict();
  const updates={updatedAt:new Date()};
  if(operation==='delete') {
    updates.deleted=true;
    updates.photoBytes=null;updates.photoBytes2=null;updates.photoBytes3=null;updates.photoBytes4=null;updates.videoBytes=null;
  } else if(operation==='moderate') {
    if(body.action==='approve'&&!sample&&!current.approved) {
      if(!await User.exists({_id:current.vendor,role:'vendor',approved:true})) return fail('Approve the vendor first.');
      Object.assign(updates,{approved:true,reviewedAt:new Date()});
    } else if(body.action==='pause'||body.action==='resume') {
      updates.paused=body.action==='pause';
    } else return fail('Invalid action.');
  } else if(body.action==='stock'&&!sample) {
    if(!Number.isSafeInteger(body.stock)||body.stock<0) return fail('Invalid stock.');
    updates.stock=body.stock;
  } else {
    const data=fields(body,!!sample);
    if(!data) return fail('Check all fields. Original price must exceed the selling price.');
    const error=await applyMedia(data,upload,current,async field=>{
      const source=await model.findOne(scope).select(field);
      return source?.get(field);
    });
    if(error)return fail(error);
    await matchCategory(data,user);
    Object.assign(updates,data);
    if(!admin) Object.assign(updates,{approved:false,submittedAt:new Date(),reviewedAt:null});
  }
  if (!current) {
    try { await model.create({_id:id,...updates,__v:1}); }
    catch(e) { if(e.code===11000)return conflict(); throw e; }
  } else {
    const result=await model.updateOne({...scope,__v:current.__v??{$exists:false}},{$set:updates,$inc:{__v:1}});
    if(!result.matchedCount)return conflict();
  }
  return ok();
}
export const PUT=req=>change(req,'edit');
export const PATCH=req=>change(req,'moderate');
export const DELETE=req=>change(req,'delete');
