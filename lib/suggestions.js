import {categoryPath,productPath} from './seo.js';
export function suggestions(items,input,tr=x=>x){
  const query=input.trim().toLowerCase();
  if(!query)return [];
  const categories=[...new Set(items.map(p=>p.category))].filter(c=>(c+" "+tr(c)).toLowerCase().includes(query))
    .slice(0,2).map(label=>({label,href:categoryPath(label)}));
  const products=items.map(product=>{
    const name=product.name.toLowerCase();
    const rank=name.startsWith(query)?0:name.includes(query)?1:
      (product.category+" "+tr(product.category)).toLowerCase().includes(query)?2:[product.description,tr(product.description)].join(" ").toLowerCase().includes(query)?3:4;
    return {product,rank,label:product.name,href:productPath(product)};
  }).filter(item=>item.rank<4).sort((a,b)=>a.rank-b.rank).slice(0,5);
  return [...categories,...products];
}
