import test from 'node:test';
import assert from 'node:assert/strict';
import {quoteCoupon,couponFields,dayIST} from '../lib/coupons.js';
import {calculate,adjustPayout} from '../lib/plan.js';
import {upiPayment} from '../lib/upi.js';

const offer={_id:'coupon',product:'tea',code:'tea20',value:20,kind:'percent',minQty:1,cap:0,active:true,start:'2026-01-01',end:'2026-01-31',perUser:2,limit:10};
const tea={_id:'tea',price:500,bv:250,qty:2};
const quote=(changes={},item=tea)=>quoteCoupon(item,{...offer,...changes},'2026-01-31');
test('Coupon eligibility uses product, quantity and inclusive IST dates',()=>{
 assert.equal(couponFields(offer).code,'TEA20');
 assert.equal(dayIST(Date.parse('2026-01-31T18:30:00Z')),'2026-02-01');
 for(const change of [{product:'cup'},{active:false},{deleted:true},{minQty:3},{start:'2026-02-01'},{end:'2026-01-30'}])assert.equal(quote(change),null);
 for(const change of [{kind:'other'},{code:'%'},{value:100},{perUser:11},{limit:0},{start:'2026-02-30'},{minQty:-1}])assert.equal(couponFields({...offer,...change}),null);
});
test('Vendor-funded pricing flows into UPI, refunds, BV and settlements',()=>{
 const result=quote();
 assert.equal(result.price,400);
 assert.equal(result.bv,200);
 assert.equal(result.couponDiscount,200);
 const order={_id:'test',adminCollected:true,commissionRate:5,items:[{...tea,...result,back:1}],total:result.price*tea.qty};
 assert.equal(new URL(upiPayment(order)).searchParams.get('am'),'800.00');
 assert.equal(calculate(order,true).refund,40000);
 assert.equal(calculate(order,true).bv,200);
 assert.equal(adjustPayout(order).payoutAmount,380);
});
test('Fixed discount per item, order cap and positive unit price',()=>{
 assert.equal(quote({kind:'fixed',value:30}).price,470);
 assert.equal(quote({cap:50}).price,475);
 assert.equal(quote({kind:'fixed',value:500}),null);
 assert.equal(quote({cap:10},{...tea,qty:3}).couponDiscount,9.99);
});
