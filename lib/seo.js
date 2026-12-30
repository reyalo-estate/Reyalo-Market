import {categories} from './categories.js';

const production='https://www.reyalomarket.in';
const configured=new URL(process.env.NEXT_PUBLIC_SITE_URL||production);
export const origin=['reyalo-market.vercel.app','reyalomarket.in','www.reyalomarket.in'].includes(configured.hostname)
  ?production:configured.origin;
export function absolute(path){
  try{
    const url=new URL(path,origin);
    if(['http:','https:'].includes(url.protocol))return url.href;
  }catch{}
  return origin+'/reyalo-share.png';
}
export const live={approved:true,paused:{$ne:true},deleted:{$ne:true}};
export const slug=name=>String(name).normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,'-').slice(0,75).replace(/[\uD800-\uDBFF]$/,'').replace(/^-+|-+$/g,'')||'item';
export function categoryPath(name){
  const key=slug(name);
  const standard=categories.find(c=>slug(c)===key);
  const suffix=standard===name||(!standard&&name.toLowerCase().replaceAll(' ','-')===key&&!name.includes('-'))?'':'~'+Array.from(name,c=>c.codePointAt(0).toString(16)).join('.');
  return '/category/'+encodeURIComponent(key+suffix);
}
export const productPath=p=>'/product/'+(p.sample?'':encodeURIComponent(slug(p.name))+'-')+p._id;
export const indexable=p=>!p.sample&&p.approved&&!p.paused&&!p.deleted;
export function defaults(p){
  if(p.product)return {title:p.name+' – ₹'+p.price+' | Reyalo Market',description:(p.description||'Explore '+p.name+' in '+p.category+' at Reyalo Market.').trim().slice(0,160)};
  if(p.category)return {title:'Shop '+p.category+' Online | Reyalo Market',description:'Explore '+p.category+' at Reyalo Market. Compare prices, check availability and browse products from verified vendors.'};
  if(p.deals)return {title:'Deals & Offers | Reyalo Market',description:'Find current discounts across Reyalo Market. Compare original prices and savings on available products.'};
  return {title:'Reyalo Market | Shop Ayurveda, Beauty, Fashion & More',description:'Shop Ayurveda, skincare, groceries, fashion and home essentials from trusted vendors on Reyalo Market. Explore deals and enquire on WhatsApp.'};
}
export function meta(path,base,overrides={},image='/reyalo-share.png',index=true){
  const title=overrides.title||base.title,description=overrides.description||base.description;
  const images=[absolute(image||'/reyalo-share.png')];
  return {title,description,alternates:{canonical:absolute(path)},robots:{index,follow:true},
    openGraph:{type:'website',siteName:'Reyalo Market',url:absolute(path),title,description,images},
    twitter:{card:'summary_large_image',title,description,images}};
}
export function productGraph(p,summary,rows){
  const url=absolute(productPath(p));
  return {'@context':'https://schema.org','@graph':[
    {'@type':'Product',name:p.name,url,sku:String(p._id),description:p.description,category:p.category,
      image:[p.image,p.image2,p.image3,p.image4].filter(Boolean).map(absolute),
      offers:{'@type':'Offer',url,priceCurrency:'INR',price:p.price,availability:'https://schema.org/'+(p.stock>0?'InStock':'OutOfStock')},
      ...(summary?.count?{aggregateRating:{'@type':'AggregateRating',ratingValue:Number(summary.average.toFixed(1)),reviewCount:summary.count},
      review:rows.map(r=>({'@type':'Review',author:{'@type':'Person',name:r.author},reviewBody:r.comment,reviewRating:{'@type':'Rating',ratingValue:r.rating},datePublished:r.createdAt}))}:{})},
    {'@type':'BreadcrumbList',itemListElement:[['Home','/'],[p.category,categoryPath(p.category)],[p.name,productPath(p)]].map(([name,path],i)=>({'@type':'ListItem',position:i+1,name,item:absolute(path)}))}
  ]};
}
export const safeJson=data=>JSON.stringify(data).replace(/</g,'\\u003c');
