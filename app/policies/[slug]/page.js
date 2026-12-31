
import {serverText} from '../../../lib/locale';
import {AnalyticsChoice} from '../../../components/Analytics';
import {meta} from '../../../lib/seo';
import { whatsappUrl } from '../../../lib/contact.js';
import {notFound} from 'next/navigation';
import {policies} from '../../../lib/policies';
import s from './policy.module.css';

function findPolicy(slug) {
  const policy = policies.find(item => item.slug === slug);
  if (!policy) notFound();
  return policy;
}

export function generateMetadata({params}) {
  const {title, intro} = findPolicy(params.slug);
  return meta('/policies/'+params.slug,{title:title+' | Reyalo Market',description:intro});
}

export default function PolicyPage({params}) {
  const tr=serverText();
  const policy = findPolicy(params.slug);
  return <div className={s.page}>
    <div className={s.banner}>
      <a href="/">{tr("Reyalo Market")}</a>
      <h1>{tr(policy.title)}</h1>
      <p>{tr(policy.intro)}</p>
    </div>
    <div className={s.layout}>
      <nav aria-label={tr("Marketplace policies")}>
        {policies.map(item => <a key={item.slug} href={'/policies/'+item.slug}
          aria-current={item === policy ? 'page' : undefined}>{tr(item.title)}</a>)}
      </nav>
      <div>
        {policy.sections.map(([heading,body]) => <section key={heading}>
          <h2>{tr(heading)}</h2><p>{tr(body)}</p>
        </section>)}
        {policy.slug==='cookie-policy'&&<AnalyticsChoice/>}
        <div className={s.contact}>{tr("Questions about this page?")} <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">{tr("Contact us on WhatsApp ↗")}</a></div>
      </div>
    </div>
  </div>;
}
