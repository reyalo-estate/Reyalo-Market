import {randomBytes,createCipheriv,createDecipheriv,createHash} from 'node:crypto';
import {TOTP,Secret} from 'otpauth';
export const newCode=()=>'RY'+randomBytes(6).toString('hex').toUpperCase();
const key=()=>createHash('sha256').update('authenticator:'+process.env.JWT_SECRET).digest();
export function seal(secret){
  const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key(),iv);
  return Buffer.concat([iv,cipher.update(secret,'utf8'),cipher.final(),cipher.getAuthTag()]).toString('base64');
}
export function validOtp(encoded,token){
  if(typeof token!=='string'||!/^\d{6}$/.test(token))return false;
  const b=Buffer.from(encoded,'base64'),dec=createDecipheriv('aes-256-gcm',key(),b.subarray(0,12));
  dec.setAuthTag(b.subarray(-16));
  const secret=Buffer.concat([dec.update(b.subarray(12,-16)),dec.final()]).toString();
  return new TOTP({secret:Secret.fromBase32(secret)}).validate({token,window:1})!==null;
}
