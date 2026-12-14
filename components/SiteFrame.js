'use client';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useEffect } from 'react';
import Header from './Header';
import Footer from './Footer';

let requested = false;

async function requestLocation() {
  if (requested || !window.isSecureContext || !navigator.geolocation) return;
  requested = true;
  try {
    if (sessionStorage.getItem('reyalo.locationPrompt')) return;
  } catch { /* Storage may be disabled. */ }
  try {
    const permission = await navigator.permissions.query({ name: 'geolocation' });
    if (permission.state !== 'prompt') return;
  } catch { /* Some browsers only support the geolocation API. */ }
  try {
    sessionStorage.setItem('reyalo.locationPrompt', '1');
  } catch { /* The in-memory flag still prevents duplicate requests. */ }
  navigator.geolocation.getCurrentPosition(() => {}, () => {}, {
    enableHighAccuracy: false, timeout: 10000
  });
}

function CatalogHeader() {
  const params = useSearchParams();
  return <Header wishlist={params.get('view') === 'wishlist'} />;
}

export default function SiteFrame({ children }) {
  useEffect(() => { requestLocation(); }, []);
  const path = usePathname();
  if (path === '/admin') return children;
  return <>
    {path === '/' ? <Suspense fallback={<Header />}><CatalogHeader /></Suspense> : <Header />}
    <main>{children}</main><Footer />
  </>;
}
