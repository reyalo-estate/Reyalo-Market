export const rules={
  redistribute:false,enabled:true,withdrawals:true,shopping:true,referral:5,repeat:3,club:1,gift:1,commission:5,
  cash:50,rate:1,days:7,minSpend:50,minWithdraw:100,pointBV:10000,tds:0,
  clubs:['Silver','Gold','Diamond','Crown','Black Diamond'].map((name,i)=>({name,active:(i+1)*25,bv:(i+1)*12500,share:20})),
  gifts:['Mobile','Laptop','EV Scooter','Car','House'].map((name,i)=>({name,points:[100,500,1000,8000,50000][i]}))
};
export function check(ok,message='Invalid request'){if(!ok)throw Object.assign(Error(message),{public:true})}
export function validate(r){
  const num=(n,max=100,min=0)=>Number.isFinite(n)&&n>=min&&n<=max&&Math.abs(n*100-Math.round(n*100))<0.00001;
  check(r&&Object.keys(r).every(k=>Object.hasOwn(rules,k)));
  for(const k of ['redistribute','enabled','withdrawals','shopping'])check(typeof r[k]==='boolean');
  for(const k of ['referral','repeat','club','gift','cash','commission','tds'])check(num(r[k]),'Check percentage for '+k);
  check(Math.max(r.referral,r.repeat)+r.club+r.gift<=100,'Total allocation exceeds 100%');
  for(const k of ['minSpend','minWithdraw','pointBV','rate'])check(num(r[k],1e8,0.01),'Check '+k);
  check(Number.isInteger(r.days)&&num(r.days,365),'Check return days');
  for(const k of ['clubs','gifts']){
    const list=r[k];
    check(Array.isArray(list)&&list.length>0&&list.length<=30,'Use 1–30 tiers');
    check(list.every(x=>typeof x?.name==='string'&&x.name.trim()&&x.name.length<=60)&&new Set(list.map(x=>x.name.trim())).size===list.length,'Use unique names');
  }
  check(r.gifts.every(g=>Number.isInteger(g.points)&&num(g.points,1e9,1)),'Check gift points');
  check(r.clubs.every((c,i)=>Number.isInteger(c.active)&&num(c.active,1e7,1)&&num(c.bv,1e10,1)&&num(c.share)&&(!i||c.bv>=r.clubs[i-1].bv&&c.active>=r.clubs[i-1].active)),'Order club targets from low to high');
  check(r.clubs.reduce((n,c)=>n+Math.round(c.share*100),0)===10000,'Club shares must total 100%');
  return r;
}
export const month=d=>new Date(+new Date(d)+19800000).toISOString().slice(0,7);
export const round=n=>Math.round(n*100)/100;
export function calculate(o,first){
  const r=o.plan||rules;
  let bv=0,refund=0,quantity=0;
  for(const i of o.items){
    const back=i.back||0;
    bv+=(i.bv||0)*(i.qty-back);quantity+=i.qty-back;refund+=Math.round(i.price*100)*back;
  }
  bv=round(bv);
  const percent=n=>r.enabled?Math.round(bv*r.rate*n):0;
  const income=o.sponsor?percent(first?r.referral:r.repeat):0;
  return {bv,quantity,refund,income,first,club:percent(r.club),gift:percent(r.gift),
    points:o.sponsor&&r.enabled?Math.round(bv/r.pointBV*1e8):0};
}
export function split(cents,r){
  const cash=Math.round(cents*r.cash/100);
  return {cash,credit:cents-cash};
}
export function report(orders,r){
  const by=new Map();let fund=0,gift=0;
  for(const o of orders){
    const b=o.bonus;
    fund+=b.club;gift+=b.gift;
    if(!o.sponsor||!o.plan.enabled||!b.quantity)continue;
    const id=String(o.sponsor);
    if(!by.has(id))by.set(id,{id,bv:0,customers:new Set()});
    const row=by.get(id);row.bv=round(row.bv+b.bv);row.customers.add(String(o.customer));
  }
  const members=Array.from(by.values(),({id,bv,customers})=>{
    const active=customers.size;
    const tier=r.clubs.findLastIndex(c=>active>=c.active&&bv>=c.bv);
    return {id,bv,active,tier,club:r.clubs[tier]?.name||'—',award:0};
  });
  const activeShares=r.clubs.reduce((n,c,i)=>n+(members.some(m=>m.tier===i)?Math.round(c.share*100):0),0);
  const pools=r.clubs.map((c,tier)=>{
    const group=members.filter(m=>m.tier===tier),weight=Math.round(c.share*100);
    const pool=r.redistribute?(group.length&&activeShares?Math.floor(fund*weight/activeShares):0):Math.floor(fund*weight/10000);
    const each=group.length?Math.floor(pool/group.length):0;
    for(const m of group)m.award=each;
    return {name:c.name,pool,count:group.length,each};
  });
  return {members,pools,fund,gift,held:fund-members.reduce((n,m)=>n+m.award,0)};
}

export function adjustPayout(order){
  if(!order.adminCollected)return {};
  const rate=order.commissionRate??rules.commission;
  const recalc=(share,items)=>{
    const net=items.reduce((n,i)=>n+Math.round(i.price*100)*(i.qty-(i.back||0)),0);
    const fee=Math.round(net*rate/100);
    const payoutAmount=(net-fee)/100;
    return {commission:fee/100,payoutAmount,recovery:share.settledAt?round(share.payoutAmount-payoutAmount):0};
  };
  if(!order.payouts?.length)return recalc(order,order.items);
  const payouts=order.payouts.map(p=>({...p,...recalc(p,order.items.filter(i=>String(i.vendor)===String(p.vendor)))}));
  const total=k=>round(payouts.reduce((s,p)=>s+p[k],0));
  return {payouts,commission:total('commission'),payoutAmount:total('payoutAmount'),recovery:total('recovery')};
}
