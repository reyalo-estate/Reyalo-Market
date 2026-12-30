import sharp from 'sharp';
for(const name of ['catalog','category-banners','register-bg','login-bg']){
  const input='public/'+name+'.png';
  await sharp(input).webp({quality:90}).toFile('public/'+name+'.webp');
  if(name!=='category-banners')continue;
  const info=await sharp(input).metadata();
  const width=Math.floor(info.width/3),height=Math.floor(info.height/3);
  for(let i=0;i<9;i++){
    await sharp(input).extract({left:i%3*width,top:Math.floor(i/3)*height,width,height})
      .webp({quality:92}).toFile('public/category-'+i+'.webp');
  }
}
