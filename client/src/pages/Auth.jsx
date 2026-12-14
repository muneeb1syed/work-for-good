import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useMe } from '../App.jsx';
import { ErrorNote } from '../components.jsx';
import { Brand } from '../brand.jsx';
import { GoogleButton, LinkedInButton, useConfig } from '../signin.jsx';

// Sign-in: a personal Google account first (it stays yours if you change jobs or
// chapters). LinkedIn or a work login can be added later from your profile.
// Email and password remain as a fallback, and the demo is one click.
function AuthForm({ mode }) {
  const { refresh } = useMe();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const config = useConfig();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [showEmail, setShowEmail] = useState(false);
  const [error, setError] = useState(params.get('error') === 'linkedin' ? new Error('LinkedIn sign-in didn’t finish. Try again.') : null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const hasSocial = !!(config?.google_client_id || config?.linkedin);
  const emailOpen = showEmail || (config && !hasSocial);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      await api(`/auth/${mode}`, { method: 'POST', body: form });
      await refresh();
      nav('/');
    } catch (err) { setError(err); setBusy(false); }
  };
  const signedIn = async (out) => { await refresh(); nav(out?.new ? '/welcome' : '/'); };
  const demo = async () => {
    setBusy(true);
    sessionStorage.setItem('wfg_guided_demo', '1');
    await api('/auth/demo', { method: 'POST', body: { guided: true } });
    await refresh();
    nav('/welcome');
  };

  return (
    <div className="auth-wrap">
      <Link to="/" className="auth-brand"><Brand /></Link>
      <div className="card auth-card">
        <h2>{mode === 'signup' ? 'Join the network' : 'Welcome back'}</h2>

        {config?.google_client_id && (
          <div className="signin-primary">
            <GoogleButton clientId={config.google_client_id} text={mode === 'signup' ? 'signup_with' : 'continue_with'}
              onDone={signedIn} onError={setError} />
            <p className="muted small">We suggest your <strong>personal</strong> Google account, so your profile stays with you
              if you change jobs or chapters. You can add LinkedIn or a work login later to verify where you serve.</p>
          </div>
        )}
        {config?.linkedin && <LinkedInButton />}

        {hasSocial && !showEmail && (
          <button type="button" className="link-btn small" onClick={() => setShowEmail(true)}>Use email and password instead</button>
        )}

        {emailOpen && (
          <form onSubmit={submit} className="email-form">
            {hasSocial && <div className="or"><span>or with email</span></div>}
            {mode === 'signup' && (
              <label>Your name<input value={form.name} onChange={set('name')} required autoComplete="name" /></label>
            )}
            <label>Email<input type="email" value={form.email} onChange={set('email')} required autoComplete="email" /></label>
            <label>Password<input type="password" value={form.password} onChange={set('password')} required minLength={mode === 'signup' ? 8 : 1}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} /></label>
            <button className="btn big full" disabled={busy}>{busy ? 'One moment…' : mode === 'signup' ? 'Create account' : 'Log in'}</button>
          </form>
        )}
        <ErrorNote error={error} />

        <p className="muted small center">
          {mode === 'signup' ? <>Already have an account? <Link to="/login">Log in</Link></> : <>New here? <Link to="/signup">Create an account</Link></>}
        </p>
        <div className="demo-box">
          <strong>Judging or just looking?</strong>
          <p className="small muted">Walk through signing up as Sara, a Hartford Muslim Youth volunteer. We fill in her answers as you go, then you land in her private copy of the app. Nothing to sign up for.</p>
          <button type="button" className="btn gold full" disabled={busy} onClick={demo}>Try the demo</button>
        </div>
      </div>
    </div>
  );
}

export const Login = () => <AuthForm mode="login" />;
export const Signup = () => <AuthForm mode="signup" />;
