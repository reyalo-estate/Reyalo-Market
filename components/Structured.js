import {safeJson} from '../lib/seo';
export default function Structured({data}){
  return <script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJson(data)}}/>;
}
