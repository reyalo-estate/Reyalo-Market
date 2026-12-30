import {track} from './analytics';
import {useEffect,useState} from 'react';

export function useShopping() {
  const [ready,setReady]=useState(false);
  const [wishlist,setWishlist]=useState([]);
  const [added,setAdded]=useState('');
  const [error,setError]=useState('');
  useEffect(()=>{
    function sync() {
      setWishlist(JSON.parse(localStorage.wishlist || '[]'));
      setReady(true);
      setAdded('');
      setError('');
    }
    sync();
    window.addEventListener('pageshow',sync);
    window.addEventListener('storage',sync);
    return ()=>{
      window.removeEventListener('pageshow',sync);
      window.removeEventListener('storage',sync);
    };
  },[]);
  function toggleWishlist(id) {
    const next=wishlist.includes(id)?wishlist.filter(x=>x!==id):[...wishlist,id];
    localStorage.wishlist=JSON.stringify(next);
    setWishlist(next);
  }
  const [pending,setPending]=useState(null);
  const [checking,setChecking]=useState(false);
  async function add(p,qty=1) {
    if(checking || pending)return;
    setChecking(true);
    let authenticated=false;
    try {
      const response=await fetch('/api/auth?summary=1',{cache:'no-store'});
      if(response.ok) authenticated=(await response.json()).authenticated;
    } catch {
      // Guest carts are available even if the session check fails.
    } finally {
      setChecking(false);
    }
    if(authenticated) commit(p,qty);
    else setPending({product:p,qty});
  }
  function finish(account) {
    if(account)window.dispatchEvent(new CustomEvent('accountchange',{detail:account.name || 'My Account'}));
    commit(pending.product,pending.qty);
    setPending(null);
  }
  function commit(p,qty) {
    const cart=JSON.parse(localStorage.cart || '[]');
    const item=cart.find(i=>i.id===p._id);
    if(!p.sample && (item?.qty || 0)+qty>p.stock) {
      setError('Only '+p.stock+' available. You already have '+(item?.qty || 0)+' in your cart.');
      return;
    }
    if(item) item.qty+=qty;
    else cart.push({id:p._id,name:p.name,price:p.price,qty});
    localStorage.cart=JSON.stringify(cart);
    window.dispatchEvent(new Event('cartchange'));
    setError('');
    if(!p.sample)track('add_to_cart',[{...p,qty}]);
    setAdded(p._id);
  }
  return {added,add,wishlist,ready,toggleWishlist,error,checking,dialog:pending && {...pending,finish,cancel:()=>setPending(null)}};
}


