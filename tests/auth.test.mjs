import {photoSet} from './vendorFixture.mjs';
import {openProof} from '../lib/vendorProof.js';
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
  updateOne:async(q,update)=>Object.assign(users.find(u=>u._id===q._id),update.$set),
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
  return result;
}
test('Mobile signup without email and duplicate phone protection',async()=>{
  const form={register:true,confirmAge:true,name:'Customer'};
  await send(form,400);
  await send({...form,phone:'123'},400);
  for(const confirmAge of [undefined,false,'false',1])
    await send({...form,phone:'9000000001',confirmAge,adult:true},400);
  await send({...form,phone:'+91 9000000001',confirmAge:'on'});
  assert.ok(users[0].ageConfirmedAt instanceof Date);
  assert.equal(users[0].adult,false);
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
  const form={register:true,confirmAge:true,role:'vendor',name:'Seller',storeName:'Shop',address:'Test road',city:'Town',state:'State',pinCode:'123456'};
  const email='store@example.invalid',phone='9000000003';
  await send({...form,email},400);
  await send({...form,phone},400);
  await send({...form,email,phone,confirmAge:false},400);
  await send({...form,email,phone},400);
  Object.assign(form,await photoSet());
  await send({...form,email,phone,pan:form.back},400);
  await send({...form,email,phone,documentConsent:false},400);
  await send({...form,email,phone,front:new Blob(['invalid'])},400);
  await send({...form,email,phone,approved:true});
  const record=lookup({email});
  assert.equal(openProof(record,'pan').subarray(8,12).toString(),'WEBP');
  assert.throws(()=>openProof({...record,proofId:'wrong'},'pan'));
  assert.equal(lookup({email}).approved,false);
  await send({identifier:email.toUpperCase()});
  await send({identifier:'+91'+phone});
  await send({email});
  await send({...form,phone:'9000000004',email},409);
});

test('Only public signup roles are accepted and login requires valid credentials',async()=>{
  await send({register:true,confirmAge:true,role:'admin',name:'Guest',phone:'9000000011'},400);
  await send({identifier:'',password:''},400);
  await send({identifier:'9000000099'},401);
  await send({identifier:'not-a-mobile'},400);
});

test('Existing accounts must confirm once, including admins and referral members',async()=>{
  for(const role of ['customer','vendor','admin']){
    const email=role+'@legacy.invalid',id=randomUUID();
    const user={role,email,id,_id:id,password:users[0].password,adult:true};
    users.push(user);
    assert.equal((await send({email},403)).ageRequired,true);
    await send({email,confirmAge:true,password:'wrong'},401);
    assert.equal(user.ageConfirmedAt,undefined);
    await send({email,confirmAge:'on'});
    assert.ok(user.ageConfirmedAt instanceof Date);
    await send({email});
  }
});
