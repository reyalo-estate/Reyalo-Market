import mongoose from 'mongoose';
import { db, fail } from '../../../lib/server.js';

export async function POST(request) {
  const body = await request.json().catch(() => null);
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Invalid email');
  try {
    await db();
    await mongoose.connection.collection('newsletter').updateOne(
      { _id: email }, { $setOnInsert: { subscribedAt: new Date() } }, { upsert: true }
    );
    return Response.json({ok:true});
  } catch {
    return fail('Newsletter unavailable',503);
  }
}
