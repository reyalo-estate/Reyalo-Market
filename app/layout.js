import ActionDialog from '../components/ActionDialog';
import './globals.css'; import './navbar.css';
import SiteFrame from '../components/SiteFrame';

const title='Reyalo Market';
const description='Explore Ayurveda, beauty, wellness, fashion, groceries and more from trusted vendors.';
const origin=new URL(process.env.NEXT_PUBLIC_SITE_URL||'https://reyalo-market.vercel.app');
const image=new URL('/reyalo-share.png',origin).href;
export const metadata={
  metadataBase:origin,title,description,
  icons:{icon:{url:'/reyalo-icon.svg',type:'image/svg+xml',sizes:'any'}},
  openGraph:{type:'website',siteName:title,title,description,images:[{url:image,width:1200,height:630,type:'image/png',alt:'Reyalo Market green trolley logo'}]},
  twitter:{card:'summary_large_image',title,description,images:[image]}
};
export default function Layout({ children }) {
  return <html lang="en"><body id="top"><ActionDialog><SiteFrame>{children}</SiteFrame></ActionDialog></body></html>;
}



