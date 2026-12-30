import {absolute,productPath,indexable} from './seo.js';

function escape(text){
  return String(text).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
}
export function merchantFeed(products){
  const items=products.filter(p=>indexable(p)&&p.image&&p.description&&p.price>0).map(p=>{
    const fields={'g:id':p._id,title:p.name.slice(0,150),description:p.description,link:absolute(productPath(p)),
      'g:image_link':absolute(p.image),'g:price':p.price.toFixed(2)+' INR',
      'g:availability':p.stock>0?'in_stock':'out_of_stock','g:product_type':p.category};
    return '<item>'+Object.entries(fields).map(([k,v])=>'<'+k+'>'+escape(v)+'</'+k+'>').join('')+'</item>';
  });
  return '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>Reyalo Market</title><link>'+escape(absolute('/'))+'</link><description>Reyalo Market products</description>'+items.join('')+'</channel></rss>';
}
