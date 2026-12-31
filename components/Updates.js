'use client';
import {useText} from './Language';

import { useState } from 'react';
import s from './Footer.module.css';

export default function Updates() {
  const tr=useText();
  const [status,setStatus] = useState('');
  async function subscribe(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setStatus('Saving…');
    try {
      const result = await fetch('/api/newsletter', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({email:form.elements.email.value})
      });
      if (!result.ok) throw new Error();
      form.reset();
      setStatus('Thanks for signing up!');
    } catch {
      setStatus('Could not sign up. Check your email and try again.');
    }
  }
  function share(prefix) {
    const home = window.location.origin + '/';
    const instagram = prefix.startsWith('https://www.instagram');
    if (instagram) navigator.clipboard?.writeText(home).catch(() => {});
    const destination = instagram ? prefix : prefix + encodeURIComponent(home);
    if (prefix.startsWith('mailto:')) window.location.href = destination;
    else window.open(destination, '_blank', 'noopener,noreferrer');
  }
  const links = [
    ['Open Instagram Direct and copy link', 'https://www.instagram.com/direct/inbox/', 'M8 2h8a6 6 0 0 1 6 6v8a6 6 0 0 1-6 6H8a6 6 0 0 1-6-6V8a6 6 0 0 1 6-6ZM16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0M17.5 6.5h.1', true],
    ['Share on Facebook', 'https://www.facebook.com/sharer/sharer.php?u=', 'M14 23V13h3.4l.6-4h-4V6.5C14 5.2 14.5 5 16 5h2V1.3A21 21 0 0 0 15 1c-3.4 0-5.5 2-5.5 5.5V9H6v4h3.5v10Z'],
    ['Share on X', 'https://twitter.com/intent/tweet?url=', 'M2 2h6.3l5.3 7.1L20 2h2l-7.5 8.4L22.8 22h-6.3l-5.8-7.9L3.6 22H1.4l8.3-9.2ZM5.2 3.6l12.1 16.8h2.3L7.5 3.6Z'],
    ['Share on LinkedIn', 'https://www.linkedin.com/sharing/share-offsite/?url=', 'M2 8h4v14H2zM4 1.5a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 1 0 0-4.8M9 8h4v2c3-4.5 9-3 9 3v9h-4v-8c0-4-5-4-5 0v8H9Z'],
    ['Share by email', 'mailto:?subject=Reyalo%20Market&body=', 'M2 4h20v16H2z M2 4l10 9L22 4', true],
  ];
  return <>
    <form onSubmit={subscribe}>
      <input name="email" type="email" required maxLength={254} placeholder={tr("Enter your email address")} aria-label={tr("Email address")}/>
      <button disabled={status === 'Saving…'} aria-label={tr("Subscribe")}><svg viewBox="0 0 24 24" fill="white" aria-hidden="true"><path d="M1 10 23 1l-6 22-6-7 8-11L8 14Z"/></svg></button>
    </form>
    <small role="status">{tr(status)}</small>
    <h3>{tr("Share Reyalo")}</h3>
    <div className={s.share}>
      {links.map(([label, prefix, path, outline]) => (
        <button key={label} type="button" aria-label={tr(label)} title={tr(label)} onClick={() => share(prefix)}>
          <svg width="22" height="22" aria-hidden="true" viewBox="0 0 24 24" strokeLinecap="round" fill={!outline ? 'currentColor' : 'none'}
            stroke={!outline ? 'none' : 'currentColor'} strokeWidth="2" strokeLinejoin="round" fillRule="evenodd">
            <path d={path} fill={outline ? "none" : "#fff"}/>
          </svg>
        </button>
      ))}
    </div>
  </>;
}


