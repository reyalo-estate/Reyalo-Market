import {isHindi} from '../lib/locale';
import {LanguageProvider} from '../components/Language';
import Analytics from '../components/Analytics';
import {origin} from '../lib/seo';
import ActionDialog from '../components/ActionDialog';
import './globals.css'; import './navbar.css';
import SiteFrame from '../components/SiteFrame';

const title='Reyalo Market';
const description='Explore Ayurveda, beauty, wellness, fashion, groceries and more from trusted vendors.';
const image=new URL('/reyalo-share.png',origin).href;
export const metadata={
  metadataBase:new URL(origin),title,description,
  icons:{icon:{url:'/reyalo-icon.svg',type:'image/svg+xml',sizes:'any'}},
  openGraph:{type:'website',siteName:title,title,description,images:[{url:image,width:1200,height:630,type:'image/png',alt:'Reyalo Market green trolley logo'}]},
  twitter:{card:'summary_large_image',title,description,images:[image]}
};
export default function Layout({ children }) {
  const hi=isHindi();
  return <html lang={hi?'hi':'en'}><body id="top"><LanguageProvider initial={hi}><Analytics/><ActionDialog><SiteFrame>{children}</SiteFrame></ActionDialog></LanguageProvider></body></html>;
}



