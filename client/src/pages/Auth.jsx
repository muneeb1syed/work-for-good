import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useMe } from '../App.jsx';
import { ErrorNote } from '../components.jsx';

function AuthForm({ mode }) {
  const { refresh } = useMe();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      await api(`/auth/${mode}`, { method: 'POST', body: form });
      await refresh();
      nav('/');
    } catch (err) { setError(err); setBusy(false); }
  };
  const demo = async () => {
    await api('/auth/demo', { method: 'POST' });
    await refresh();
    nav('/home');
  };
  return (
    <div className="auth-wrap">
      <Link to="/" className="brand"><span className="brand-mark">☕</span> Work for Good</Link>
      <form className="card auth-card" onSubmit={submit}>
        <h2>{mode === 'signup' ? 'Join the network' : 'Welcome back'}</h2>
        {mode === 'signup' && (
          <label>Your name<input value={form.name} onChange={set('name')} required autoComplete="name" /></label>
        )}
        <label>Email<input type="email" value={form.email} onChange={set('email')} required autoComplete="email" /></label>
        <label>Password<input type="password" value={form.password} onChange={set('password')} required minLength={mode === 'signup' ? 8 : 1}
          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} /></label>
        <ErrorNote error={error} />
        <button className="btn big" disabled={busy}>{busy ? 'One moment…' : mode === 'signup' ? 'Create account' : 'Log in'}</button>
        <p className="muted small center">
          {mode === 'signup' ? <>Already have an account? <Link to="/login">Log in</Link></> : <>New here? <Link to="/signup">Create an account</Link></>}
        </p>
        <hr />
        <button type="button" className="btn ghost" onClick={demo}>Just looking? Try the demo</button>
      </form>
    </div>
  );
}

export const Login = () => <AuthForm mode="login" />;
export const Signup = () => <AuthForm mode="signup" />;
