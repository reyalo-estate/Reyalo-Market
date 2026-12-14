import {useLayoutEffect} from 'react';

const key = 'reyalo.returnToProduct';

export function rememberProduct(event) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.currentTarget;
  if (!link.hasAttribute('href')) return;
  const card = link.closest('article');
  try {
    sessionStorage.setItem(key, JSON.stringify({
      url: location.href, product: link.pathname, y: window.scrollY,
      offset: card?.getBoundingClientRect().top
    }));
  } catch { /* Native scroll restoration still works without storage. */ }
}

export function useProductReturn(ready) {
  useLayoutEffect(() => {
    if (!ready || performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') return;
    let saved;
    try {
      saved = JSON.parse(sessionStorage.getItem(key));
      if (saved?.url !== location.href) return;
      sessionStorage.removeItem(key);
    } catch { return; }
    const link = Array.from(document.querySelectorAll('main article a[href]'))
      .find(a => a.pathname === saved.product);
    const card = link?.closest('article');
    const top = card && Number.isFinite(saved.offset)
      ? window.scrollY + card.getBoundingClientRect().top - saved.offset
      : saved.y;
    window.scrollTo({top,behavior:'instant'});
  },[ready]);
}
