import {me,fail} from '../../../lib/server.js';
import {User} from '../../../lib/models.js';
import {openProof} from '../../../lib/vendorProof.js';

export const dynamic='force-dynamic';
export async function GET(req){
  if((await me())?.role!=='admin')return fail('Admin only',403);
  const q=new URL(req.url).searchParams,id=q.get('id'),field=q.get('side');
  if(!/^[a-f0-9]{24}$/.test(id)||!['front','back','pan'].includes(field))return fail('Invalid request');
  const row=await User.findOne({_id:id,role:'vendor',approved:false}).select('proofId +privateProof').lean();
  if(!row?.privateProof||row.proofId!==q.get('version'))return fail('Document unavailable.',404);
  try{
    return new Response(new Uint8Array(openProof(row,field)),{headers:{
      'Content-Type':'image/webp','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',
      'Cross-Origin-Resource-Policy':'same-origin','Referrer-Policy':'no-referrer'
    }});
  }catch{return fail('Document unavailable.',409)}
}
