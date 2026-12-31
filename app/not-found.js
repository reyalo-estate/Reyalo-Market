
import {serverText} from '../lib/locale';
export default function NotFound(){
  const tr=serverText();
  return <section style={{textAlign:'center',padding:'72px 16px'}}>
    <h1>{tr("Page not found")}</h1><p>{tr("This page or product is no longer available.")}</p>
    <a href="/#products" style={{color:'#096833',fontWeight:700}}>{tr("Explore Reyalo Market →")}</a>
  </section>;
}
