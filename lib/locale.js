import {cookies} from 'next/headers';
import {english,translate} from './translate';
export const isHindi=()=>cookies().get('reyalo_lang')?.value==='hi';
export const serverText=()=>isHindi()?translate:english;
