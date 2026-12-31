
import {useText} from './Language';
import {Preferences} from './Extras';
import { policies } from '../lib/policies';
import BackToTop from './BackToTop';
import Updates from './Updates';
import s from './Footer.module.css';

const groups = [
  ['Shop','M3 8h18l1 14H2L3 8M8 10V6a4 4 0 0 1 8 0v4',[
    ['All Categories','/#products'],['Deals & Offers','/deals'],['New Arrivals','/#products'],['Wishlist','/?view=wishlist']]],
  ['Help','M3 15v-3a9 9 0 0 1 18 0v4q0 6-9 6M3 12h4v6H3zM21 12h-4v6h4',[
    ['My Account','/dashboard'],['Track Orders','/dashboard'],['View Cart','/checkout'],['WhatsApp Enquiry','/checkout']]],
  ['For Partners','M15 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 22v-3a7 6 0 0 1 14 0v3M18 4q6 3 0 7m1 3q4 1 4 6',[
    ['Become a Seller','/dashboard?role=vendor'],['Vendor Registration','/dashboard?role=vendor'],['Vendor Dashboard','/dashboard'],['Manage Products','/dashboard']]],
  ['About','M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 17v-6h-1m-1 6h4m-2-10v.5',[
    ['About Reyalo Market','/about'],
    ['FAQs','/faqs'],
    ['Shipping','Vendors dispatch items separately. Open your dashboard to check each shipment and view courier details when available.'],
    ['Vendor Approval','Register as a vendor and wait for admin approval. Products also need approval before they appear in the marketplace.']]]
];
const badges = [
  ['Trusted','Vendors','M12 2Q8 5 3 5v6q0 7 9 11 9-4 9-11V5q-5 0-9-3M8 12l3 3 5-6'],
  ['Direct','Dispatch','M2 4h12v14H8m-4 0H2m12-10h5l4 5v5h-2m-4 0h-3M1 9h6m-6 4h4M8 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0m13 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0'],
  ['Sales','Partner Network','M1 10l6-6 5 2 5-2 6 6-4 5M12 6l-4 5q2 2 5-1l6 6-5 5-6-3-7-8M17 18l-3-3m1 5-3-3M5 14l2-2m0 5 2-3m0 5 2-3']
];
function Icon({path}) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={path}/></svg>;
}
export default function Footer() {
  const tr=useText();
  return <footer className={s.footer}>
    <div className={s.columns}>
      <div className={s.brand}>
        <a href="/"><img src="/trolley.png" alt=""/>{tr("Reyalo")} <b>{tr("Market")}</b></a>
        <p>{tr("Multi-Category Online Marketplace")}<br/>{tr("with Trusted Vendors")}</p>
        <div className={s.badges}>{badges.map(([title,label,path]) =>
          <div key={title}><Icon path={path}/>{tr(title)}<br/>{tr(label)}</div>)}</div>
      </div>
      {groups.map(([title,path,links]) => <div key={title}>
        <h2><Icon path={path}/>{tr(title)}</h2>
        <ul>{links.map(([label,target]) => <li key={label}>
          {target.startsWith('/') ? <a href={target}>{tr(label)}</a> :
            <details><summary>{tr(label)}</summary><p>{tr(target)}</p></details>}
        </li>)}</ul>
      </div>)}
      <div className={s.updates}>
        <h2><Icon path="M2 4h20v16H2zM2 5l10 8L22 5"/>{tr("Stay Updated")}</h2>
        <p>{tr("Get the latest deals, new arrivals and offers directly in your inbox.")}</p>
        <Updates/><Preferences/>
      </div>
    </div>
    <div className={s.bottom}>
      <span>© {new Date().getFullYear()} <strong>{tr("Reyalo Market.")}</strong> {tr("All Rights Reserved.")}</span>
      <a className={s.credit} href="https://dizibrandmedia.com/" target="_blank" rel="noopener noreferrer">
        {tr("Created by")} <strong>{tr("Dizibrand Media")}</strong>
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 13 13 3M4 3h9v9"/>
        </svg>
      </a>
      <div>{policies.map(({slug,title}) => <a key={slug} href={'/policies/'+slug}>{tr(title)}</a>)}</div>
      <BackToTop/>
    </div>
  </footer>;
}
