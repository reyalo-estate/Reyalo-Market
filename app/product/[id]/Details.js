'use client';
import CartPrompt from '../../../components/CartPrompt';
import {useRef,useState} from 'react';
import {useShopping} from '../../../lib/useShopping';
import s from './details.module.css';

function Photo({item}) {
  if(!item.sample||item.image) return <img src={item.image||'/trolley.png'} alt={item.name}/>;
  return <div className={s.photo} role="img" aria-label={item.name} style={{
    backgroundPosition:(item.tile%4)*100/3+'% '+Math.floor(item.tile/4)*100/3+'%'
  }}/>;
}

const money=n=>'₹'+n.toLocaleString('en-IN');
export default function Details({product:p,related,seller}) {
  const dialog=useRef(null);
  const [qty,setQty]=useState(1);
  const {added,add,wishlist,toggleWishlist,error,checking,dialog:promptProps}=useShopping();
  const saved=wishlist.includes(p._id);
  const inStock=p.sample||p.stock>0;
  const sale=p.originalPrice>p.price;
  const categoryLink='/?category='+encodeURIComponent(p.category);
  return <div className={s.wrap}>
    <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href={categoryLink}>{p.category}</a> / <span>{p.name}</span></nav>
    <section className={s.product}>
      <button className={s.image} aria-label="Enlarge product image" onClick={()=>dialog.current.showModal()}>
        <Photo item={p}/><span>⤢ Zoom</span>
      </button>
      <dialog ref={dialog} aria-label={p.name} onClick={()=>dialog.current.close()}>
        <Photo item={p}/><button aria-label="Close image">×</button>
      </dialog>
      <div className={s.info}>
        <a href={categoryLink}>{p.category} →</a>
        <h1>{p.name}</h1>{p.overview && <p>{p.description}</p>}
        <div className={s.price}><strong>{money(p.price)}</strong>
          {sale&&<><del>{money(p.originalPrice)}</del><b>{Math.round(100*(1-p.price/p.originalPrice))}% OFF</b></>}
        </div>
        <p>{p.sample?'Sample item · Available for preview only':inStock?p.stock+' in stock':'Out of stock'}</p>
        <h2>About this product</h2>
        <p>{p.overview||p.description||p.name}</p>
        {seller&&<p>Sold by <strong>{seller}</strong></p>}
        {inStock&&<div className={s.quantity}>
          <strong>Quantity</strong>
          <button aria-label="Decrease quantity" disabled={qty===1} onClick={()=>setQty(qty-1)}>−</button>
          <output>{qty}</output>
          <button aria-label="Increase quantity" disabled={!p.sample&&qty>=p.stock} onClick={()=>setQty(qty+1)}>+</button>
          <b>{money(qty*p.price)}</b>
        </div>}
        <div className={s.actions}>
          <button disabled={checking || !inStock} onClick={()=>add(p,qty)}>{inStock?'Add to Cart':'Out of stock'}</button>
          <button aria-pressed={saved} onClick={()=>toggleWishlist(p._id)}>{saved?'♥ Saved':'♡ Wishlist'}</button>
        </div>
        <div role="status">{error||added===p._id?<p>{error||'Added to cart.'} <a href="/checkout">View cart →</a></p>:null}</div>
        {p.sample&&<small>Open your cart to enquire about availability on WhatsApp.</small>}
      </div>
    </section>
    {promptProps && <CartPrompt {...promptProps}/> }
    {!!related.length&&<section className={s.related}><h2>More in {p.category}</h2>
      <div>{related.map(item=><a href={'/product/'+item._id} key={item._id}>
        <Photo item={item}/><span>{item.name}<strong>{money(item.price)}</strong></span>
      </a>)}</div>
    </section>}
  </div>;
}


