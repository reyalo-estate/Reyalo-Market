import {mock,test} from 'node:test';
import assert from 'node:assert/strict';

let current;
const vendor={_id:'1'.repeat(24),role:'vendor',approved:false};
const admin={_id:'2'.repeat(24),role:'admin'};
const other={_id:'3'.repeat(24),role:'vendor',approved:true};
const productId='4'.repeat(24);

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
    find(query={}){
      return {sort(){return this},lean:async()=>rows.filter(r=>matches(r,query))};
    },
    findOne(query){return {lean:async()=>rows.find(r=>matches(r,query))}},
    exists:async query=>rows.some(r=>matches(r,query)),
    create:async data=>rows.push({_id:productId,__v:0,...data}),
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
  Product:collection(),SampleListing:collection(),User:collection([vendor,other,admin])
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
  await request(other,auth.PATCH,{id:vendor._id},403);
  await request(admin,auth.PATCH,{id:vendor._id});
  await request(vendor,api.POST,{...data,approved:true,vendor:other._id});
  assert.equal((await list(vendor))[0].approved,false);
  assert.equal((await list(other)).length,0);
  assert(!await publicProduct());
  const id=productId;
  await request(other,api.PUT,{id,version:0,...data},404);
  await request(other,api.DELETE,{id,version:0},404);
  await request(vendor,api.PATCH,{id,version:0,action:'approve'},403);
  await request(admin,api.PATCH,{id,version:0,action:'approve'});
  assert.equal((await publicProduct()).name,'Tea');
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
