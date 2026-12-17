import VendorFields from '../../components/VendorFields';
import { useState } from 'react';
import styles from './AuthForm.module.css';

export default function AuthForm({ onSuccess, initialRegister = false, shopping = false }) {
  const [role,setRole] = useState(()=> !shopping && typeof window!=='undefined' && new URLSearchParams(window.location.search).get('role')==='vendor' ? 'vendor' : 'customer');
  const [register, setRegister] = useState(initialRegister);
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...fields, register })
      });
      if (!response.ok) {
        const data = await response.json().catch(()=>({}));
        setError(data.error || 'Account service unavailable. Please try again.');
        return;
      }
      const result = await response.json();
      if(!shopping&&result.role==='admin'){location.replace('/admin');return;}
      await onSuccess(result);
    } catch {
      setError('Could not connect. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return <section className={styles.card} data-register={register}>
    <h1>{register ? 'Create Account' : 'Login'}</h1>
    <form onSubmit={submit}>
      {register?<>

        <label>Full name<input name="name" autoComplete="name" required maxLength={80}/></label>
        {!shopping&&<label>Account type
          <select name="role" value={role} onChange={e=>setRole(e.target.value)}>
            <option value="customer">Customer</option>
            <option value="vendor">Vendor</option>
          </select>
        </label>}
        <label>Mobile number<input name="phone" type="tel" autoComplete="tel" placeholder="10-digit mobile number" required/></label>
        <label>Email address{role==='customer'?' (optional)':''}<input name="email" type="email" autoComplete="email" required={role==='vendor'}/></label>
      </>:<label>Mobile number or email<input name="identifier" autoComplete="username" autoCapitalize="none" required/></label>}
      <div className={styles.password}>
        <label htmlFor="auth-password">Password</label>
        <div className={styles.field}>
          <input key={String(register)} id="auth-password" name="password" type={visible ? 'text' : 'password'} required
            minLength={register ? 8 : undefined} autoComplete={register ? 'new-password' : 'current-password'} />
          <button type="button" aria-label={visible ? 'Hide password' : 'Show password'}
            onClick={() => setVisible(v => !v)}>
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/>
              <circle cx="12" cy="12" r="3"/>
              {visible && <path d="M3 3L21 21"/>}
            </svg>
          </button>
        </div>
        {register && <small>Use at least 8 characters.</small>}
      </div>
      {register && role==='vendor' && <VendorFields hidePhone/>}
      {register&&<small style={{gridColumn:'1/-1'}}>{role==='vendor'?'Your application goes to the Super Admin. Sign in to check progress. You can list products after approval.':'Your customer account is ready to use immediately after signup.'}</small>}
      {error && <span role="alert">{error}</span>}
      <button type="submit" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create Account' : 'Login'}</button>
    </form>
    <div className={styles.switcher}>
      {register ? 'Already have an account?' : "Don't have an account?"}
      <button type="button" disabled={busy} onClick={() => { setError(''); setVisible(false); setRegister(!register); if (!shopping) window.scrollTo(0, 0); }}>
        {register ? 'Login' : 'Create Account'}
      </button>
    </div>
  </section>;
}

