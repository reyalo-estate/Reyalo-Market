import {releaseExpired} from '../lib/reservations';
import { db } from '../lib/server';
import { listings } from '../lib/listings';
import Catalog from './Catalog';

function first(value) {
  return (Array.isArray(value) ? value[0] : value) || '';
}

export default async function Home({ searchParams }) {
  const q = first(searchParams.q);
  const view = first(searchParams.view);
  const category = first(searchParams.category) || 'All';
  await db();
  await releaseExpired();
  const products = JSON.parse(JSON.stringify(await listings()));
  return <Catalog all={products} initialFilter={first(searchParams.filter)} key={JSON.stringify([q, view, category])} q={q} view={view} category={category} />;
}


