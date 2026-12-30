import {db} from '../../lib/server';
import {Product} from '../../lib/models';
import {live} from '../../lib/seo';
import {merchantFeed} from '../../lib/merchant';
export const dynamic='force-dynamic';
export async function GET(){
  await db();
  const items=await Product.find(live).select('approved name description category image price stock').lean();
  return new Response(merchantFeed(items),{headers:{'Content-Type':'application/xml; charset=utf-8','X-Robots-Tag':'noindex'}});
}
