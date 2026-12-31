import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {results,topics} from '../app/faqs/topics.js';
import {suggestions} from '../lib/suggestions.js';
import {enquiryLink} from '../app/checkout/cart.js';

const words=JSON.parse(readFileSync(new URL('../lib/hindi.json',import.meta.url),'utf8'));
const tr=x=>typeof x==='string'&&words[x.trim()]||x;

test('Hindi FAQ labels and answers can be found in either language',()=>{
  for(const {name,items} of topics){
    assert.ok(words[name],name);
    for(const [q,a] of items){
      assert.ok(words[q],q);
      assert.ok(words[a],q);
      assert.ok(results(name,tr(q),tr).some(row=>row.item[0]===q));
    }
  }
});
test('Hindi search keeps canonical category and product links',()=>{
  const items=[{name:'Tea',category:'Ayurveda',_id:'sample-1',description:'Leaf tea'}];
  assert.deepEqual(suggestions(items,'आयुर्वेद',tr),suggestions(items,'Ayurveda'));
  assert.equal(suggestions(items,'आयुर्वेद',tr).length,2);
});
test('Localized enquiry preserves identifiers, quantity and customer note',()=>{
  const link=enquiryLink([{name:'Home',qty:2,id:'A25',price:75}],'Call tomorrow',tr);
  const text=new URL(link).searchParams.get('text');
  for(const part of ['नमस्ते','Home','A25','2 ×','150','Call tomorrow'])assert.ok(text.includes(part),part);
});
