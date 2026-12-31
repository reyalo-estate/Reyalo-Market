'use client';
import {useText} from './Language';

import {useLanguage} from './Extras';
import {categoryPath} from '../lib/seo';
import { useEffect, useState } from 'react';

import { usePathname } from 'next/navigation';
import ProductSearch from './ProductSearch';
import {useCategories} from './CategoryField';
const icons = {
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  user: 'M17 7a5 5 0 1 1-10 0 5 5 0 1 1 10 0M2 22q0-8 10-8t10 8Z',
  heart: 'M12 21 3 12C-3 4 7 0 12 6c5-6 15-2 9 6Z',
  cart: 'M1 2h4l3 15h13M6 6h17l-2 8H8M10 21a1 1 0 1 1-2 0 1 1 0 1 1 2 0M21 21a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  menu: 'M3 5h18M3 12h18M3 19h18'
};
function Icon({ name }) {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[name]} /></svg>;
}

export default function Header({ wishlist = false }) {
  const tr=useText();
  const [account, setAccount] = useState('');
  const t=useLanguage();
  const pathname = usePathname();
  const isAuthPage = pathname === '/dashboard' && !account;
  const showCategories = (pathname === '/' || pathname.startsWith('/category/') || pathname==='/deals') && !wishlist;
  const categories=useCategories(showCategories);
  useEffect(() => {
    const controller = new AbortController();
    function change(event) {
      controller.abort();
      setAccount(event.detail || '');
    }
    fetch('/api/auth?summary=1', {signal:controller.signal, cache:'no-store'})
      .then(r => r.json()).then(data => setAccount(data.name || '')).catch(() => {});
    window.addEventListener('accountchange', change);
    return () => { controller.abort(); window.removeEventListener('accountchange', change); };
  }, []);
  const [count, setCount] = useState(0);
  const [active, setActive] = useState(null);
  const [stripHidden, setStripHidden] = useState(false);
  useEffect(() => {
    let previous = Math.max(0, window.scrollY);
    function handleScroll() {
      const y = Math.max(0, Math.min(window.scrollY, document.documentElement.scrollHeight - window.innerHeight));
      if (y > 0 && Math.abs(y - previous) < 5) return;
      setStripHidden(y > previous);
      previous = y;
    }
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setActive(params.get('view') === 'deals' ? 'Deals' : params.get('category'));
    function refresh() {
      setCount(JSON.parse(localStorage.cart || '[]').reduce((n, item) => n + item.qty, 0));
    }
    const events = ['storage', 'cartchange', 'pageshow'];
    refresh();
    events.forEach(event => window.addEventListener(event, refresh));
    return () => events.forEach(event => window.removeEventListener(event, refresh));
  }, []);
  return <header data-categories={showCategories} data-auth={isAuthPage} className={stripHidden ? 'site-header strip-hidden' : 'site-header'}>
    <div className="announcement">
      <span className="strip-side strip-dispatch" title={tr("Direct Dispatch")}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 5h11v12H9m-4 0H2m12-9h5l4 5v4h-2m-4 0h-3M1 9h7m-6 4h4"/>
          <circle cx="7" cy="18" r="2"/><circle cx="19" cy="18" r="2"/>
        </svg>
        <span>{tr("Direct Dispatch")}</span>
      </span>
      <svg className="arrival-stars" aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="currentColor">
        <path d="M9 3Q10 12 18 13Q10 14 9 23Q8 14 0 13Q8 12 9 3Z"/>
        <path d="M18 0Q19 5 24 6Q19 7 18 12Q17 7 12 6Q17 5 18 0Z"/>
      </svg>
      <span>{tr("Discover")} <strong>{tr("new arrivals")}</strong><span className="arrival-extra"> {tr("across categories")}</span></span>
        <a className="strip-shop" href="/#products">{tr("Shop now")}
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 12h17m-6-6 6 6-6 6"/>
        </svg>
      </a>
        <span className="strip-side strip-trust" title={tr("Trusted Vendors")}>
          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2Q8 5 3 5v6q0 7 9 11 9-4 9-11V5q-5 0-9-3ZM8 12l3 3 5-6"/>
          </svg>
          <span>{tr("Trusted Vendors")}</span>
        </span>
    </div>
    <div className="market">
    <div className="topbar">
      <a href="/" className="logo"><img src="/trolley.png" alt="" /><span>{tr("Reyalo")} <b>{tr("Market")}</b></span></a>
      <ProductSearch><button aria-label={tr("Search")}><Icon name="search" /></button></ProductSearch>
      <div className="actions">
        <a href="/dashboard" aria-label={account || tr("Login / Sign Up")}><Icon name="user" /><span style={{maxWidth:92,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{account ? <>{tr("Hi,")} {account.split(" ")[0]}<br/>{tr("My Account")}</> : <>{tr("Login /")}<br/>{tr("Sign Up")}</>}</span></a>
        <a href="/?view=wishlist" aria-label={tr("Wishlist")}><Icon name="heart" /><span>{t('Wishlist','पसंदीदा')}</span></a>
        <a href="/checkout" className="basket" aria-label={tr(`Cart, ${count} items`)}><Icon name="cart" /><strong>{count}</strong><span>{t('Cart','कार्ट')}</span></a>
      </div>
    </div>
    {showCategories && <nav aria-label={tr("Product categories")}>
      <a href="/" className="all"><Icon name="menu" />{t('All Categories','सभी श्रेणियाँ')}</a>
      {categories.map(c => <a key={c} aria-current={active === c || pathname===categoryPath(c) ? 'page' : undefined} href={categoryPath(c)}>{tr(c)}</a>)}
      <a className="deals" aria-current={active === 'Deals' || pathname==='/deals' ? 'page' : undefined} href="/deals">{t('Deals','ऑफ़र')}</a>
    </nav>}
    </div>
  </header>;
}



