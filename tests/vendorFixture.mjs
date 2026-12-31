import sharp from 'sharp';
export async function photoSet(){
 const data={identityType:'aadhaar',documentConsent:'on'};
 for(const [i,key] of ['front','back','pan'].entries()){
   const pixels=await sharp({create:{width:400,height:250,channels:3,background:['green','blue','red'][i]}}).png().toBuffer();
   data[key]=new Blob([pixels],{type:'image/png'});
 }
 return data;
}
