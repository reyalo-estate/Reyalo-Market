export default function manifest(){
 return {name:'Reyalo Market',short_name:'Reyalo',start_url:'/',display:'standalone',background_color:'#ffffff',theme_color:'#086338',icons:[192,512].map(size=>({src:'/app-'+size+'.png',sizes:size+'x'+size,type:'image/png'}))};
}