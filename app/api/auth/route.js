import {readAccount,prepareProof} from '../../../lib/vendorProof.js';
import {newCode,validOtp} from '../../../lib/access.js';
import {parseVendor} from '../../../lib/vendorProfile.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers.js';
import { db, me, fail } from '../../../lib/server.js';
import { User, Product } from '../../../lib/models.js';
function mobileNumber(value){
  if(typeof value!=='string')return '';
  const number=value.trim().replace(/^\+91[ -]?/,'');
  return /^\d{10}$/.test(number)?number:'';
}

// Older profiles may have saved a country prefix.
function phoneFilter(phone){
  return {$in:[phone,'+91'+phone,'+91 '+phone,'+91-'+phone]};
}
export async function GET(req) {
  const user = await me();
  if (new URL(req.url).searchParams.has('summary')) return Response.json({ name: user?.name || '', authenticated: !!user });
  const pending = user?.role === 'admin' ? await User.find({ role: 'vendor', approved: false, declineReason:null }).select('name email phone storeName') : [];
  return Response.json({ user, pending });
}
export async function POST(req) {
  const b = await readAccount(req);
  if (!b || typeof b !== 'object') return fail('Invalid request');
  if (b.logout) { cookies().delete('token'); return Response.json({}); }
  if (!process.env.JWT_SECRET) return fail('Session setup is incomplete', 503);
  await db();
  const email=typeof b.email==='string'?b.email.trim().toLowerCase():'';
  const password=typeof b.password==='string'?b.password:'';
  const validEmail=email.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const confirmsAge=b.confirmAge===true||b.confirmAge==='on';
  const ageMessage='Please confirm that you are at least 18 years old.';
  let user;
  if(b.register===true){
    const role=b.role??'customer';
    if(!['customer','vendor'].includes(role))return fail('Select Customer or Vendor.');
    if(!confirmsAge)return fail(ageMessage);
    const name=typeof b.name==='string'?b.name.trim():'';
    const phone=mobileNumber(b.phone);
    if(!phone)return fail('Enter a 10-digit mobile number.');
    if((role==='vendor'||email)&&!validEmail)return fail('Enter a valid email address.');
    if(!name||name.length>80||password.length<8)return fail('Enter a full name and a password of at least 8 characters.');
    const registration={name,role,ageConfirmedAt:new Date(),approved:role==='customer',phone,...(email?{email}:{})};
    if(role==='customer'){
      registration.refCode=newCode();
      registration.adult=b.adult==='on'||b.adult===true;
      const code=typeof b.ref==='string'?b.ref.trim().toUpperCase():'';
      if(code){
        if(!registration.adult)return fail('Select the referral option to use a referral code.');
        if(!/^RY[A-F0-9]{12}$/.test(code))return fail('Invalid referral code.');
        const owner=await User.findOne({refCode:code,role:'customer',adult:true,frozen:{$ne:true}});
        if(!owner||mobileNumber(owner.phone)===phone||(email&&owner.email===email))return fail('Invalid or self referral.');
        registration.sponsor=owner._id;
      }
    }
    if(role==='vendor'){
      const profile=parseVendor({...b,phone});
      if(profile.error)return fail(profile.error);
      const proof=await prepareProof(b);
      if(proof.error)return fail(proof.error);
      Object.assign(registration,profile.fields,proof.fields);
    }
    await User.init();
    if(await User.exists({phone:phoneFilter(phone)}))return fail('Mobile number already registered. Please log in.',409);
    registration.password=await bcrypt.hash(password,10);
    try{
      user=await User.create(registration);
    }catch(error){
      if(error.code===11000)return fail('Email or mobile number already registered. Please log in.',409);
      throw error;
    }
  }else{
    const value=b.identifier??b.phone??email;
    const login=typeof value==='string'?value.trim().toLowerCase():'';
    const phone=mobileNumber(login);
    if(!password||(!phone&&(!login.includes('@')||login.length>254)))return fail('Enter your registered mobile number or email and password.');
    user=await User.findOne(phone?{phone:phoneFilter(phone)}:{email:login});
    if(!user?.password||!(await bcrypt.compare(password,user.password)))return fail('Wrong email, mobile number or password.',401);
  }
  if(user.frozen)return fail('Account suspended. Contact support.',403);
  if(!user.ageConfirmedAt&&!confirmsAge)
    return Response.json({ageRequired:true,error:ageMessage},{status:403});
  if(user.twoFactor){
    if(!b.otp)return Response.json({otpRequired:true,error:'Enter your authenticator code.'},{status:401});
    const record=await User.findById(user._id).select('+otpSecret');
    if(record?.otpBlockedUntil>Date.now())return fail('Pause for a few minutes before retrying.',429);
    if(!record?.otpSecret||!validOtp(record.otpSecret,b.otp)){
      const count=(record?.otpFailures||0)+1;
      await User.updateOne({_id:user._id},{$set:{otpFailures:count%5,otpBlockedUntil:count>=5?Date.now()+300000:0}});
      return fail('Invalid authenticator code.',401);
    }
    await User.updateOne({_id:user._id},{$set:{otpFailures:0,otpBlockedUntil:0}});
  }
  if(user._id)await User.updateOne({_id:user._id},{
    ...(!user.ageConfirmedAt?{$set:{ageConfirmedAt:new Date()}}:{}),
    $push:{logins:{$each:[{date:new Date(),device:req.headers?.get('user-agent')?.slice(0,140)}],$slice:-20}}});
  cookies().set('token', jwt.sign({ id: user.id,v:user.sessionVersion||0 }, process.env.JWT_SECRET, { expiresIn: '7d' }), { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 604800 });
  return Response.json({name:user.name,role:user.role,approved:user.approved});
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
  if(action==='approve'&&(!vendor.proofId||!vendor.documentConsentAt||body.documentsReviewed!==true))
    return fail('Review all three vendor documents before approval.');
  scope.__v=vendor.__v??{$exists:false};
  let changed;
  if(action==='delete'){
    if(await Product.exists({vendor:id}))return fail('This account has product records and cannot be deleted.',409);
    changed=(await User.deleteOne(scope)).deletedCount;
  }else{
    const fields=action==='approve'?{approved:true}:{declineReason:reason};
    changed=(await User.updateOne(scope,{$set:fields,$unset:{privateProof:1,proofId:1},$inc:{__v:1}})).matchedCount;
  }
  if(!changed)return fail('Application changed. Refresh and review again.',409);
  return Response.json({});
}


export async function PUT(req) {
  const user = await me();
  if (!['customer', 'vendor'].includes(user?.role)) return fail('Please sign in.', 403);
  const data = await readAccount(req);
  const clean = key => typeof data?.[key] === 'string' ? data[key].trim() : '';
  const name = clean('name'), phone = mobileNumber(data?.phone), address = clean('address');
  if (!name || name.length > 80) return fail('Enter your full name (up to 80 characters).');
  if(!phone)return fail('Enter a 10-digit mobile number.');
  if(phone!==mobileNumber(user.phone)&&await User.exists({_id:{$ne:user._id},phone:phoneFilter(phone)}))
    return fail('Mobile number already registered.',409);
  if (address.length > 400) return fail('Keep the address under 400 characters.');
  let fields = {name,phone,address};
  if (user.role === 'vendor') {
    const profile = parseVendor({...data,phone});
    if (profile.error) return fail(profile.error);
    fields = {name,...profile.fields,declineReason:null};
    if(!user.approved&&(!user.proofId||user.declineReason||data.front)){
      const proof=await prepareProof(data);
      if(proof.error)return fail(proof.error);
      Object.assign(fields,proof.fields);
    }
  }
  const filter={_id:user._id,role:user.role};
  if(user.role==='vendor')filter.__v=user.__v??{$exists:false};
  let result;
  try{result=await User.updateOne(filter,{$set:fields,$inc:{__v:1}});}
  catch(error){
    if(error.code===11000)return fail('Mobile number already registered.',409);
    throw error;
  }
  if(!result.matchedCount)return fail('Profile changed. Please refresh.',409);
  return Response.json({ name, phone, address });
}




