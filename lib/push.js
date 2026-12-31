import * as webpush from 'web-push';
import mongoose from 'mongoose';

export async function pushAlerts(messages){
  const {VAPID_PRIVATE_KEY:privateKey,NEXT_PUBLIC_VAPID_KEY:publicKey,VAPID_CONTACT:subject}=process.env;
  if(!privateKey||!publicKey||!subject)return;
  const records=mongoose.connection.db.collection('marketPush');
  const endpoints=await records.find({user:{$in:messages.map(x=>x.user)}}).toArray();
  for(let i=0;i<endpoints.length;i+=10){
    await Promise.allSettled(endpoints.slice(i,i+10).map(async row=>{
      try{
        await webpush.sendNotification({endpoint:row._id,keys:row.keys},'New account update. Open Reyalo Market to view.',{timeout:2500,vapidDetails:{subject,privateKey,publicKey}});
      }catch(e){if([404,410].includes(e.statusCode))await records.deleteOne({_id:row._id})}
    }));
  }
}
