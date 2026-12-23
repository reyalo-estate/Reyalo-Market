import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { User } from './models.js';
export async function db() {
  global.conn ||= mongoose.connect(process.env.MONGODB_URI).catch(error=>{global.conn=null;throw error});
  await global.conn;
}
export async function me() {
  await db();
  const token=cookies().get('token')?.value;
  if(!token)return null;
  let id;
  try { ({id}=jwt.verify(token,process.env.JWT_SECRET,{algorithms:['HS256']})); }
  catch {return null;}
  if(!mongoose.isObjectIdOrHexString(id))return null;
  return User.findById(id).select('-password -upiId');
}
export const fail = (error, status = 400) => Response.json({ error }, { status });
