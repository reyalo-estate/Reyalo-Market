import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { User } from './models.js';
export async function db() {
  global.conn ||= mongoose.connect(process.env.MONGODB_URI);
  await global.conn;
}
export async function me() {
  await db();
  try { return await User.findById(jwt.verify(cookies().get('token')?.value, process.env.JWT_SECRET).id).select('-password'); }
  catch { return null; }
}
export const fail = (error, status = 400) => Response.json({ error }, { status });
