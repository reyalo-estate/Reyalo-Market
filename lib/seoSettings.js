import mongoose from 'mongoose';
import {db} from './server.js';
export async function settings(key){
  await db();
  return await mongoose.connection.collection('seoSettings').findOne({_id:key})||{};
}
