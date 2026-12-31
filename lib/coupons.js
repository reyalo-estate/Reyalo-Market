export const dayIST=(now=Date.now())=>new Date(now+19800000).toISOString().slice(0,10);
const validDay=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d);
const integer=n=>Number.isSafeInteger(n)&&n>0&&n<=1000000;
const decimal=n=>Number.isFinite(n)&&n>=0&&n<=10000000&&Math.round(n*100)/100===n;
export function couponFields(b){
 const {kind,value,cap,minQty,start,end,limit,perUser,active}=b;
 const code=typeof b.code==='string'?b.code.trim().toUpperCase():'';
 if(!/^[A-Z0-9][A-Z0-9_-]{2,23}$/.test(code)||!['percent','fixed'].includes(kind)||
    !decimal(value)||!value||(kind==='percent'&&value>=100)||!decimal(cap)||
    ![minQty,limit,perUser].every(integer)||perUser>limit||!validDay(start)||!validDay(end)||start>end||typeof active!=='boolean')return null;
 return {code,kind,value,cap,minQty,start,end,limit,perUser,active};
}
// Equal paise per unit keeps partial returns and vendor payouts consistent.
// A cap is shared across all units of this product, never rounded above the cap.
export function quoteCoupon(item,c,day=dayIST()){
 if(!c?.active||c.deleted||c.start>day||c.end<day||String(item._id||item.id)!==String(c.product)||item.qty<c.minQty)return null;
 const cents=Math.round(item.price*100);
 let off=c.kind==='percent'?Math.round(cents*Math.round(c.value*100)/10000):Math.round(c.value*100);
 if(c.cap)off=Math.min(off,Math.floor(Math.round(c.cap*100)/item.qty));
 if(!Number.isSafeInteger(off)||off<=0||off>=cents)return null;
 return {price:(cents-off)/100,bv:Math.round((item.bv||0)*(cents-off)/cents*100)/100,
   couponCode:c.code,couponId:c._id,couponDiscount:off*item.qty/100,basePrice:item.price};
}
export const usedOrders=now=>({direct:true,$or:[
 {status:{$in:['Verified','Pending Verification','Awaiting Admin Approval']}},
 {status:'Pending Payment',expiresAt:{$gt:now}}
]});
