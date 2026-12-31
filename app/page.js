export const dynamic='force-dynamic';
import {permanentRedirect} from 'next/navigation';
import {settings} from '../lib/seoSettings';
import mongoose from 'mongoose';
import {productPath} from '../lib/seo';
import {absolute,categoryPath,defaults,meta} from '../lib/seo';
import Structured from '../components/Structured';
import {releaseExpired} from '../lib/reservations';
import { db } from '../lib/server';
import { listings } from '../lib/listings';
import Catalog from './Catalog';

function first(value) {
  return (Array.isArray(value) ? value[0] : value) || '';
}

export async function generateMetadata({searchParams:s}){
  const custom=await settings('home');
  const privateView=!!(s.q||s.view||s.filter||s.category);
  return {...meta('/',defaults({}),custom,undefined,!privateView),
    verification:{google:custom.verification||process.env.GOOGLE_SITE_VERIFICATION||undefined}};
}
export default async function Home({ searchParams }) {
  const q = first(searchParams.q);
  const view = first(searchParams.view);
  const category = first(searchParams.category) || 'All';
  if(!q&&(!view||view==='deals')&&!(view&&category!=='All')&&!searchParams.filter){
    const path=view==='deals'?'/deals':category!=='All'&&category.length<=40?categoryPath(category):'';
    if(path){
      const params=new URLSearchParams(searchParams);
      params.delete('view');params.delete('category');
      permanentRedirect(path+(params.size?'?'+params:''));
    }
  }
  await db();
  await releaseExpired();
  const products = JSON.parse(JSON.stringify(await listings()));
  const banner=!q&&!view&&category==='All'?await mongoose.connection.db.collection('marketPlan').findOne({_id:'banner'}):null;
  const featured=banner?.product&&products.find(p=>p._id===String(banner.product));
  return <>{!q&&!view&&<Structured data={{"@context":"https://schema.org","@graph":[{"@type":"Organization",name:"Reyalo Market",url:absolute("/"),logo:absolute("/trolley.png")},{"@type":"WebSite",name:"Reyalo Market",url:absolute("/")}]}}/>}<Catalog promotion={featured?{href:productPath(featured),title:banner.title,price:featured.price}:null} all={products} initialFilter={first(searchParams.filter)} key={JSON.stringify([q, view, category])} q={q} view={view} category={category} /></>;
}


