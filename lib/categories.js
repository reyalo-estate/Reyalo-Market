export const categories = ['Ayurveda', 'Beauty', 'Skincare', 'Haircare', 'Wellness', 'Home & Kitchen', 'Fashion', 'Grocery'];

export function normalizeCategory(value,available=categories){
  const name=value.trim().normalize('NFC').replace(/\s+/gu,' ');
  if(name.length>40||!/^[\p{L}\p{N}][\p{L}\p{M}\p{N} &.'’()+/-]*$/u.test(name)||/^(all|all categories|deals|wishlist)$/i.test(name))return '';
  return available.find(c=>c.toLowerCase()===name.toLowerCase())||name;
}
