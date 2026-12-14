import Vendor from '../dashboard/Vendor';
import {samples} from '../../lib/samples';

export const metadata={title:'Vendor preview | Reyalo Market',robots:{index:false}};
export default function Preview(){
  const user={name:'Neem & Co.',email:'store@example.invalid',address:'Varanasi, Uttar Pradesh',approved:true};
  const products=[samples[1],samples[4],samples[6],samples[5]].map((p,i)=>({...p,stock:[26,4,18,15][i],approved:i!==3}));
  const orders=products.slice(0,3).map((p,i)=>({
    _id:'RM340'+i,name:'Demo customer',address:'Sample delivery address',createdAt:'2026-12-0'+(8-i),
    items:[{name:p.name,product:p._id,qty:3-i,price:p.price}],
    subs:[i===0?{}:{courier:'Demo courier',awb:'DEMO'+i}]
  }));
  return <Vendor preview user={user} products={products} orders={orders}/>;
}
