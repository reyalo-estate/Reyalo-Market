import {db,me,fail} from '../../../../lib/server.js';
import {Product,SampleListing,Review} from '../../../../lib/models.js';
import {samples} from '../../../../lib/samples.js';
import {applyMedia} from '../../../../lib/productMedia.js';

export const dynamic='force-dynamic';
const live={approved:true,paused:{$ne:true},deleted:{$ne:true}};
async function available(id){
  if(/^[a-f0-9]{24}$/.test(id))return Product.exists({...live,_id:id});
  const sample=samples.find(p=>p._id===id);
  if(!sample)return false;
  const changes=await SampleListing.findById(id).select('category paused deleted').lean();
  return !changes?.deleted&&!changes?.paused&&!await Product.exists({...live,category:changes?.category||sample.category});
}
const fields='author rating comment image updatedAt';
async function list(id,user,page){
  const [summary,rows,mine]=await Promise.all([
    Review.aggregate([{$match:{product:id}},{$group:{_id:null,count:{$sum:1},average:{$avg:'$rating'}}}]),
    Review.find({product:id}).select(fields).sort({updatedAt:-1,_id:-1}).skip(page*5).limit(5).lean(),
    user?.role==='customer'?Review.findOne({product:id,customer:user._id}).select(fields).lean():null
  ]);
  return Response.json({rows,mine,role:user?.role||'guest',count:summary[0]?.count||0,average:summary[0]?.average||0},
    {headers:{'Cache-Control':'private, no-store'}});
}

export async function GET(req,{params:{id}}){
  await db();
  if(!await available(id))return fail('Product unavailable.',404);
  const search=new URL(req.url).searchParams;
  const image=search.get('photo');
  if(image){
    if(!/^[a-f0-9-]{36}\.webp$/.test(image))return fail('Photo unavailable.',404);
    const review=await Review.findOne({product:id,image}).select('+photoBytes');
    if(!review?.photoBytes)return fail('Photo unavailable.',404);
    return new Response(review.photoBytes,{headers:{'Content-Type':'image/webp','X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'}});
  }
  const page=Number(search.get('page')||0);
  if(!Number.isSafeInteger(page)||page<0||page>100000)return fail('Invalid page.');
  return list(id,await me(),page);
}

export async function POST(req,{params:{id}}){
  const user=await me();
  if(user?.role!=='customer')return fail('Please sign in as a customer.',403);
  if(!await available(id))return fail('Product unavailable.',404);
  if(Number(req.headers.get('content-length'))>4*1024*1024+16384)return fail('Choose a photo up to 4 MB.',413);
  const form=await req.formData().catch(()=>null);
  const rating=Number(form?.get('rating'));
  const text=form?.get('comment');
  const comment=typeof text==='string'?text.trim():'';
  if(!Number.isInteger(rating)||rating<1||rating>5||!comment||comment.length>1000)
    return fail('Choose 1–5 stars and write a review of up to 1,000 characters.');
  const changes={rating,comment,author:user.name.trim().split(/\s+/)[0]};
  const photo=form.get('photo');
  if(form.getAll('photo').length>1||photo?.size>4*1024*1024)return fail('Choose one photo up to 4 MB.');
  if(photo?.size){
    const media={};
    const error=await applyMedia(media,{body:{},photo});
    if(error)return fail(error);
    changes.image=media.image.split('/').pop();
    changes.photoBytes=media.photoBytes;
  }else if(form.get('remove')==='on'){
    changes.image=null;
    changes.photoBytes=null;
  }
  await Review.init();
  await Review.updateOne({product:id,customer:user._id},{$set:changes},{upsert:true,runValidators:true});
  return list(id,user,0);
}

export async function DELETE(req,{params:{id}}){
  const user=await me();
  if(user?.role!=='customer')return fail('Please sign in as a customer.',403);
  await Review.deleteOne({product:id,customer:user._id});
  if(!await available(id))return fail('Product unavailable.',404);
  return list(id,user,0);
}
