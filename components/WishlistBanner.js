
import {useText} from './Language';
import s from './WishlistBanner.module.css';

export default function WishlistBanner({count}) {
  const tr=useText();
  return <section className={s.banner} aria-labelledby="wishlist-title">
    <div className={s.copy}>
      <div className={s.label}>
        <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21 3 12C-3 4 7 0 12 6c5-6 15-2 9 6Z"/></svg>
        {tr("Saved for later")}
      </div>
      <h1 id="wishlist-title">{tr("Wishlist")} <span aria-live="polite">{count!=null && tr(count+' '+(count===1?'item':'items'))}</span></h1>
      <a href="/#products">{tr("Continue shopping")} <span aria-hidden="true">→</span></a>
    </div>
    <svg className={s.art} viewBox="0 0 370 195" aria-hidden="true">
      <defs>
        <linearGradient id="bagFace" x2=".85" y2="1"><stop stopColor="#fbffe8"/><stop offset="1" stopColor="#b6f399"/></linearGradient>
        <linearGradient id="bagHeart" x2=".5" y2="1"><stop stopColor="#30b969"/><stop offset="1" stopColor="#00633f"/></linearGradient>
      </defs>
      <g stroke="#e2ffbc" strokeOpacity=".28" fill="none"><circle cx="193" cy="119" r="116"/><circle cx="193" cy="119" r="135"/></g>
      <ellipse cx="195" cy="171" rx="108" ry="10" fill="#002e20" opacity=".32"/>
      <path fill="#7bd275" d="M136 163Q65 150 51 111Q106 103 136 163M127 155Q73 105 93 72Q127 91 127 155M240 161Q278 108 333 118Q310 156 240 161"/>
      <path fill="#c9f889" d="M130 167Q68 177 47 146Q89 134 130 167M250 159Q266 81 305 78Q303 126 250 159"/>
      <g transform="rotate(-6 180 110)">
        <path d="M128 67H249L265 166H113Z" fill="#69bc60"/>
        <path d="M128 67H231L244 166H113Z" fill="url(#bagFace)"/>
        <path d="M151 80V58a28 28 0 0 1 56 0v22" fill="none" stroke="#fffee4" strokeWidth="8" strokeLinecap="round"/>
        <path fill="url(#bagHeart)" d="M179 145C165 133 143 119 151 104Q161 87 179 103Q197 87 207 104C215 119 193 133 179 145"/>
      </g>
      <path fill="#ceff91" d="M270 63Q240 43 255 34Q263 29 270 38Q277 29 285 34Q300 43 270 63"/>
      <path fill="white" d="M85 29Q85 45 101 45Q85 45 85 61Q85 45 69 45Q85 45 85 29M325 54Q325 65 336 65Q325 65 325 76Q325 65 314 65Q325 65 325 54"/>
    </svg>
  </section>;
}
