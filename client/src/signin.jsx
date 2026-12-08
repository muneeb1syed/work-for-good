import { useEffect, useRef, useState } from 'react';
import { api } from './api.js';

// Server-side switches: which sign-in providers are set up, and whether AI reasons are on.
let configPromise = null;
export function useConfig() {
  const [config, setConfig] = useState(null);
  useEffect(() => {
    configPromise ||= api('/config').catch(() => ({ google_client_id: null, linkedin: false, ai: false }));
    configPromise.then(setConfig);
  }, []);
  return config;
}

let gsiPromise = null;
function loadGoogle() {
  gsiPromise ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => resolve(window.google);
    s.onerror = reject;
    document.head.appendChild(s);
  });
  return gsiPromise;
}

// "Sign in with Google" from Google Identity Services. With link=true it adds the
// Google account (for example a work account) to the signed-in profile.
export function GoogleButton({ clientId, link = false, text = 'continue_with', onDone, onError }) {
  const el = useRef(null);
  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;
    loadGoogle().then((google) => {
      if (cancelled || !el.current) return;
      google.accounts.id.initialize({
        client_id: clientId,
        callback: async ({ credential }) => {
          try { onDone?.(await api('/auth/google', { method: 'POST', body: { credential, link } })); }
          catch (e) { onError?.(e); }
        },
      });
      google.accounts.id.renderButton(el.current, { theme: 'outline', size: 'large', text, shape: 'pill', width: 300 });
    }).catch(() => onError?.(new Error('Could not load Google sign-in')));
    return () => { cancelled = true; };
  }, [clientId, link]);
  if (!clientId) return null;
  return <div ref={el} className="google-btn" />;
}

export function LinkedInButton({ link = false, label }) {
  return (
    <a className="btn ghost linkedin-btn" href={`/api/auth/linkedin/start${link ? '?link=1' : ''}`}>
      <span className="li-mark">in</span> {label || 'Continue with LinkedIn'}
    </a>
  );
}
