import sharp from 'sharp';
import {randomUUID} from 'node:crypto';

const MB=1024*1024;
export async function readProduct(req){
  if(!req.headers?.get('content-type')?.startsWith('multipart/form-data'))return {body:await req.json().catch(()=>null)};
  if(Number(req.headers.get('content-length'))>45*MB)return {error:'Upload a smaller photo or video.'};
  const form=await req.formData().catch(()=>null);
  if(!form)return {error:'Could not read upload.'};
  const files=[...form].filter(([,f])=>typeof f!=='string'&&f.size);
  if(files.some(([name])=>!['photo','photo2','photo3','photo4','clip'].includes(name))||
     new Set(files.map(([name])=>name)).size!==files.length)return {error:'Choose up to four photos and one video.'};
  const body=Object.fromEntries(form);
  if(body.version!==undefined)body.version=Number(body.version);
  return {body,photo:form.get('photo'),clip:form.get('clip')};
}

export async function applyMedia(data,{body,photo,clip},current,loadPhoto){
  for(const suffix of ['', '2','3','4']){
    const file=suffix?body['photo'+suffix]:photo;
    const key='image'+suffix,bytes='photoBytes'+suffix;
    if(file?.size){
      if(file.size>8*MB)return 'Each photo must be under 8 MB.';
      try{
        const input=sharp(Buffer.from(await file.arrayBuffer()),{limitInputPixels:50000000});
        const info=await input.metadata();
        if(!['jpeg','png','webp'].includes(info.format))return 'Choose JPG, PNG or WebP photos.';
        const encode=(size,quality)=>input.clone().rotate().resize(size,size,{fit:'inside',withoutEnlargement:true}).webp({quality}).toBuffer();
        data[bytes]=await encode(1600,83);
        // Keep four photos and the video within MongoDB's document size limit.
        if(data[bytes].length>850*1024)data[bytes]=await encode(1100,72);
        if(data[bytes].length>850*1024)return 'Choose a smaller photo.';
        data[key]='/api/media/'+randomUUID()+'.webp';
      }catch{return 'Could not process photo. Choose a valid JPG, PNG or WebP.';}
    }else if(current?.[key]?.startsWith('/api/media/')){
      if(!data[key]&&body['removePhoto'+suffix]!=='on')data[key]=current[key];
      else {data[bytes]=null;data[key]||='';}
    }
  }
  if(!data.image){
    const next=['2','3','4'].find(n=>data['image'+n]);
    if(next){
      const bytes='photoBytes'+next;
      data.photoBytes=data[bytes]||await loadPhoto(bytes);
      if(!data.photoBytes)return 'Photo unavailable. Refresh and try again.';
      data.image=data['image'+next];
      data['image'+next]='';
      data[bytes]=null;
    }
  }
  if(clip?.size){
    if(clip.size>12*MB)return 'Video must be under 12 MB.';
    const bytes=Buffer.from(await clip.arrayBuffer());
    if(bytes.toString('ascii',4,8)!=='ftyp'||!bytes.includes('moov')||!bytes.includes('mdat')||!bytes.includes('vide'))
      return 'Choose a valid MP4 video.';
    data.videoBytes=bytes;
    data.video='/api/media/'+randomUUID()+'.mp4';
  }else if(body.removeVideo==='on'){
    data.video='';
    data.videoBytes=null;
  }
}
