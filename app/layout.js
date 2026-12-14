import ActionDialog from '../components/ActionDialog';
import './globals.css'; import './navbar.css';
import SiteFrame from '../components/SiteFrame';

export const metadata = { title: 'Reyalo Market', icons: { icon: { url: '/reyalo-icon.svg', type: 'image/svg+xml', sizes: 'any' } }, description: 'Multi-category marketplace with trusted vendors' };
export default function Layout({ children }) {
  return <html lang="en"><body id="top"><ActionDialog><SiteFrame>{children}</SiteFrame></ActionDialog></body></html>;
}



