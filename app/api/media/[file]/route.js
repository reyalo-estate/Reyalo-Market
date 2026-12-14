import {db,me} from '../../../../lib/server.js';
import {Product,SampleListing} from '../../../../lib/models.js';

export async function GET(req,{params}){
  if(!/^[a-f0-9-]{36}\.(webp|mp4)$/.test(params.file))return new Response(null,{status:404});
  await db();
  const video=params.file.endsWith('.mp4');
  const url='/api/media/'+params.file;
  const keys=['image','image2','image3','image4'];
  const query={deleted:{$ne:true},...(video?{video:url}:{$or:keys.map(key=>({[key]:url}))})};
  const product=await Product.findOne(query).select('approved paused vendor image image2 image3 image4').lean();
  const model=product?Product:SampleListing;
  const item=product||await SampleListing.findOne(query).select('paused image image2 image3 image4').lean();
  const missing=()=>new Response(null,{status:404});
  if(!item)return missing();
  if(item.paused||(product&&!item.approved)){
    const user=await me();
    if(user?.role!=='admin'&&!(product&&user?.role==='vendor'&&String(item.vendor)===user.id))return missing();
  }
  const key=video?'video':keys.find(k=>item[k]===url);
  if(!key)return missing();
  const field=video?'videoBytes':key.replace('image','photoBytes');
  const row=await model.findOne({_id:item._id,[key]:url,deleted:{$ne:true}}).select(field);
  const bytes=row?.get(field);
  if(!bytes)return missing();
  const size=bytes.length;
  const headers={'Content-Type':video?'video/mp4':'image/webp','Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff','Cache-Control':'private, no-cache'};
  const range=req.headers.get('range');
  let start=0,end=size-1;
  if(range){
    const match=/^bytes=(\d*)-(\d*)$/.exec(range);
    if(!match||(!match[1]&&!match[2]))return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
    start=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]));
    if(match[1]&&match[2])end=Math.min(end,Number(match[2]));
    if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
    headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
  }
  headers['Content-Length']=String(end-start+1);
  return new Response(bytes.subarray(start,end+1),{headers,status:range?206:200});
}
