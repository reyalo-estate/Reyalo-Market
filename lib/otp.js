import {vendorFields} from './vendorProfile.js';
import { createHmac, randomBytes, randomInt } from 'node:crypto';
import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  _id: String,
  challenge: { type: String, unique: true },
  digest: String,
  registration: { ...vendorFields, name: String, password: String, role: String, approved: Boolean },
  attempts: Number,
  retryAt: Date,
  expiresAt: { type: Date, expires: 0 }
});
if(process.env.NODE_ENV==='development'&&mongoose.models.LoginOtp&&!mongoose.models.LoginOtp.schema.path('registration.upiId'))mongoose.deleteModel('LoginOtp');
const Otp = mongoose.models.LoginOtp || mongoose.model('LoginOtp', schema);
const digest = (challenge, code) => createHmac('sha256', process.env.JWT_SECRET)
  .update('login:' + challenge + ':' + code).digest('hex');

export async function issueOtp(email, registration) {
  if (process.env.NODE_ENV !== 'development') throw new Error('Terminal OTP disabled');
  const challenge = randomBytes(24).toString('hex');
  const code = String(randomInt(100000, 1000000));
  const now = Date.now();
  try {
    await Otp.replaceOne({ _id: email, retryAt: { $lte: new Date(now) } }, {
      _id: email, challenge, registration, digest: digest(challenge, code),
      attempts: 5, retryAt: new Date(now + 30000), expiresAt: new Date(now + 300000)
    }, { upsert: true });
  } catch (error) {
    if (error.code === 11000) return null;
    throw error;
  }
  console.log('[Reyalo OTP ' + challenge.slice(0, 6) + '] ' + code + ' (valid 5 min)');
  return challenge;
}

export async function consumeOtp(challenge, code) {
  if (typeof challenge !== 'string' || !/^[a-f0-9]{48}$/.test(challenge) ||
      typeof code !== 'string' || !/^\d{6}$/.test(code)) return null;
  const filter = { challenge, attempts: { $gt: 0 }, expiresAt: { $gt: new Date() } };
  const record = await Otp.findOneAndDelete({ ...filter, digest: digest(challenge, code) }).lean();
  if (!record) await Otp.updateOne(filter, { $inc: { attempts: -1 } });
  return record;
}
