import {cache} from 'react';
import {releaseExpired} from '../../../lib/reservations';
import {notFound,permanentRedirect} from 'next/navigation';
import {db} from '../../../lib/server';
import {User,Product,Review} from '../../../lib/models';
import {listings} from '../../../lib/listings';
import {defaults,meta,productPath,productGraph,live} from '../../../lib/seo';
import {settings} from '../../../lib/seoSettings';
import Structured from '../../../components/Structured';
import descriptions from './descriptions';
import Details from './Details';

export const dynamic='force-dynamic';

const load=cache(async segment=>{
  const id=segment.match(/(?:^|-)([a-f0-9]{24})$/)?.[1];
  if(!id&&!/^sample-\d+$/.test(segment))notFound();
  await db();
  await releaseExpired();
  if(!id){
    const catalog=await listings();
    const product=catalog.find(p=>String(p._id)===segment);
    if(!product)notFound();
    if(!product.updatedAt)product.overview=descriptions[product.tile];
    return {product,related:catalog.filter(p=>p.category===product.category&&p!==product).slice(0,4)};
  }
  const product=await Product.findOne({...live,_id:id}).lean();
  if(!product)notFound();
  if(productPath(product)!=='/product/'+encodeURIComponent(segment))permanentRedirect(productPath(product));
  return {product};
});

export async function generateMetadata({params}){
  const {product:p}=await load(params.id);
  const custom=p.sample?{}:await settings('product:'+p._id);
  return meta(productPath(p),defaults({...p,product:true}),custom,p.image,!p.sample);
}

export default async function ProductPage({params}){
  const {product,related}=await load(params.id);
  const id=String(product._id);
  const [more,seller,summary,rows]=await Promise.all([
    related||Product.find({...live,category:product.category,_id:{$ne:product._id}}).select('name category price image').sort('-_id').limit(4).lean(),
    product.vendor&&User.findOne({_id:product.vendor,role:'vendor'}).select('name storeName').lean(),
    Review.aggregate([{$match:{product:id}},{$group:{_id:null,count:{$sum:1},average:{$avg:'$rating'}}}]),
    Review.find({product:id}).select('author rating comment image createdAt updatedAt').sort({updatedAt:-1,_id:-1}).limit(5).lean()
  ]);
  const reviews={count:summary[0]?.count||0,average:summary[0]?.average||0,rows};
  const data=JSON.parse(JSON.stringify({product,related:more,reviews,seller:seller?.name||seller?.storeName}));
  return <>{!product.sample&&<Structured data={productGraph(product,summary[0],rows)}/>}<Details {...data}/></>;
}
