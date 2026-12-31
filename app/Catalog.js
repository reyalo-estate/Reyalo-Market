'use client';
import {useText} from '../components/Language';

import {useLanguage} from '../components/Extras';
import Image from 'next/image';
import {productPath} from '../lib/seo';
import { useProductReturn, rememberProduct } from '../lib/productReturn';
import CartPrompt from '../components/CartPrompt';
import { useState } from 'react';
import { useShopping } from '../lib/useShopping';
import styles from './Catalog.module.css';
import WishlistBanner from '../components/WishlistBanner';
import Hero from '../components/Hero';
import { motion, MotionConfig } from 'framer-motion';
const banners = new Map([
  ['Ayurveda', [0, 'Herbal care', 'Turmeric, neem and everyday rituals.', 'M3 21 16 8M6 18C-1 5 16 7 21 2c0 14-4 20-15 16Z']],
  ['Beauty', [1, 'Makeup', 'A little colour for lips and cheeks.', 'M7 22h10V11H7zM9 11V5l6-3v9M7 15h10']],
  ['Skincare', [2, 'Face care', 'Light gels and serums for your routine.', 'M12 2C9 7 4 11 4 15a8 8 0 0 0 16 0c0-4-5-8-8-13ZM8 15q0 3 3 4']],
  ['Haircare', [3, 'Hair essentials', 'Nourishing oils and gentle combs.', 'M8 3h8v4H8zM9 7v3l-3 3v8h12v-8l-3-3V7M6 15h12']],
  ['Wellness', [4, 'Mind & body', 'From morning stretches to restful nights.', 'M12 20Q2 20 2 9q10 1 10 11Zm0 0Q22 20 22 9q-10 1-10 11ZM7 10q0-4 5-8 5 4 5 8']],
  ['Home & Kitchen', [5, 'Everyday living', 'From your first sip to your last cup.', 'M2 11 12 2l10 9M5 9v12h14V9M10 21v-7h4v7']],
  ['Fashion', [6, 'Accessories', 'Printed scarves and totes to go.', 'M4 8h16l2 13H2ZM8 11V6a4 4 0 0 1 8 0v5']],
  ['Grocery', [7, 'Pantry picks', 'Stock up on nuts, honey and more.', 'M2 10h20l-3 11H5ZM7 10l4-7m6 7-4-7M9 14v3m6-3v3']],
  ['Deals', [8, 'Special offers', 'Explore savings across every category.', 'M4 20 20 4M10 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm10 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z']]
]);
function CatalogHeading({ view, q, category }) {
  const tr=useText();
  const title = view === 'wishlist' ? 'Wishlist' : view === 'deals' ? 'Deals' : q ? 'Search results for ' + q : category;
  const [tile, label, description, icon] = banners.get(title) || [];
  if (tile === undefined) return <section className="hero"><h1>{tr(title)}</h1></section>;
  return <section className={styles.banner}>
    <svg className={styles.sweep} viewBox="0 0 1000 180" preserveAspectRatio="none" aria-hidden="true">
      <path fill="#9bdb73" d="M0 0H625C548 33 583 157 430 180H0Z"/>
      <path fill="#25794b" d="M0 0H606C535 40 578 150 393 180H0Z"/>
      <path fill="currentColor" d="M0 0H580C528 45 529 160 374 180H0Z"/>
      <path fill="none" stroke="#fff" opacity=".2" d="M285 180C480 174 477 64 550 0M318 180C480 170 501 48 562 0"/>
    </svg>
    <div className={styles.copy}>
      <div className={styles.kicker}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icon}/></svg>
        {tr(label)}
      </div>
      <h1>{tr(title)}</h1>
      <p>{tr(description)}</p>
    </div>
    <div className={styles.leaves} aria-hidden="true"/>
    <svg className={styles.spark} viewBox="0 0 50 50" aria-hidden="true">
      <path fill="#fff" d="M18 8Q19 26 35 27Q19 29 18 46Q16 29 1 27Q16 26 18 8"/>
      <path fill="#398753" d="M39 0Q40 10 49 11Q40 12 39 22Q38 12 29 11Q38 10 39 0"/>
    </svg>
    <div aria-hidden="true" className={styles.art}
      style={{ backgroundPosition: (tile % 3) * 50 + '% ' + Math.floor(tile / 3) * 50 + '%' }} />
  </section>;
}

import {CouponBadge,useOffers} from '../components/Offers';
export default function Catalog({ promotion,q, view, category, all, initialFilter }) {
  const tr=useText();

  const t=useLanguage();
  const offers=useOffers();
  const isHome = !view && !q && category === 'All';
  const [homeFilter, setHomeFilter] = useState(initialFilter || 'All');
  function selectFilter(value) {
    const url = new URL(location.href);
    if (value === 'All') url.searchParams.delete('filter');
    else url.searchParams.set('filter',value);
    history.replaceState(null,'',url);
    setHomeFilter(value);
  }
  const cat = isHome ? homeFilter : category;
  const {added,add,wishlist,ready,toggleWishlist,error,checking,dialog:promptProps} = useShopping();

  const loading = view === 'wishlist' && !ready;
  useProductReturn(!loading);
  const shown = all.filter(p =>
    (view !== 'wishlist' || wishlist.includes(p._id)) &&
    (view !== 'deals' || p.originalPrice > p.price) &&
    (cat === 'All' || p.category === cat) && [p.name, p.category, p.description,tr(p.category),tr(p.description)].join(' ').toLowerCase().includes(q.toLowerCase()));
  return <MotionConfig reducedMotion="user">
    {isHome ? <Hero /> : view === 'wishlist' ? <WishlistBanner count={loading ? null : shown.length}/> : <CatalogHeading view={view} q={q} category={category} />}
    {promotion&&<a href={promotion.href} style={{display:'block',padding:14,textAlign:'center',background:'#ebf9e6',color:'#06562b',fontWeight:700,borderRadius:12}}>{promotion.title} · ₹{promotion.price} →</a>}
    {isHome && <div id="products" className="chips">{['All', ...new Set(all.map(p => p.category))].map(c =>
      <button key={c} className={c === cat ? 'on' : ''} onClick={() => selectFilter(c)}>{tr(c)}</button>)}</div>}
    {error && <p role="alert">{tr(error)}</p>}
    {loading ? <p className="list-loading">{tr("Loading wishlist…")}</p> : !shown.length && <p>{view === 'wishlist' ? tr('Tap the heart on a product to save it here.') : view === 'deals' ? tr('No deals available right now.') : tr('No products found.')}</p>}
    <div className={styles.grid}>{shown.map(p => {
      const saved = wishlist.includes(p._id);
      const discount = p.originalPrice > p.price && Math.round(100 * (1 - p.price / p.originalPrice));
      return <motion.article className={styles.card} layout key={p._id} whileHover={{ y: -4 }}>
        <div className={styles.media}>
          {p.sample && !p.image ? <div className={styles.photo} role="img" aria-label={p.name}
            style={{backgroundPosition: (p.tile % 4 * 100 / 3) + '% ' + (Math.floor(p.tile / 4) * 100 / 3) + '%'}}/> :
            p.image?.startsWith('/api/media/')?<Image src={p.image} width={400} height={400} sizes="(max-width: 740px) 45vw, (max-width: 1460px) 22vw, 340px" alt={p.name}/>:
            <img src={p.image || '/trolley.png'} alt={p.name} loading="lazy" />}
          {discount > 0 && <span>{discount}{tr("% OFF")}</span>}
          <button aria-label={(saved ? 'Remove from wishlist: ' : 'Save to wishlist: ') + p.name}
            aria-pressed={saved} onClick={() => toggleWishlist(p._id)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M12 21 3 12C-3 4 7 0 12 6c5-6 15-2 9 6Z"/>
            </svg>
          </button>
        </div>
        <div className={styles.info}>
          <small>{tr(p.category)}{p.sample?tr(' · Sample'):tr(' · '+(p.bv||0)+' BV')}</small>
          <CouponBadge offers={offers} id={p._id}/>
          <h3><a onClick={rememberProduct} href={productPath(p)}>{p.name}</a></h3>
          <p>{tr(p.description)}</p>
          <div><strong>₹{p.price}</strong>{discount > 0 && <del>₹{p.originalPrice}</del>}</div>
          <section className={styles.buy}>
          <button disabled={checking || (!p.sample && !p.stock)} onClick={() => add(p)}>
            {!p.sample && !p.stock ? t('Out of stock','स्टॉक में नहीं') : added === p._id ? tr('Added to Cart') : t('Add to Cart','कार्ट में जोड़ें')}
          </button>
          {(p.sample||p.stock>0)&&<button onClick={()=>location.assign('/buy?product='+p._id)}>{tr("Buy Now")}</button>}
          </section>
        </div>
      </motion.article>;
    })}</div>
    {promptProps && <CartPrompt {...promptProps}/> }
  </MotionConfig>;
}






