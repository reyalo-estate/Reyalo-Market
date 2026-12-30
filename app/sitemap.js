import {db} from '../lib/server';
import {Product} from '../lib/models';
import {policies} from '../lib/policies';
import {absolute,live,categoryPath,productPath} from '../lib/seo';
export const dynamic='force-dynamic';
export default async function sitemap(){
  await db();
  const items=await Product.find(live).select('name category price originalPrice').lean();
  const paths=['/','/about','/faqs',...policies.map(p=>'/policies/'+p.slug)];
  if(items.some(p=>p.originalPrice>p.price))paths.push('/deals');
  paths.push(...new Set(items.map(p=>categoryPath(p.category))));
  return [...paths,...items.map(productPath)].map(p=>({url:absolute(p)}));
}
