import {mock,test} from 'node:test';
import assert from 'node:assert/strict';
import {parseVendor} from '../lib/vendorProfile.js';
import {upiPayment} from '../lib/upi.js';
import {payable,total} from '../app/checkout/cart.js';
let actor,order;
const other={_id:'a'.repeat(24),vendor:'b'.repeat(24),name:'Soap',stock:5,price:50.25};
const lookup=q=>q._id===other._id?other:product;
const buyer={role:'customer',_id:'1'.repeat(24),name:'Test'};
const vendor={role:'vendor',_id:'2'.repeat(24),approved:true};
const product={_id:'3'.repeat(24),name:'Tea',price:999,stock:3,vendor:vendor._id};
mock.module('../lib/server.js',{namedExports:{me:async()=>actor,fail:(error,status=400)=>Response.json({error},{status})}});
mock.module('mongoose',{defaultExport:{Types:{ObjectId:class{}},connection:{db:{collection:()=>({insertMany:async()=>{}})},collection:()=>({findOne:async()=>null}),transaction:fn=>fn({})}}});
function match(q){
  return order&&Object.entries(q).every(([k,v])=>{
    if(k==='$or')return v.some(match);
    if(k==='items.vendor')return order.items.some(i=>i.vendor===v);
    const x=k.split('.').reduce((a,key)=>a?.[key],order);
    if(v?.$in)return v.$in.includes(x);
    if(v?.$type)return typeof x===v.$type&&x!==v.$ne;
    return v?.$gt?x>v.$gt:v?.$lte?x<=v.$lte:x==v;
  });
}
mock.module('../lib/models.js',{namedExports:{
  User:{findOne:()=>({session:()=>vendor})},
  Product:{findOne:q=>({session:()=>lookup(q).stock>=q.stock.$gte?lookup(q):null}),updateOne:(q,u)=>{lookup(q).stock+=u.$inc.stock}},
  Order:{
    init:async()=>{},
    find:q=>({select:()=>({sort(){return this},lean:()=>match(q)?[{...order}]:[]})}),
    findOne:q=>q._id?(match(q)?order:null):{select:()=>({session:()=>match(q)?order:null})},
    create:([data])=>[order={...data,_id:'4'.repeat(24)}],
    findOneAndUpdate(q,u,options){
      const result=match(q)?order:null;
      if(result)for(const [path,value] of Object.entries(u.$set)){
        const keys=path.split('.'),last=keys.pop();
        keys.reduce((obj,k)=>obj[k],order)[last]=value;
      }
      return options.new?{select:()=>result}:result;
    }
  }
}});
const {GET,POST,PATCH}=await import('../app/api/payments/route.js');
async function run(user,body,status=200){
  actor=user;
  const r=await (body.action?PATCH:POST)({json:async()=>({id:order?._id,...body})});
  assert.equal(r.status,status,await r.text());
}
const cart={product:product._id,price:999,qty:2,phone:'9999999999',address:'Test address'};
const receipt={action:'submit',payer:'Buyer',paid:'1998',utr:'123456789012'};
test('Vendor details ignore UPI addresses',()=>{
  const data={storeName:'Test',city:'City',state:'State',phone:cart.phone,address:cart.address,pinCode:'123456'};
  assert.ok(parseVendor(data).fields);
  assert.equal(parseVendor({...data,upiId:'test@bank'}).fields.upiId,undefined);
});
test('Reserved order, ownership, bank verification and admin commission',async()=>{
  await run(vendor,cart,403);
  await run(buyer,{...cart,price:1},400);
  await run(buyer,cart);
  assert.equal(product.stock,1);
  assert.equal(order.adminCollected,true);
  assert.equal(order.upiId,'9129951356-2@ibl');
  assert.equal(order.payoutAmount,1898.1);
  assert.equal(order.commission,99.9);
  await run(buyer,{...receipt,utr:'123'},400);
  await run(buyer,receipt);
  assert.equal(order.status,'Pending Verification');
  assert.ok(!order.subs);
  await run({...vendor,_id:'5'.repeat(24)},{action:'verify'},404);
  await run(buyer,{action:'verify'},403);
  const admin={role:'admin',_id:'6'.repeat(24)};
  await run(vendor,{action:'verify'},403);
  await run(vendor,{action:'reject',reason:'No'},403);
  await run(vendor,{action:'approve'},403);
  await run(admin,{action:'approve'});
  assert.equal(order.status,'Verified');
  assert.equal(order.verifiedBy,admin._id);
  await run(admin,{action:'approve'},403);
  assert.equal(order.subs[0].vendor,vendor._id);
  const payout={action:'payout',reference:'Transfer 1'};
  await run(vendor,payout,403);
  await run(admin,{action:'settle',reference:'wrong'},403);
  await run(admin,{action:'payout'},400);
  await run(admin,payout);
  assert.equal(order.settlement,payout.reference);
  await run(admin,payout,403);
});
test('Earlier vendor payments retain original verification',async()=>{
  product.stock=3;
  await run(buyer,cart);
  delete order.adminCollected;
  order.upiId='old@bank';
  await run(buyer,receipt);
  await run({role:'admin'},{action:'approve'},403);
  await run(vendor,{action:'verify'});
  await run({role:'admin'},{action:'approve'});
  const settle={action:'settle',reference:'Receipt 1'};
  await run(vendor,settle,403);
  await run({role:'admin'},settle);
  assert.equal(order.settlement,settle.reference);
  await run({role:'admin'},settle,403);
});
test('Mismatch, rejection and expiry restore stock once',async()=>{
  product.stock=3;
  await run(buyer,cart);
  await run(buyer,{...receipt,paid:'19'});
  await run({role:'admin'},{action:'approve'},400);
  await run({role:'admin'},{action:'reject',reason:'Amount mismatch'});
  assert.equal(product.stock,3);
  await run(buyer,cart);
  order.expiresAt=new Date(0);
  await run(buyer,receipt,400);
  assert.equal(order.status,'Expired');
  assert.equal(product.stock,3);
});

async function dashboard(user){
  actor=user;
  return (await GET()).json();
}
test('Cancelled and expired checkouts are absent from all dashboards',async()=>{
  product.stock=3;
  await run(buyer,cart);
  assert.equal((await dashboard(buyer)).length,1);
  assert.deepEqual(await dashboard(vendor),[]);
  assert.deepEqual(await dashboard({role:'admin'}),[]);
  await run(buyer,{action:'cancel'});
  for(const user of [buyer,vendor,{role:'admin'}])assert.deepEqual(await dashboard(user),[]);
  await run(buyer,cart);
  order.expiresAt=new Date(0);
  for(const user of [buyer,vendor,{role:'admin'}])assert.deepEqual(await dashboard(user),[]);
  assert.equal(product.stock,3);
  await run(buyer,cart);
  await run(buyer,receipt);
  for(const user of [buyer,vendor,{role:'admin'}])assert.equal((await dashboard(user))[0].utr,receipt.utr);
  assert.deepEqual(await dashboard({...vendor,_id:'7'.repeat(24)}),[]);
});

test('Cart QR, reservation rollback, separate shipments and private payouts',async()=>{
  order=null;
  product.stock=3;
  const admin={role:'admin',_id:'c'.repeat(24)};
  const selected=payable([product,other,{_id:'sample-1',price:400,stock:9}].map(p=>({...p,id:p._id,qty:2})));
  const items=selected.map(i=>({product:i.id,price:i.price,qty:i.qty}));
  assert.equal(total(selected),2098.5);
  await run(buyer,{...cart,items:[items[0],items[0]]},400);
  await run(buyer,{...cart,items:[items[0],{...items[1],price:1}]},400);
  assert.equal(product.stock,3);
  await run(buyer,{...cart,items});
  assert.equal(new URL(upiPayment(order)).searchParams.get('am'),'2098.50');
  assert.deepEqual([product.stock,other.stock],[1,3]);
  await run(buyer,{action:'cancel'});
  assert.deepEqual([product.stock,other.stock],[3,5]);
  await run(buyer,{...cart,items});
  await run(buyer,{...receipt,paid:'2098.50'});
  await run(admin,{action:'approve'});
  assert.equal(order.subs.length,2);
  assert.deepEqual(order.payouts.map(p=>p.payoutAmount),[1898.1,95.47]);
  const [row]=await dashboard({...vendor,_id:other.vendor});
  assert.equal(row.items.length,1);
  assert.equal(row.total,100.5);
  assert.equal(row.payouts,undefined);
  const transfer={action:'payout',vendor:other.vendor,reference:'Transfer 2'};
  await run(admin,transfer);
  await run(admin,transfer,400);
  assert.ok(!order.payouts[0].settledAt);
  assert.equal(order.payouts[1].settlement,transfer.reference);
});
