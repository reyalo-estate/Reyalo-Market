import test from 'node:test';
import assert from 'node:assert/strict';
import {upiApps,upiPayment} from '../lib/upi.js';

test('QR and UPI apps use the same payee, exact amount and order reference',()=>{
  const order={_id:'1234567890abcdef12345678',store:'Tea & Herbs #1',upiId:'test@bank',total:1299.5};
  const uri=upiPayment(order);
  assert.deepEqual(Object.fromEntries(new URL(uri).searchParams),{
    pa:'9129951356-2@ibl',pn:'Reyalo Market',am:'1299.50',cu:'INR',tr:order._id,tn:'Reyalo '+order._id
  });
  for(const platform of ['Android','iPhone']){
    const apps=upiApps(uri,platform);
    assert.equal(apps.length,5);
    assert.equal(apps.at(-1).href,uri);
    for(const {href} of apps)assert.equal(new URL(href).search,new URL(uri).search);
  }
  assert.ok(upiApps(uri,'Windows').every(app=>!app.href));
});
