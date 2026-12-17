import {test,mock} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
const users=[];
const lookup=q=>users.find(u=>q.phone?q.phone.$in.includes(u.phone):u.email===q.email);
let session;
process.env.JWT_SECRET=randomUUID();
mock.module('../lib/server.js',{namedExports:{db:async()=>{},me:async()=>null,fail:(error,status=400)=>Response.json({error},{status})}});
mock.module('next/headers.js',{namedExports:{cookies:()=>({set:(key,value)=>{session=value}})}});
mock.module('../lib/models.js',{namedExports:{Product:{},User:{
  init:async()=>{},exists:lookup,findOne:lookup,
  create:async data=>{
    if(data.email&&lookup({email:data.email}))throw Object.assign(Error(),{code:11000});
    const user={...data,id:randomUUID()};
    users.push(user);
    return user;
  }
}}});
const {POST}=await import('../app/api/auth/route.js');
const password=randomUUID();
async function send(data,expected=200){
  session=null;
  const r=await POST({json:async()=>({password,...data})});
  assert.equal(r.status,expected);
  const result=await r.json();
  assert.equal('challenge' in result,false);
  assert.equal(Boolean(session),expected===200);
}
test('Mobile signup without email and duplicate phone protection',async()=>{
  const form={register:true,name:'Customer'};
  await send(form,400);
  await send({...form,phone:'123'},400);
  await send({...form,phone:'+91 9000000001'});
  await send({...form,phone:'9000000002',email:''});
  assert.equal(users[0].role,'customer');
  assert.equal(users[0].approved,true);
  assert.ok(!users[0].email);
  assert.notEqual(users[0].password,password);
  await send({...form,phone:'9000000001'},409);
  await send({identifier:'9000000001'});
  await send({identifier:'9000000002',password:'wrong'},401);
});
test('Vendor requires both contacts and remains pending after sign-in',async()=>{
  const form={register:true,role:'vendor',name:'Seller',storeName:'Shop',upiId:'test@bank',address:'Test road',city:'Town',state:'State',pinCode:'123456'};
  const email='store@example.invalid',phone='9000000003';
  await send({...form,email},400);
  await send({...form,phone},400);
  await send({...form,email,phone,approved:true});
  assert.equal(lookup({email}).approved,false);
  await send({identifier:email.toUpperCase()});
  await send({identifier:'+91'+phone});
  await send({email});
  await send({...form,phone:'9000000004',email},409);
});

test('Only public signup roles are accepted and login requires valid credentials',async()=>{
  await send({register:true,role:'admin',name:'Guest',phone:'9000000011'},400);
  await send({identifier:'',password:''},400);
  await send({identifier:'9000000099'},401);
  await send({identifier:'not-a-mobile'},400);
});
