import {meta,categoryPath} from '../../lib/seo';
﻿import Image from 'next/image';
import seller from '../../public/about-seller.png';
import collection from '../../public/market-hero.png';
import { categories } from '../../lib/categories';
import s from './about.module.css';

export const metadata = meta('/about',{
  title: 'About Reyalo Market | Our marketplace',
  description: 'Meet Reyalo Market, explore eight shopping categories and learn how to enquire on WhatsApp or start selling.'
});

const steps = [
  ['Explore a product', 'Open a listing to see a larger photo, price, description and available stock. Tap the heart to save a favourite in this browser.'],
  ['Build your cart', 'Choose quantities and review the estimated total. You can continue as a guest. Items marked Sample are previews.'],
  ['Ask on WhatsApp', 'Add a question about availability, delivery or price. Review the message in WhatsApp and tap Send. This starts a conversation without placing an order.']
];

export default function About() {
  return <div className={s.about}>
    <section className={s.intro}>
      <div className={s.copy}>
        <div className={s.label}>Our marketplace</div>
        <h1>About<br/>Reyalo <span>Market</span></h1>
        <p>Reyalo Market brings independent sellers together in one place. Find everyday essentials, compare products and ask questions before you decide what to buy.</p>
        <div className={s.links}>
          <a className={s.button} href="/#products">Explore products <span aria-hidden="true">→</span></a>
          <a href="#selling">Sell with us</a>
        </div>
      </div>
      <Image src={seller} alt="A seller packing a ceramic mug in a sunlit studio" priority sizes="(max-width: 760px) 92vw, 48vw"/>
    </section>

    <section className={s.categories}>
      <h2>Explore our categories</h2>
      <div>{categories.map((category,i)=>
        <a key={category} href={categoryPath(category)}>
          <span aria-hidden="true" style={{backgroundPosition:(i%3)*50+'% '+Math.floor(i/3)*50+'%'}}/>
          {category}
        </a>
      )}</div>
    </section>

    <section className={s.guide}>
      <div className={s.picture}>
        <Image src={collection} alt="Reyalo Market shopping bag with skincare and home essentials" sizes="(max-width: 760px) 90vw, 44vw"/>
      </div>
      <div>
        <div className={s.label}>For shoppers</div>
        <h2>From browsing to a WhatsApp enquiry</h2>
        <ol>{steps.map(([title,body],i)=><li key={title}>
          <span aria-hidden="true">{i+1}</span>
          <div><h3>{title}</h3><p>{body}</p></div>
        </li>)}</ol>
        <a className={s.textLink} href="/checkout">Open my cart →</a>
      </div>
    </section>

    <section className={s.selling} id="selling">
      <div className={s.label}>For independent sellers</div>
      <h2>Bring your products to Reyalo Market</h2>
      <p>Register as a vendor to start your store. Our team reviews your account first, then checks each product before it appears in the marketplace.</p>
      <p>From your dashboard, you can update stock, manage prices and track listing approvals. Changes to product details go back for review. Stock updates take effect directly.</p>
      <div className={s.links}>
        <a className={s.button} href="/dashboard?role=vendor">Become a seller <span aria-hidden="true">→</span></a>
        <a href="/vendor-preview">Preview the dashboard</a>
      </div>
      <small>New here? Choose Create Account, then select Vendor.</small>
    </section>
  </div>;
}
