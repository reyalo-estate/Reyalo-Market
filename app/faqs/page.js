import {meta,categoryPath} from '../../lib/seo';
import Questions from './Questions';

export const metadata = meta('/faqs',{
  title: 'FAQs | Reyalo Market',
  description: 'Find answers about products, guest shopping, WhatsApp enquiries, delivery and selling on Reyalo Market.'
});

export default function FAQs() {
  return <Questions />;
}
