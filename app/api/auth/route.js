import { issueOtp, consumeOtp } from '../../../lib/otp.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers.js';
import { db, me, fail } from '../../../lib/server.js';
import { User } from '../../../lib/models.js';
export async function GET(req) {
  const user = await me();
  if (new URL(req.url).searchParams.has('summary')) return Response.json({ name: user?.name || '', authenticated: !!user });
  const pending = user?.role === 'admin' ? await User.find({ role: 'vendor', approved: false }).select('name email') : [];
  return Response.json({ user, pending });
}
export async function POST(req) {
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== 'object') return fail('Invalid request');
  if (b.logout) { cookies().delete('token'); return Response.json({}); }
  if (!process.env.JWT_SECRET) return fail('Session setup is incomplete', 503);
  await db();
  let user;
  if (b.challenge !== undefined) {
    const record = await consumeOtp(b.challenge, b.code);
    if (!record) return fail('Invalid or expired code. After 5 attempts, start again.', 401);
    if (record.registration?.password) {
      try {
        user = await User.create({ ...record.registration, email: record._id });
      } catch (error) {
        if (error.code === 11000) return fail('Account already exists. Please log in.', 409);
        throw error;
      }
    }
    if (!user) return fail('Please log in again.', 401);
  } else {
    const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : '';
    const password = typeof b.password === 'string' ? b.password : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return fail('Enter a valid email address.');
    user = await User.findOne({ email });
    if (b.register === true) {
      if (process.env.NODE_ENV !== 'development') return fail('OTP delivery is not configured.', 503);
      const name = typeof b.name === 'string' ? b.name.trim() : '';
      if (user || !name || password.length < 8) return fail('Use a new email, full name and a password of 8+ characters.');
      const role = b.role === 'vendor' ? 'vendor' : 'customer';
      const registration = { name, password: await bcrypt.hash(password, 10), role, approved: role === 'customer' };
      const challenge = await issueOtp(email, registration);
      if (!challenge) return fail('Wait 30 seconds before requesting another code.', 429);
      return Response.json({ challenge });
    } else if (!user || !(await bcrypt.compare(password, user.password))) {
      return fail('Wrong email or password', 401);
    }
  }
  cookies().set('token', jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' }), { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 604800 });
  return Response.json({ name: user.name });
}
export async function PATCH(req) {
  if ((await me())?.role !== 'admin') return fail('Admin only', 403);
  const id = (await req.json().catch(()=>null))?.id;
  if (typeof id !== 'string' || !/^[a-f0-9]{24}$/i.test(id)) return fail('Invalid vendor.');
  const result = await User.updateOne({_id:id, role:'vendor', approved:false}, {$set:{approved:true}});
  if (!result.matchedCount) return fail('Pending vendor not found.',404);
  return Response.json({});
}


export async function PUT(req) {
  const user = await me();
  if (!['customer', 'vendor'].includes(user?.role)) return fail('Please sign in.', 403);
  const data = await req.json().catch(() => null);
  const clean = key => typeof data?.[key] === 'string' ? data[key].trim() : '';
  const name = clean('name'), phone = clean('phone'), address = clean('address');
  if (!name || name.length > 80) return fail('Enter your full name (up to 80 characters).');
  if (phone && !/^(?:\+91[ -]?)?\d{10}$/.test(phone)) return fail('Enter a 10-digit mobile number, optionally with +91.');
  if (address.length > 400) return fail('Keep the address under 400 characters.');
  await User.updateOne({ _id: user._id, role: user.role }, { $set: { name, phone, address } });
  return Response.json({ name, phone, address });
}




