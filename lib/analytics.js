export const gaId=/^G-[A-Z0-9]+$/.test(process.env.NEXT_PUBLIC_GA_ID||'')?process.env.NEXT_PUBLIC_GA_ID:'';
export function allowed(){
  try{return !!gaId&&localStorage.getItem('reyalo.analytics')==='yes'}catch{return false}
}
export function track(event,items,transaction_id){
  if(!allowed())return;
  try{
    window.dataLayer ||= [];
    function push(){window.dataLayer.push(arguments)}
    push('event',event,{currency:'INR',transaction_id,
      value:items.reduce((n,p)=>n+Math.round(p.price*100)*(p.qty||1),0)/100,
      items:items.map(p=>({item_id:p.product||p._id,item_name:p.name,price:p.price,quantity:p.qty||1}))});
  }catch{}
}
export function rememberCheckout(order){
  if(!allowed())return;
  try{localStorage.setItem('reyalo.pending.'+order._id,'1')}catch{}
}
export function verifiedPurchase(order){
  if(!allowed())return;
  try{
    const key='reyalo.pending.'+order._id;
    if(!localStorage.getItem(key))return;
    if(order.status==='Verified')track('purchase',order.items,order._id);
    if(['Verified','Rejected'].includes(order.status))localStorage.removeItem(key);
  }catch{}
}
