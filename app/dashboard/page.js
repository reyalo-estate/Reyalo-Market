'use client';
import {useText} from '../../components/Language';

import { useEffect, useState } from 'react';
import Vendor from './Vendor';
import Customer from './Customer';
import AuthForm from './AuthForm';

async function get(url) {
  const response = await fetch(url, {cache:'no-store'});
  if (!response.ok) throw new Error('Could not load account data.');
  return response.json();
}

export default function Dashboard() {
  const tr=useText();
  const [account, setAccount] = useState(null);
  const [failed, setFailed] = useState(false);
  async function load() {
    setFailed(false);
    try {
      const {user} = await get('/api/auth');
      if (user?.role === 'admin') return location.replace('/admin');
      window.dispatchEvent(new CustomEvent('accountchange', {detail:user?.name || ''}));
      const [orders, products] = await Promise.all([
        user ? get('/api/orders') : [],
        user?.role === 'vendor' ? get('/api/products?manage') : []
      ]);
      setAccount({user, orders, products});
    } catch {
      setFailed(true);
    }
  }
  useEffect(() => { load(); }, []);
  if (failed) return <div className="box"><p role="alert">{tr("Could not load your account.")}</p><button onClick={load}>{tr("Try again")}</button></div>;
  if (!account) return <p>{tr("Loading…")}</p>;
  const {user, orders, products} = account;
  if (!user) return <AuthForm initialRegister={new URLSearchParams(location.search).get("register")==="1"} onSuccess={load}/>;
  if (user.role === 'customer') return <Customer key={user._id} user={user} orders={orders} refresh={load}/>;
  if (user.role === 'vendor') return <Vendor key={user._id} user={user} orders={orders} products={products} refresh={load}/>;
  return <p>{tr("Account unavailable.")}</p>;
}
