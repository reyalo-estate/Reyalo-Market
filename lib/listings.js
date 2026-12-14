import { Product, SampleListing } from './models.js';
import { samples } from './samples.js';

export async function listings(manage=false) {
  const [products, changes] = await Promise.all([
    Product.find(manage ? {deleted:{$ne:true}} : {approved:true,paused:{$ne:true},deleted:{$ne:true}}).sort('-_id').lean(),
    SampleListing.find().lean()
  ]);
  const live = new Set(products.filter(p=>p.approved && !p.paused).map(p=>p.category));
  const overrides = new Map(changes.map(p=>[p._id,p]));
  const examples = samples.map(p=>{
    const merged = {...p,...overrides.get(p._id)};
    return {...merged,hidden:live.has(merged.category)};
  }).filter(p=>!p.deleted && (manage || (!p.paused && !p.hidden)));
  return [...products,...examples];
}
