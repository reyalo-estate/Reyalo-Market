import VendorFields from '../../components/VendorFields';
import { useState } from 'react';
import styles from './AuthForm.module.css';

export default function AuthForm({ onSuccess, initialRegister = false, shopping = false }) {
  const [role,setRole] = useState(()=> !shopping && typeof window!=='undefined' && new URLSearchParams(window.location.search).get('role')==='vendor' ? 'vendor' : 'customer');
  const [register, setRegister] = useState(initialRegister);
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const [challenge, setChallenge] = useState('');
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
        body: JSON.stringify(challenge ? { challenge, code: fields.code } : { ...fields, register })
      });
      if (!response.ok) {
        const data = await response.json();
        setError(data.error || 'Please try again.');
        return;
      }
      const result = await response.json();
      if (result.challenge) {
        setVisible(false);
        setChallenge(result.challenge);
        return;
      }
      await onSuccess(result);
    } catch {
      setError('Could not connect. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (challenge) return <section className={styles.card} data-register="false">
    <h1>Verify OTP</h1>
    <p>Enter the 6-digit code from the server terminal marked <strong>Reyalo OTP {challenge.slice(0, 6)}</strong>. It expires in 5 minutes.</p>
    <form key="otp" onSubmit={submit}>
      <label>One-time password
        <input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required autoFocus />
      </label>
      {error && <span role="alert">{error}</span>}
      <button type="submit" disabled={busy}>{busy ? 'Verifying…' : 'Verify & Create Account'}</button>
    </form>
    <div className={styles.switcher}>
      Need another code? Restart after 30 seconds.
      <button type="button" disabled={busy} onClick={() => { setChallenge(''); setError(''); }}>Back to registration</button>
    </div>
  </section>;

  return <section className={styles.card} data-register={register}>
    <h1>{register ? 'Create Account' : 'Login'}</h1>
    <form onSubmit={submit}>
      {register && <label>Full name<input name="name" autoComplete="name" required /></label>}
      <label>Email address<input name="email" type="email" autoComplete="email" required /></label>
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
      {register && !shopping && <label>Account type
        <select name="role" value={role} onChange={e=>setRole(e.target.value)}>
          <option value="customer">Customer</option>
          <option value="vendor">Vendor</option>
        </select>
      </label>}
      {register && role==='vendor' && <VendorFields/>}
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

