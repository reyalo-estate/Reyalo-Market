import {test} from 'node:test';
import assert from 'node:assert/strict';
import {productPath,categoryPath,absolute,productGraph,safeJson,defaults,meta} from '../lib/seo.js';
import {merchantFeed} from '../lib/merchant.js';

const p={_id:'a'.repeat(24),name:'Green Tea & Mint',category:'Grocery',price:100.5,stock:3,image:'/tea.webp',approved:true,description:'Tea < Mint & Herbs'};
test('Product and category paths stay unique and safe',()=>{
  assert.equal(productPath(p),'/product/green-tea-mint-'+p._id);
  assert.equal(productPath({sample:true,_id:'sample-4'}),'/product/sample-4');
  assert.equal(categoryPath('Home & Kitchen'),'/category/home-kitchen');
  assert.notEqual(categoryPath('Home Kitchen'),categoryPath('Home & Kitchen'));
  assert.notEqual(categoryPath('Face-Wash'),categoryPath('Face Wash'));
  assert.ok(!categoryPath('Hair / Care').slice(10).includes('/'));
  assert.ok(decodeURIComponent(categoryPath('कपड़े')).includes('कपड़े'));
});
test('Metadata defaults, overrides and social cards share a canonical URL',()=>{
  const path=productPath(p),base=defaults({...p,product:true});
  const m=meta(path,base,{title:'Test'},p.image);
  assert.equal(m.title,'Test');
  assert.equal(m.openGraph.url,absolute(path));
  assert.equal(m.twitter.images[0],absolute(p.image));
  assert.equal(m.alternates.canonical,m.openGraph.url);
  assert.equal(meta(path,base,{},p.image,false).robots.index,false);
});
test('No invented ratings or executable markup in schema',()=>{
  const graph=productGraph({...p,stock:0},null,[]);
  assert.equal(graph['@graph'][0].aggregateRating,undefined);
  assert.match(graph['@graph'][0].offers.availability,/OutOfStock$/);
  const text=safeJson(productGraph(p,{count:1,average:4},[{author:'A',rating:4,comment:'</script>'}]));
  assert.ok(!text.includes('</script>'));
  assert.equal(JSON.parse(text)['@graph'][0].review[0].reviewBody,'</script>');
});
test('Feed escapes XML and excludes samples and inactive listings',()=>{
  const xml=merchantFeed([p,...['sample','deleted','paused'].map(k=>({...p,[k]:true})),{...p,approved:false}]);
  assert.equal(xml.split('<item>').length,2);
  assert.match(xml,/100.50 INR/);
  assert.match(xml,/Tea &lt; Mint &amp; Herbs/);
});

test('Legacy deployment URL resolves to the public sitemap domain',async()=>{
  const before=process.env.NEXT_PUBLIC_SITE_URL;
  try{
    process.env.NEXT_PUBLIC_SITE_URL='https://reyalo-market.vercel.app';
    const seo=await import('../lib/seo.js?legacy');
    assert.equal(seo.absolute('/sitemap.xml'),'https://www.reyalomarket.in/sitemap.xml');
  }finally{
    if(before===undefined)delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL=before;
  }
});
