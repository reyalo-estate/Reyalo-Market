import {check} from './plan.js';

export function amountInPaise(amount){
  check(typeof amount==='string'&&/^\d{1,9}(?:\.\d{1,2})?$/.test(amount),'Enter a valid amount in rupees.');
  const value=Math.round(Number(amount)*100);
  check(value>0,'Enter a valid amount in rupees.');
  return value;
}

export const cashActions=['cashAdjust','withdraw','cashApprove','cashReject','cashPaid'];
// Called inside the club transaction, after acquiring the shared plan revision lock.
// Only manualCash is redeemable. Historical preview entries use cash.
export async function manualCash({b,actor,plan,now,find,add,set,post,notify,oid,clean,entries}){
  const {action}=b,admin=actor.role==='admin',uid=actor._id;
  const withdrawal=action==='withdraw';
  check(withdrawal?actor.role==='customer':admin,'Access denied.');
  check(typeof b.key==='string'&&/^[a-f0-9-]{36}$/i.test(b.key),'Refresh this page');
  const operation=String(uid)+':'+b.key;
  check(!await find('marketCashEvents',{_id:operation}),'Already submitted');
  const record=async(user,reason,delta,detail)=>{
    await add('marketCashEvents',{_id:operation,actor:uid,user,date:now,action,...detail});
    await post(user,reason,{manualCash:delta,actor:uid,...detail});
    notify(user,reason);
    return {user,delta,...detail};
  };
  if(action==='cashAdjust'||withdrawal){
    const owner=withdrawal?actor:await find('users',{_id:oid(b.id),role:'customer'});
    check(owner&&!owner.frozen,'Customer unavailable.');
    const user=owner._id;
    const available=(await entries(user)).reduce((sum,row)=>sum+(row.manualCash||0),0);
    const amount=amountInPaise(b.amount);
    if(!withdrawal){
      check(['add','deduct'].includes(b.direction));
      const delta=b.direction==='add'?amount:-amount;
      check(Number.isSafeInteger(available+delta)&&available+delta>=0,'Insufficient available cash.');
      const note=clean(b.note,160);
      return record(user,delta>0?'Balance added':'Balance deducted',delta,{note,amount});
    }
    check(plan.withdrawals,'Withdrawals are turned off.');
    check(amount>=Math.round(plan.minWithdraw*100),'Below the minimum withdrawal.');
    check(amount<=available,'Insufficient available cash.');
    check(!await find('marketRequests',{user,manual:true,state:{$in:['Pending','Approved']}}),'A withdrawal is already in progress.');
    const upi=clean(b.upi,100);
    check(/^[a-z0-9][a-z0-9._-]{1,79}@[a-z0-9]{2,32}$/i.test(upi),'Enter a valid UPI ID.');
    const payee=clean(b.payee,80);
    const result=await add('marketRequests',{user,name:owner.name,date:now,type:'withdraw',manual:true,state:'Pending',amount,upi,payee});
    return record(user,'Withdrawal on hold',-amount,{request:result.insertedId,amount,state:'Pending'});
  }
  const request=await find('marketRequests',{_id:oid(b.id),manual:true,type:'withdraw'});
  check(request&&['Pending','Approved'].includes(request.state),'Withdrawal already processed.');
  const {user,amount}=request;
  let state,reason,delta=0,update={},detail={};
  if(action==='cashReject'){
    check(request.state===b.expectedState,'Refresh and check the withdrawal status.');
    state='Rejected';reason='Withdrawal rejected · hold released';delta=amount;
    detail.note=clean(b.note,160);
    update={rejectedAt:now,rejectedBy:uid,note:detail.note};
  }else if(action==='cashApprove'){
    check(request.state==='Pending','Already reviewed');
    check(await find('users',{_id:user,role:'customer',frozen:{$ne:true}}),'Customer unavailable.');
    state='Approved';reason='Withdrawal approved · awaiting transfer';
    update={approvedAt:now,approvedBy:uid};
  }else{
    check(action==='cashPaid'&&request.state==='Approved'&&b.transferred===true,'Approve first and confirm the transfer.');
    const utr=clean(b.utr,22).toUpperCase();
    check(/^(?:[0-9]{12}|[A-Z0-9]{16,22})$/.test(utr),'Enter a 12-digit UPI reference or a 16–22 character bank UTR.');
    check(!await find('marketPayoutReferences',{_id:utr}),'This payout reference has already been used.');
    await add('marketPayoutReferences',{_id:utr,request:request._id,date:now});
    state='Paid';reason='Payment completed';detail.utr=utr;
    update={paidAt:now,paidBy:uid,utr};
  }
  await set('marketRequests',request._id,{state,...update});
  return record(user,reason,delta,{request:request._id,amount,state,...detail});
}
