import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {manualCash,amountInPaise} from '../lib/manualCash.js';
import {rules} from '../lib/plan.js';

const user={_id:'buyer',name:'Rahul',role:'customer'};
const admin={_id:'manager',role:'admin'};
const credit={action:'cashAdjust',amount:'500',direction:'add',id:user._id,note:'Manual credit'};
const withdraw={action:'withdraw',amount:'300',payee:'Rahul',upi:'rahul@bank'};
const paid={action:'cashPaid',utr:'123456789012',transferred:true};
function fixture(){
 const ledger=[{cash:900000}],db={users:[user]};
 const call=(actor,b)=>manualCash({
   b:{key:randomUUID(),...b},actor,plan:rules,now:new Date(),oid:x=>x,clean:v=>v.trim(),
   entries:async()=>ledger,notify:()=>{},
   post:async(user,reason,row)=>ledger.push(row),
   find:async(t,q)=>(db[t]||[]).find(r=>Object.entries(q).every(([k,v])=>
     v?.$in?v.$in.includes(r[k]):v?.$ne?r[k]!==v.$ne:r[k]===v)),
   add:async(t,r)=>{const id=r._id||randomUUID();(db[t]||=[]).push({...r,_id:id});return {insertedId:id}},
   set:async(t,id,patch)=>Object.assign(db[t].find(r=>r._id===id),patch)
 });
 return {call,balance:()=>ledger.reduce((n,e)=>n+(e.manualCash||0),0)};
}
test('Manual cash rejects invalid amounts, preview credit and duplicate adjustments',async()=>{
 for(const value of ['0','-1','1.555','Infinity','1e5',12])assert.throws(()=>amountInPaise(value));
 const {call,balance}=fixture(),b={...credit,key:randomUUID()};
 await assert.rejects(call(user,withdraw));
 await assert.rejects(call(user,b));
 await call(admin,b);
 await assert.rejects(call(admin,b));
 await assert.rejects(call(user,{...withdraw,amount:'99'}));
 await assert.rejects(call(admin,{...credit,direction:'deduct',amount:'501'}));
 await call(admin,{...credit,direction:'deduct',amount:'50.25'});
 assert.equal(balance(),44975);
});
test('Reject releases exactly once, approval and payment never debit twice',async()=>{
 const {call,balance}=fixture();
 await call(admin,credit);
 const {request:id}=await call(user,withdraw);
 assert.equal(balance(),20000);
 await assert.rejects(call(admin,{...paid,id}));
 await assert.rejects(call(user,{action:'cashApprove',id}));
 await call(admin,{action:'cashApprove',id});
 const reject={action:'cashReject',expectedState:'Approved',note:'Incorrect UPI',id};
 await call(admin,reject);
 await assert.rejects(call(admin,reject));
 assert.equal(balance(),50000);
 const second=(await call(user,withdraw)).request;
 await call(admin,{action:'cashApprove',id:second});
 await assert.rejects(call(admin,{...paid,id:second,transferred:false}));
 await call(admin,{...paid,id:second});
 await assert.rejects(call(admin,{...reject,id:second}));
 assert.equal(balance(),20000);
 const third=(await call(user,{...withdraw,amount:'100'})).request;
 await call(admin,{action:'cashApprove',id:third});
 await assert.rejects(call(admin,{...paid,id:third}),/already been used/);
});
