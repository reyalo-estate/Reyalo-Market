
import {useText} from './Language';
import Image from 'next/image';
import products from '../public/market-hero.png';
import styles from './Hero.module.css';

const benefits = [
  ['Trusted', 'Vendors', 'M3 10v11h18V10M2 10l3-7h14l3 7M2 10q2 5 5 0 2 5 5 0 2 5 5 0 3 5 5 0M10 21v-6h4v6M9 3l-2 7m8-7 2 7'],
  ['Direct', 'Dispatch', 'M3 4h11v14H9m-4 0H2m12-10h5l4 5v5h-2m-4 0h-3M1 9h7m-6 4h5M9 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0m12 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0'],
  ['Sales', 'Partner Network', 'M1 10l6-6 5 2 5-2 6 6-4 5M12 6l-4 5q2 2 5-1l6 6-5 5-6-3-7-8M17 18l-3-3m1 5-3-3M5 14l2-2m0 5 2-3m0 5 2-3'],
  ['Wide', 'Categories', 'M1 3h3l3 13h13l2-11H5M10 20a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0m10 0a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0M11 10h5m-2.5-2.5v5']
];

export default function Hero() {
  const tr=useText(), hi=tr("Home")!=="Home";
  return <section className={styles.hero}>
    <div className={styles.banner}>
      <div className={styles.copy}>
        <h1>{hi?"कई श्रेणियाँ":"Multi-Category"}<br/>{hi?"एक ऑनलाइन बाज़ार":"Online Marketplace"}<br/>{!hi&&"with "}<span>{tr("Trusted Vendors")}<svg aria-hidden="true" viewBox="0 0 300 14" preserveAspectRatio="none">
          <path fill="#91d957" d="M2 10Q132 -8 296 7Q304 10 295 11Q142 3 5 14Q-2 14 2 10"/>
        </svg></span></h1>
        <p>{tr("Shop from a wide range of categories, discover new arrivals, and support verified businesses.")}</p>
        <div className={styles.links}>
          <a href="#products">
            <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 7h16l1 14H3L4 7ZM8 10V6a4 4 0 0 1 8 0v4"/></svg>
            {tr("Shop Now")} <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></a>
          <a href="/dashboard?role=vendor">
            <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 11v10h16V11M2 9l2-6h16l2 6q0 5-5 2-2 3-5 0-3 3-5 0-5 3-5-2ZM9 21v-6h6v6"/></svg>
            {tr("Become a Seller")}
          </a>
        </div>
      </div>
      <Image src={products} priority sizes="(max-width: 680px) 96vw, 52vw" alt={tr("Reyalo Market bag with skincare products, towels and herbal powder")} />
    </div>
    <ul>{benefits.map(([title, detail, path]) => <li key={title}>
      <svg viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" fill="none" aria-hidden="true"><path d={path}/></svg>
      <span>{tr(title)}<br/>{tr(detail)}</span>
    </li>)}</ul>
  </section>;
}

