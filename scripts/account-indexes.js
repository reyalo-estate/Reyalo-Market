import mongoose from 'mongoose';
import {accountIndexes} from '../lib/accountIndexes.js';

// Keep uniqueness in force throughout the change. Never remove the legacy
// index if creation of either replacement failed.
try {
  await mongoose.connect(process.env.MONGODB_URI);
  const users=mongoose.connection.collection('users');
  for(const {key,options} of accountIndexes)await users.createIndex(key,options);
  const indexes=await users.indexes();
  const legacy=indexes.find(i=>i.name==='email_1'&&i.unique&&i.key.email===1&&!i.partialFilterExpression);
  if(legacy)await users.dropIndex(legacy.name);
  console.log('Account indexes ready:',(await users.indexes()).map(i=>i.name));
}catch(error){
  console.error('Could not prepare account indexes.',error.name,error.code);
  process.exitCode=1;
}finally{
  await mongoose.disconnect();
}
