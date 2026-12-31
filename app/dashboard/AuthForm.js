
import {useText} from '../../components/Language';
import VendorProof,{accountRequest} from '../../components/VendorProof';
import VendorFields from '../../components/VendorFields';
import { useState } from 'react';
import styles from './AuthForm.module.css';

export default function AuthForm({ onSuccess, initialRegister = false, shopping = false }) {
  const tr=useText();
  const [role,setRole] = useState(()=> !shopping && typeof window!=='undefined' && new URLSearchParams(window.location.search).get('role')==='vendor' ? 'vendor' : 'customer');
  const [register, setRegister] = useState(initialRegister);
  const [ageRequired,requireAge]=useState(false);
  const [otp,needOtp]=useState(false);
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
        ...await accountRequest({...fields,register})
      });
      if (!response.ok) {
        const data = await response.json().catch(()=>({}));
        if(data.ageRequired)requireAge(true);
        if(data.otpRequired)needOtp(true);
        setError(data.error || 'Account service unavailable. Please try again.');
        return;
      }
      const result = await response.json();
      if(!shopping&&result.role==='admin'){location.replace('/admin');return;}
      if(register)sessionStorage.removeItem('reyalo.ref');
      await onSuccess(result);
    } catch (err) {
      setError(err.message?.startsWith('Choose ')?err.message:'Could not connect. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return <section className={styles.card} data-register={register}>
    <h1>{register ? tr('Create Account') : tr('Login')}</h1>
    <form onSubmit={submit}>
      {register?<>

        <label>{tr("Full name")}<input name="name" autoComplete="name" required maxLength={80}/></label>
        {!shopping&&<label>{tr("Account type")}
          <select name="role" value={role} onChange={e=>setRole(e.target.value)}>
            <option value="customer">{tr("Customer")}</option>
            <option value="vendor">{tr("Vendor")}</option>
          </select>
        </label>}
        <label>{tr("Mobile number")}<input name="phone" type="tel" autoComplete="tel" placeholder={tr("10-digit mobile number")} required/></label>
        <label>{tr("Email address")}{role==='customer'?tr(' (optional)'):''}<input name="email" type="email" autoComplete="email" required={role==='vendor'}/></label>
      </>:<label>{tr("Mobile number or email")}<input name="identifier" autoComplete="username" autoCapitalize="none" required/></label>}
      <div className={styles.password}>
        <label htmlFor="auth-password">{tr("Password")}</label>
        <div className={styles.field}>
          <input key={String(register)} id="auth-password" name="password" type={visible ? 'text' : 'password'} required
            minLength={register ? 8 : undefined} autoComplete={register ? 'new-password' : 'current-password'} />
          <button type="button" aria-label={visible ? tr('Hide password') : tr('Show password')}
            onClick={() => setVisible(v => !v)}>
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/>
              <circle cx="12" cy="12" r="3"/>
              {visible && <path d="M3 3L21 21"/>}
            </svg>
          </button>
        </div>
        {register && <small>{tr("Use at least 8 characters.")}</small>}
      </div>
      {register&&role==='customer'&&<>
        <label>{tr("Referral code (optional)")}<input name="ref" defaultValue={typeof window==='undefined'?'':sessionStorage.getItem('reyalo.ref')||''} maxLength={14}/></label>
        <label className={styles.check}><input type="checkbox" name="adult"/> {tr("Join the referral preview (optional)")}</label>
      </>}
      {!register&&otp&&<label>{tr("Authenticator code")}<input name="otp" autoComplete="one-time-code" inputMode="numeric" required maxLength={6}/></label>}
      {register && role==='vendor' && <><VendorFields hidePhone/><VendorProof/></>}
      {(register||ageRequired)&&<label className={styles.check} key={register?'signup-age':'login-age'}>
        <input type="checkbox" name="confirmAge" required/>
        <span>{tr("I confirm that I am 18 years of age or older.")} <strong aria-hidden="true">*</strong></span>
      </label>}
      {register&&<small style={{gridColumn:'1/-1'}}>{role==='vendor'?tr('Your application goes to the Super Admin. Sign in to check progress. You can list products after approval.'):tr('Your customer account is ready to use immediately after signup.')}</small>}
      {error && <span role="alert">{tr(error)}</span>}
      <button type="submit" disabled={busy}>{busy ? tr('Please wait…') : register ? tr('Create Account') : tr('Login')}</button>
    </form>
    <div className={styles.switcher}>
      {register ? tr('Already have an account?') : tr("Don't have an account?")}
      <button type="button" disabled={busy} onClick={() => { setError(''); requireAge(false); needOtp(false); setVisible(false); setRegister(!register); if (!shopping) window.scrollTo(0, 0); }}>
        {register ? tr('Login') : tr('Create Account')}
      </button>
    </div>
  </section>;
}

