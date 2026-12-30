import {absolute} from '../lib/seo';
export default function robots(){
  return {rules:{userAgent:'*',allow:'/',disallow:['/api/auth','/api/payments','/api/orders','/api/seo']},sitemap:absolute('/sitemap.xml')};
}
