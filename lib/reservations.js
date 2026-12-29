import mongoose from 'mongoose';
import {Order,Product} from './models.js';

// Only unpaid holds expire. A submitted reference must be reviewed by the payment recipient.
export async function releaseExpired(query,status='Expired',reason){
  const filter=query||{direct:true,status:'Pending Payment',expiresAt:{$lte:new Date()}};
  const orders=await Order.find(filter).select('_id').lean();
  let released=0;
  for(const {_id} of orders){
    released+=await mongoose.connection.transaction(async session=>{
      const order=await Order.findOneAndUpdate({...filter,_id},{$set:{status,reason}},{session});
      if(!order)return 0;
      for(const item of order.items){
        await Product.updateOne({_id:item.product},{$inc:{stock:item.qty,__v:1}},{session});
      }
      return 1;
    });
  }
  return released;
}
