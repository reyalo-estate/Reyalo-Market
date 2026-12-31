import { whatsappUrl } from '../../lib/contact.js';
﻿export const money = value => '₹' + value.toLocaleString('en-IN');
export const pieces = items => items.reduce((n,item)=>n+item.qty,0);
export const total = items => items.reduce((n,item)=>n+Math.round(item.price*100)*item.qty,0)/100;

export function enquiryLink(items, question,tr=x=>x) {
  const lines = items.map((item,index) =>
    (index+1)+'. '+item.name+(item.sample?tr(' (sample)'):'')+((item.id||item._id)?' · ID '+(item.id||item._id):'')+
    ' — '+item.qty+' × '+money(item.price)+' = '+money(item.qty*item.price)
  );
  const text = [
    tr('Hello Reyalo Market, please confirm availability and delivery for my cart.'),
    '', ...lines, '',
    tr('Products: ')+items.length+tr(' | Quantity: ')+pieces(items),
    tr('Estimated total: ')+money(total(items)), question.trim()
  ].join('\n').trim();
  return whatsappUrl+'?text='+encodeURIComponent(text);
}

export function payable(items){
  return items.filter(i=>!i.sample&&/^[a-f\d]{24}$/i.test(i.id)&&i.stock>=i.qty&&i.qty>0);
}
