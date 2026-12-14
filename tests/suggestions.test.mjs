import {test} from 'node:test';
import assert from 'node:assert/strict';
import {suggestions} from '../lib/suggestions.js';
import {samples} from '../lib/samples.js';

test('Live suggestions match products, categories and descriptions',()=>{
  assert.deepEqual(suggestions(samples,'  '),[]);
  assert.equal(suggestions(samples,' NeE ')[0].href,'/product/sample-1');
  assert.equal(suggestions(samples,'kitchen')[0].href,'/?category=Home%20%26%20Kitchen');
  assert.equal(suggestions(samples,'herbal soap')[0].label,'Neem Bath Bars');
  assert.deepEqual(suggestions(samples,'xyzxyz'),[]);
  assert.ok(suggestions(samples,'a').length<=7);
});
