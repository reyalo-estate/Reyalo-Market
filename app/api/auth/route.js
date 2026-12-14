import {parseVendor} from '../../../lib/vendorProfile.js';
import { issueOtp, consumeOtp } from '../../../lib/otp.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers.js';
import { db, me, fail } from '../../../lib/server.js';
import { User, Product } from '../../../lib/models.js';
export async function GET(req) {
  const user = await me();
  if (new URL(req.url).searchParams.has('summary')) return Response.json({ name: user?.name || '', authenticated: !!user });
  const pending = user?.role === 'admin' ? await User.find({ role: 'vendor', approved: false, declineReason:null }).select('name email') : [];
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
      if (role === 'vendor') {
        const profile = parseVendor(b);
        if (profile.error) return fail(profile.error);
        Object.assign(registration, profile.fields);
      }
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
  const body=await req.json().catch(()=>null);
  const {id,action,version}=body||{};
  if(typeof id!=='string'||!/^[a-f0-9]{24}$/i.test(id)||!Number.isSafeInteger(version)||version<0)
    return fail('Invalid vendor application.');
  if(!['approve','decline','delete'].includes(action))return fail('Invalid review action.');
  const reason=typeof body.reason==='string'?body.reason.trim():'';
  if(action==='decline'&&(!reason||reason.length>300))return fail('Enter a reason of up to 300 characters.');
  const scope={_id:id,role:'vendor',approved:false};
  const vendor=await User.findOne(scope).lean();
  if(!vendor)return fail('Unapproved vendor not found.',404);
  if((vendor.__v??0)!==version||(vendor.declineReason&&action!=='delete'))
    return fail('Application changed. Refresh and review the latest details.',409);
  scope.__v=vendor.__v??{$exists:false};
  let changed;
  if(action==='delete'){
    if(await Product.exists({vendor:id}))return fail('This account has product records and cannot be deleted.',409);
    changed=(await User.deleteOne(scope)).deletedCount;
  }else{
    const fields=action==='approve'?{approved:true}:{declineReason:reason};
    changed=(await User.updateOne(scope,{$set:fields,$inc:{__v:1}})).matchedCount;
  }
  if(!changed)return fail('Application changed. Refresh and review again.',409);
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
  let fields = {name,phone,address};
  if (user.role === 'vendor') {
    const profile = parseVendor(data);
    if (profile.error) return fail(profile.error);
    fields = {name,...profile.fields,declineReason:null};
  }
  const filter={_id:user._id,role:user.role};
  if(user.role==='vendor')filter.__v=user.__v??{$exists:false};
  const result=await User.updateOne(filter,{$set:fields,$inc:{__v:1}});
  if(!result.matchedCount)return fail('Profile changed. Please refresh.',409);
  return Response.json({ name, phone, address });
}




