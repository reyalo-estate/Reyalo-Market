export const dynamic='force-dynamic';
import mongoose from 'mongoose';
import {me,fail} from '../../../lib/server';
import {Product} from '../../../lib/models';
import {categories,normalizeCategory} from '../../../lib/categories';

const collection=()=>mongoose.connection.collection('seoSettings');
export async function GET(){
  if((await me())?.role!=='admin')return fail('Admin only',403);
  const rows=await collection().find({},{projection:{title:1,description:1,verification:1}}).toArray();
  return Response.json(rows,{headers:{'Cache-Control':'private, no-store'}});
}
export async function PUT(req){
  const user=await me();
  if(user?.role!=='admin')return fail('Admin only',403);
  const body=await req.json().catch(()=>null);
  const key=body?.key;
  if(typeof key!=='string')return fail('Invalid page');
  if(key.startsWith('product:')){
    const id=key.slice(8);
    if(!/^[a-f0-9]{24}$/.test(id)||!await Product.exists({_id:id,deleted:{$ne:true}}))return fail('Invalid product');
  }else if(key.startsWith('category:')){
    const category=key.slice(9);
    if(!category||normalizeCategory(category)!==category||(!categories.includes(category)&&!await Product.exists({category,deleted:{$ne:true}})))return fail('Invalid category');
  }else if(!['home','deals'].includes(key))return fail('Invalid page');
  const data={};
  for(const [field,max] of [['title',120],['description',320],['verification',200]]){
    const value=body[field]??'';
    if(typeof value!=='string'||value.length>max)return fail('Invalid '+field);
    data[field]=value.trim();
  }
  if(data.verification&&(key!=='home'||!/^[\w-]+$/.test(data.verification)))return fail('Paste only the verification token.');
  await collection().updateOne({_id:key},{$set:{...data,updatedBy:user._id,updatedAt:new Date()}},{upsert:true});
  return Response.json({_id:key,...data});
}
