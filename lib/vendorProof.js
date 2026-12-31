import sharp from 'sharp';
import {randomBytes,hkdfSync,createCipheriv,createDecipheriv} from 'node:crypto';

export async function readAccount(req){
  if(!req.headers?.get('content-type')?.startsWith('multipart/form-data'))return req.json().catch(()=>null);
  if(Number(req.headers.get('content-length'))>4100000)return null;
  const data=await req.formData().catch(()=>null);
  if(!data)return null;
  const obj=Object.fromEntries(data);
  obj.register=obj.register==='true';
  return obj;
}

const key=()=>hkdfSync('sha256',process.env.VENDOR_DOCUMENT_KEY||process.env.JWT_SECRET,'Reyalo','vendor-documents-v1',32);
export async function prepareProof(data){
  if(!['aadhaar','voter'].includes(data.identityType)||data.documentConsent!=='on')
    return {error:'Identity proof, PAN and consent are required.'};
  const files=['front','back','pan'].map(k=>data[k]);
  if(files.some(f=>!f?.size||typeof f.arrayBuffer!=='function'||f.size>1250000))
    return {error:'Upload both sides of your ID and the front of your PAN card.'};
  const docs={},id=randomBytes(16).toString('hex');
  try{
    const seen=new Set();
    for(const field of ['front','back','pan']){
      const image=sharp(Buffer.from(await data[field].arrayBuffer()),{limitInputPixels:16000000});
      const info=await image.metadata();
      if(!['jpeg','png','webp'].includes(info.format)||Math.min(info.width,info.height)<180||info.pages>1)throw Error();
      const bytes=await image.rotate().resize({width:1700,height:1700,fit:'inside',withoutEnlargement:true}).webp({quality:90}).toBuffer();
      const tag=bytes.toString('base64');
      if(seen.has(tag))return {error:'Choose three different document photos.'};
      seen.add(tag);
      const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key(),iv);
      cipher.setAAD(Buffer.from(id+field));
      const body=Buffer.concat([cipher.update(bytes),cipher.final()]);
      docs[field]=Buffer.concat([iv,cipher.getAuthTag(),body]).toString('base64');
    }
  }catch{return {error:'Choose clear JPG, PNG or WebP document photos.'}}
  return {fields:{identityType:data.identityType,documentConsentAt:new Date(),proofId:id,privateProof:JSON.stringify(docs)}};
}
export function openProof(row,field){
  const raw=Buffer.from(JSON.parse(row.privateProof)[field],'base64');
  const dec=createDecipheriv('aes-256-gcm',key(),raw.subarray(0,12));
  dec.setAAD(Buffer.from(row.proofId+field));
  dec.setAuthTag(raw.subarray(12,28));
  return Buffer.concat([dec.update(raw.subarray(28)),dec.final()]);
}
