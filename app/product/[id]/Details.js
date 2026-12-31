'use client';
import {ProductOffers} from '../../../components/Offers';
import {useText} from '../../../components/Language';

import {categoryPath,productPath} from '../../../lib/seo';
import {enquiryLink} from '../../checkout/cart';
import Reviews from './Reviews';
import CartPrompt from '../../../components/CartPrompt';
import {useLanguage} from '../../../components/Extras';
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
  const tr=useText();
  const t=useLanguage();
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
    <nav aria-label={tr("Breadcrumb")}><a href="/">{tr("Home")}</a> / <a href={categoryLink}>{tr(p.category)}</a> / <span>{p.name}</span></nav>
    <section className={s.product}>
      <div style={{minWidth:0}}>
      <button className={s.image} aria-label={tr("Enlarge product image")} onClick={()=>dialog.current.showModal()}>
        <Photo item={featured}/><span>{tr("⤢ Zoom")}</span>
      </button>
      <dialog ref={dialog} aria-label={p.name} onClick={()=>dialog.current.close()}>
        <Photo item={featured}/><button aria-label={tr("Close image")}>×</button>
      </dialog>
      {photos.length>1&&<div className={s.gallery} role="group" aria-label={tr("Product photos")}>
        {photos.map((src,i)=><button type="button" key={src} aria-label={tr('View photo '+(i+1))} aria-pressed={active===src} onClick={()=>setSelected(src)}>
          <img src={src} alt=""/>
        </button>)}
      </div>}
      {p.video&&<video controls playsInline preload="metadata" aria-label={tr("Product video")} src={p.video} style={{width:'100%',maxHeight:360,marginTop:12,borderRadius:16,background:'#10241a'}}/>}
      <Reviews initial={reviews} key={p._id} id={p._id}/>
      </div>
      <div className={s.info}>
        <a href={categoryLink}>{tr(p.category)} →</a>
        <h1>{p.name}</h1>{p.overview && <p>{tr(p.description)}</p>}
        <div className={s.price}><strong>{money(p.price)}</strong>
          {sale&&<><del>{money(p.originalPrice)}</del><b>{Math.round(100*(1-p.price/p.originalPrice))}{tr("% OFF")}</b></>}
        </div>
        <p>{p.sample?tr('Sample item · Available for preview only'):inStock?tr(p.stock+' in stock'):tr('Out of stock')}</p>
        {!p.sample&&<p>{tr("MRP")} {money(p.originalPrice||p.price)} · {p.bv||0} {tr("BV")}</p>}
        <h2>{tr("About this product")}</h2>
        {!p.sample&&inStock&&<ProductOffers item={{...p,qty}}/>}
        <p>{tr(p.overview||p.description)||p.name}</p>
        <div className={s.seller}>
          <span>{tr("By")} <strong>{tr(seller||(p.sample?'Reyalo Market':'Marketplace seller'))}</strong></span>
          {sale&&<span>{tr("You save")} {money((p.originalPrice-p.price)*qty)}</span>}
        </div>
        {inStock&&<div className={s.quantity}>
          <strong>{tr("Quantity")}</strong>
          <button aria-label={tr("Decrease quantity")} disabled={qty===1} onClick={()=>setQty(qty-1)}>−</button>
          <output>{qty}</output>
          <button aria-label={tr("Increase quantity")} disabled={!p.sample&&qty>=p.stock} onClick={()=>setQty(qty+1)}>+</button>
          <b>{money(qty*p.price)}</b>
        </div>}
        <div className={s.actions}>
          <button disabled={checking || !inStock} onClick={()=>add(p,qty)}>{inStock?tr('Add to Cart'):tr('Out of stock')}</button>
          {inStock&&<a className={s.buy} href={"/buy?product="+p._id+"&qty="+qty}>{t('Buy Now','अभी खरीदें')} →</a>}
          <button aria-pressed={saved} onClick={()=>toggleWishlist(p._id)}>{saved?tr('♥ Saved'):tr('♡ Wishlist')}</button>
        </div>
        <div role="status">{error||added===p._id?<p>{tr(error||'Added to cart.')} <a href="/checkout">{tr("View cart →")}</a></p>:null}</div>
        <a className={s.enquiry} href={enquiryLink([{...p,qty}],tr('Please check this product with the vendor.'),tr)} target="_blank" rel="noopener noreferrer">{tr("Enquire on WhatsApp ↗")}</a>
        <small>{tr("Reyalo Market will check with the seller and reply. No sign-in required.")}</small>
      </div>
    </section>
    {promptProps && <CartPrompt {...promptProps}/> }
    {!!related.length&&<section className={s.related}><h2>{tr("More in")} {tr(p.category)}</h2>
      <div>{related.map(item=><a href={productPath(item)} key={item._id}>
        <Photo item={item}/><span>{item.name}<strong>{money(item.price)}</strong></span>
      </a>)}</div>
    </section>}
  </div>;
}


