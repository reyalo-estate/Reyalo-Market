import {cache} from 'react';
import {notFound} from 'next/navigation';
import {db} from '../lib/server';
import {releaseExpired} from '../lib/reservations';
import {listings} from '../lib/listings';
import {categories} from '../lib/categories';
import {categoryPath,defaults,meta,indexable} from '../lib/seo';
import {settings} from '../lib/seoSettings';
import Catalog from './Catalog';

const load=cache(async slug=>{
  await db();
  await releaseExpired();
  const products=await listings();
  const category=slug?[...categories,...products.map(p=>p.category)].find(c=>categoryPath(c)==='/category/'+encodeURIComponent(slug)):'All';
  if(!category)notFound();
  const items=products.filter(p=>slug?p.category===category:p.originalPrice>p.price);
  return {category,items};
});
export async function collectionMeta({params}){
  const slug=params?.slug;
  const {category,items}=await load(slug);
  const path=slug?categoryPath(category):'/deals';
  const key=slug?'category:'+category:'deals';
  const tile=slug?categories.indexOf(category):8;
  const image=tile>=0?'/category-'+tile+'.webp':items.find(p=>p.image)?.image;
  return meta(path,defaults(slug?{category}:{deals:true}),await settings(key),image,items.some(indexable));
}
export default async function Collection({params}){
  const {category,items}=await load(params?.slug);
  return <Catalog all={JSON.parse(JSON.stringify(items))} q="" initialFilter="" category={category} view={params?.slug?'':'deals'}/>;
}
