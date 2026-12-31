import test from 'node:test';
import assert from 'node:assert/strict';
import {calculate,validate,split,rules,report,month,adjustPayout} from '../lib/plan.js';
const plan=structuredClone(rules);
const row={customer:'buyer',sponsor:'owner',items:[{qty:3,bv:100,price:99.99,back:1}],plan};
test('Pending first purchase, repeat and partial return use retained BV',()=>{
 const first=calculate(row,true),repeat=calculate(row,false);
 assert.deepEqual([first.bv,first.refund,first.income,repeat.income,first.club,first.gift],[200,9999,1000,600,200,200]);
 assert.deepEqual(split(1001,plan),{cash:501,credit:500});
 assert.equal(calculate({...row,sponsor:null},true).income,0);
});
test('Full returns earn nothing and do not qualify as active customers',()=>{
 const bonus=calculate({...row,items:[{qty:3,bv:100,price:10,back:3}]},true);
 assert.equal(bonus.income+bonus.club+bonus.gift+bonus.points,0);
 assert.equal(report([{...row,bonus}],plan).members.length,0);
});
test('A repeat buyer counts once and the highest qualifying club wins',()=>{
 const r={...plan,clubs:[{name:'A',active:1,bv:100,share:50},{name:'B',active:1,bv:400,share:50}]};
 validate(r);
 const sale={...row,bonus:calculate(row,true)};
 const summary=report([sale,sale],r);
 assert.equal(summary.members[0].active,1);assert.equal(summary.members[0].club,'B');
 assert.equal(summary.members[0].award,200);assert.equal(summary.held,200);
 assert.equal(report([sale,sale],{...r,redistribute:true}).members[0].award,400);
});
test('Settings reject inconsistent percentages and invalid floors',()=>{
 for(const bad of [{cash:101},{minSpend:-10},{pointBV:0},{days:1.5},{clubs:[]},{commission:-1},{referral:99}])assert.throws(()=>validate({...plan,...bad}));
 assert.equal(month('2026-12-31T18:30:00Z'),'2027-01');
});
test('Payout adjustment preserves separate vendor balances and flags overpayment',()=>{
 const result=adjustPayout({adminCollected:true,commissionRate:5,payouts:[{vendor:1,payoutAmount:95,settledAt:new Date()},{vendor:2,payoutAmount:190}],items:[{vendor:1,price:100,qty:1,back:1},{vendor:2,price:100,qty:2,back:1}]});
 assert.equal(result.payoutAmount,95);assert.equal(result.recovery,95);assert.equal(result.commission,5);
});
