'use client';
import {useText} from './Language';


import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import styles from './Footer.module.css';

export default function BackToTop() {
  const tr=useText();
  const home = usePathname() === '/';
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!home) return;
    const update = () => setVisible(window.scrollY > 100);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [home]);

  function scrollUp(event) {
    event.preventDefault();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' });
  }

  if (!home) return <a href="#top" onClick={scrollUp}>{tr("Back to top")} <span aria-hidden="true">↑</span></a>;

  return <button type="button" className={styles.toTop} data-visible={visible}
    aria-label={tr("Back to top")} title={tr("Back to top")} disabled={!visible} onClick={scrollUp}>
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20V4m-7 7 7-7 7 7"/>
    </svg>
  </button>;
}
