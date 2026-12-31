import {me,fail} from '../../../../lib/server.js';
import {Order} from '../../../../lib/models.js';

export const dynamic='force-dynamic';
export async function GET(req){
  const user=await me();
  if(user?.role!=='admin')return fail('Access denied.',403);
  const id=new URL(req.url).searchParams.get('order');
  if(!/^[a-f0-9]{24}$/i.test(id))return fail('Invalid order.');
  const row=await Order.findOne({_id:id,direct:true,hasProof:true}).select('+paymentProof');
  if(!row?.paymentProof)return fail('Not found.',404);
  return new Response(new Uint8Array(row.paymentProof),{headers:{
    'Content-Type':'image/webp','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'
  }});
}
