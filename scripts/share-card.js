import sharp from 'sharp';
import {readFile} from 'node:fs/promises';

const logo=(await readFile('public/trolley.png')).toString('base64');
const layout=`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
  <defs><linearGradient id="bg" x2="0" y2="1"><stop stop-color="#ecffdf"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#e8f9ec"/></linearGradient></defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <image x="430" y="88" width="340" height="214" xlink:href="data:image/png;base64,${logo}"/>
  <g text-anchor="middle" font-family="Arial, sans-serif">
    <text x="600" y="405" fill="#053728" font-weight="bold" font-size="100">Reyalo <tspan fill="#288413">Market</tspan></text>
    <text x="600" y="480" font-size="34" fill="#235434">Shop across categories with trusted vendors</text>
  </g>
</svg>`;
await sharp(Buffer.from(layout)).png().toFile('public/reyalo-share.png');
