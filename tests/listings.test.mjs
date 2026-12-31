import {photoSet} from './vendorFixture.mjs';
import {randomUUID} from 'node:crypto';
process.env.JWT_SECRET=randomUUID();
 import {mock,test} from 'node:test';
import assert from 'node:assert/strict';

let current;
const vendor={__v:0,_id:'1'.repeat(24),role:'vendor',approved:false};
const applicant={_id:'8'.repeat(24),role:'vendor',approved:false,__v:0};
const admin={_id:'2'.repeat(24),role:'admin'};
const other={_id:'3'.repeat(24),role:'vendor',approved:true};
const productId='4'.repeat(24);

mock.module('../lib/reservations.js',{namedExports:{releaseExpired:async()=>0}});
mock.module('../lib/server.js',{namedExports:{
  db:async()=>{}, me:async()=>current,
  fail:(error,status=400)=>Response.json({error},{status})
}});
mock.module('next/headers.js',{namedExports:{cookies:()=>({})}});
function matches(row,query){
  return Object.entries(query).every(([key,v])=>v?.$ne!==undefined?row[key]!==v.$ne:row[key]===v);
}
function collection(rows=[]){
  return {
    distinct:key=>[...new Set(rows.map(row=>row[key]))],
    find(query={}){
      return {sort(){return this},lean:async()=>rows.filter(r=>matches(r,query))};
    },
    findOne(query){return {lean:async()=>rows.find(r=>matches(r,query))}},
    exists:async query=>rows.some(r=>matches(r,query)),
    create:async data=>rows.push({_id:productId,__v:0,...data}),
    async deleteOne(query){
      const i=rows.findIndex(row=>matches(row,query));
      if(i<0)return {deletedCount:0};
      rows.splice(i,1);
      return {deletedCount:1};
    },
    async updateOne(query,update){
      const row=rows.find(r=>matches(r,query));
      if(!row)return {matchedCount:0};
      Object.assign(row,update.$set);
      if(update.$inc)row.__v+=update.$inc.__v;
      return {matchedCount:1};
    }
  };
}
mock.module('../lib/models.js',{namedExports:{
  Product:collection(),SampleListing:collection(),User:collection([vendor,other,admin,applicant])
}});
const api=await import('../app/api/products/route.js');
const auth=await import('../app/api/auth/route.js');
async function request(actor,handler,body,status=200){
  current=actor;
  const response=await handler({json:async()=>body});
  assert.equal(response.status,status,await response.text());
}
async function list(actor){
  current=actor;
  return (await api.GET({url:'https://example.invalid/api/products'+(actor?'?manage':'')})).json();
}
const publicProduct=async()=> (await list()).find(p=>p._id===productId);
test('Vendor approval, product review, ownership, stock, pause and reapproval',async()=>{
  const data={name:'Tea',description:'Black tea',category:'Grocery',price:100,stock:5};
  await request(vendor,api.POST,data,403);
  await request(other,api.POST,{...data,category:'All'},400);
  await request(other,auth.PATCH,{id:vendor._id,action:'approve',version:0},403);
  await request(admin,auth.PATCH,{id:vendor._id,action:'approve',version:0,documentsReviewed:true},400);
  Object.assign(vendor,{proofId:'example',documentConsentAt:new Date()});
  await request(admin,auth.PATCH,{id:vendor._id,action:'approve',version:0},400);
  await request(admin,auth.PATCH,{id:vendor._id,action:'approve',version:0,documentsReviewed:true});
  await request(vendor,api.POST,{...data,category:'  Tea   Blends ',approved:true,vendor:other._id});
  assert.equal((await list(vendor))[0].approved,false);
  assert.equal((await list(other)).length,0);
  assert(!await publicProduct());
  const id=productId;
  await request(other,api.PUT,{id,version:0,...data},404);
  await request(other,api.DELETE,{id,version:0},404);
  await request(vendor,api.PATCH,{id,version:0,action:'approve'},403);
  await request(admin,api.PATCH,{id,version:0,action:'approve'});
  assert.equal((await publicProduct()).name,'Tea');
  assert.equal((await publicProduct()).category,'Tea Blends');
  const menu=await api.GET({url:'https://example.invalid/api/products?categories'});
  assert.ok((await menu.json()).includes('Tea Blends'));
  await request(vendor,api.PUT,{id,version:1,action:'stock',stock:8});
  assert.equal((await publicProduct()).stock,8);
  await request(admin,api.PATCH,{id,version:2,action:'pause'});
  assert(!await publicProduct());
  await request(vendor,api.PUT,{id,version:3,...data,name:'New tea'});
  await request(admin,api.PATCH,{id,version:3,action:'approve'},409);
  await request(admin,api.PATCH,{id,version:4,action:'approve'});
  assert(!await publicProduct());
  await request(admin,api.PATCH,{id,version:5,action:'resume'});
  assert.equal((await publicProduct()).name,'New tea');
  await request(admin,api.PUT,{id,version:6,...data,price:120});
  assert.equal((await publicProduct()).price,120);
  await request(vendor,api.DELETE,{id,version:7});
  assert(!await publicProduct());
  assert.equal((await list(vendor)).length,0);
});
test('Admin can edit, pause, resume and remove a sample',async()=>{
  const id='sample-1';
  await request(vendor,api.DELETE,{id,version:0},403);
  await request(admin,api.PATCH,{id,version:0,action:'pause'});
  assert(!(await list()).some(p=>p._id===id));
  await request(admin,api.PATCH,{id,version:1,action:'resume'});
  await request(admin,api.PUT,{id,version:2,name:'Soap',category:'Ayurveda',price:50,description:'Soap bar'});
  assert.equal((await list()).find(p=>p._id===id).price,50);
  await request(admin,api.DELETE,{id,version:3});
  assert(!(await list(admin)).some(p=>p._id===id));
});

test('Vendor review permissions, decline reason, stale decisions and deletion',async()=>{
  const decision={id:applicant._id,action:'decline',version:0};
  await request(other,auth.PATCH,decision,403);
  await request(admin,auth.PATCH,decision,400);
  await request(admin,auth.PATCH,{...decision,reason:'Check address'});
  assert.equal(applicant.declineReason,'Check address');
  assert.equal(applicant.approved,false);
  await request(admin,auth.PATCH,{...decision,action:'approve'},409);
  await request(applicant,auth.PUT,{...await photoSet(),name:'Test owner',storeName:'Test shop',phone:'9999999999',address:'Test road',city:'City',state:'State',pinCode:'123456'});
  assert.equal(applicant.declineReason,null);
  assert.equal(applicant.approved,false);
  await request(admin,auth.PATCH,{...decision,version:2,reason:'Check mobile'});
  const remove={id:applicant._id,action:'delete',version:3};
  await request(other,auth.PATCH,remove,403);
  await request(admin,auth.PATCH,{...remove,id:other._id},404);
  await request(admin,auth.PATCH,remove);
  await request(admin,auth.PATCH,remove,404);
});
