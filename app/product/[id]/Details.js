'use client';
import {categoryPath,productPath} from '../../../lib/seo';
import {enquiryLink} from '../../checkout/cart';
import Reviews from './Reviews';
import CartPrompt from '../../../components/CartPrompt';
import {track} from '../../../lib/analytics';
import {useRef,useState,useEffect} from 'react';
import {useShopping} from '../../../lib/useShopping';
import s from './details.module.css';

function Photo({item}) {
  if(!item.sample||item.image) return <img src={item.image||'/trolley.png'} alt={item.name}/>;
  return <div className={s.photo} role="img" aria-label={item.name} style={{
    backgroundPosition:(item.tile%4)*100/3+'% '+Math.floor(item.tile/4)*100/3+'%'
  }}/>;
}

const money=n=>'₹'+n.toLocaleString('en-IN');
export default function Details({product:p,related,seller,reviews}) {
  const dialog=useRef(null);
  useEffect(()=>{if(!p.sample)track('view_item',[p])},[p]);
  const photos=[p.image,p.image2,p.image3,p.image4].filter(Boolean);
  const [selected,setSelected]=useState('');
  const active=photos.includes(selected)?selected:photos[0];
  const featured={...p,image:active};
  const [qty,setQty]=useState(1);
  const {added,add,wishlist,toggleWishlist,error,checking,dialog:promptProps}=useShopping();
  const saved=wishlist.includes(p._id);
  const inStock=p.sample||p.stock>0;
  const sale=p.originalPrice>p.price;
  const categoryLink=categoryPath(p.category);
  return <div className={s.wrap}>
    <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href={categoryLink}>{p.category}</a> / <span>{p.name}</span></nav>
    <section className={s.product}>
      <div style={{minWidth:0}}>
      <button className={s.image} aria-label="Enlarge product image" onClick={()=>dialog.current.showModal()}>
        <Photo item={featured}/><span>⤢ Zoom</span>
      </button>
      <dialog ref={dialog} aria-label={p.name} onClick={()=>dialog.current.close()}>
        <Photo item={featured}/><button aria-label="Close image">×</button>
      </dialog>
      {photos.length>1&&<div className={s.gallery} role="group" aria-label="Product photos">
        {photos.map((src,i)=><button type="button" key={src} aria-label={'View photo '+(i+1)} aria-pressed={active===src} onClick={()=>setSelected(src)}>
          <img src={src} alt=""/>
        </button>)}
      </div>}
      {p.video&&<video controls playsInline preload="metadata" aria-label="Product video" src={p.video} style={{width:'100%',maxHeight:360,marginTop:12,borderRadius:16,background:'#10241a'}}/>}
      <Reviews initial={reviews} key={p._id} id={p._id}/>
      </div>
      <div className={s.info}>
        <a href={categoryLink}>{p.category} →</a>
        <h1>{p.name}</h1>{p.overview && <p>{p.description}</p>}
        <div className={s.price}><strong>{money(p.price)}</strong>
          {sale&&<><del>{money(p.originalPrice)}</del><b>{Math.round(100*(1-p.price/p.originalPrice))}% OFF</b></>}
        </div>
        <p>{p.sample?'Sample item · Available for preview only':inStock?p.stock+' in stock':'Out of stock'}</p>
        <h2>About this product</h2>
        <p>{p.overview||p.description||p.name}</p>
        <div className={s.seller}>
          <span>By <strong>{seller||(p.sample?'Reyalo Market':'Marketplace seller')}</strong></span>
          {sale&&<span>You save {money((p.originalPrice-p.price)*qty)}</span>}
        </div>
        {inStock&&<div className={s.quantity}>
          <strong>Quantity</strong>
          <button aria-label="Decrease quantity" disabled={qty===1} onClick={()=>setQty(qty-1)}>−</button>
          <output>{qty}</output>
          <button aria-label="Increase quantity" disabled={!p.sample&&qty>=p.stock} onClick={()=>setQty(qty+1)}>+</button>
          <b>{money(qty*p.price)}</b>
        </div>}
        <div className={s.actions}>
          <button disabled={checking || !inStock} onClick={()=>add(p,qty)}>{inStock?'Add to Cart':'Out of stock'}</button>
          {inStock&&<a className={s.buy} href={"/buy?product="+p._id+"&qty="+qty}>Buy Now →</a>}
          <button aria-pressed={saved} onClick={()=>toggleWishlist(p._id)}>{saved?'♥ Saved':'♡ Wishlist'}</button>
        </div>
        <div role="status">{error||added===p._id?<p>{error||'Added to cart.'} <a href="/checkout">View cart →</a></p>:null}</div>
        <a className={s.enquiry} href={enquiryLink([{...p,qty}],'Please check this product with the vendor.')} target="_blank" rel="noopener noreferrer">Enquire on WhatsApp ↗</a>
        <small>Reyalo Market will check with the seller and reply. No sign-in required.</small>
      </div>
    </section>
    {promptProps && <CartPrompt {...promptProps}/> }
    {!!related.length&&<section className={s.related}><h2>More in {p.category}</h2>
      <div>{related.map(item=><a href={productPath(item)} key={item._id}>
        <Photo item={item}/><span>{item.name}<strong>{money(item.price)}</strong></span>
      </a>)}</div>
    </section>}
  </div>;
}


