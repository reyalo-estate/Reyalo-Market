import {releaseExpired} from '../../../lib/reservations';
import {notFound} from 'next/navigation';
import {db} from '../../../lib/server';
import {User} from '../../../lib/models';
import {listings} from '../../../lib/listings';
import descriptions from './descriptions';
import Details from './Details';

export const dynamic='force-dynamic';

export default async function ProductPage({params}) {
  const id=params.id;
  if(!/^(?:[a-f0-9]{24}|sample-\d+)$/.test(id)) notFound();
  await db();
  await releaseExpired();
  const catalog=await listings();
  const product=catalog.find(p=>String(p._id)===id);
  if(!product) notFound();
  const related=catalog.filter(p=>p.category===product.category && p!==product).slice(0,4);
  if(product.sample&&!product.updatedAt) product.overview=descriptions[product.tile];
  const seller=product.vendor && await User.findOne({_id:product.vendor,role:'vendor'}).select('name storeName').lean();
  const data=JSON.parse(JSON.stringify({product,related,seller:seller?.name||seller?.storeName}));
  return <Details {...data}/>;
}
