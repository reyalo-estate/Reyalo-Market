import {db} from '../../../../lib/server';
import {User} from '../../../../lib/models';
export async function POST(req){
  const refCode=await req.text();
  if(/^RY[A-F0-9]{12}$/.test(refCode)){
    await db();
    await User.collection.updateOne({refCode,adult:true,frozen:{$ne:true}},{$inc:{visits:1}});
  }
  return new Response(null,{status:204});
}