import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useMe } from '../App.jsx';
import { Brand } from '../brand.jsx';
import { ErrorNote, Loading, kindLabel } from '../components.jsx';

export const INVITE_KEY = 'wfg_invite';

// Landing page for an organization's invite link: /join/:code
export default function Join() {
  const { code } = useParams();
  const { me, refresh } = useMe();
  const nav = useNavigate();
  const [org, setOrg] = useState(null);
  const [error, setError] = useState(null);
  const [status, setStatus] = useState('current');

  useEffect(() => { api(`/invite/${code}`).then(setOrg).catch(setError); }, [code]);

  if (error) return <div className="auth-wrap"><ErrorNote error={error} /><Link to="/">Go to Work for Good</Link></div>;
  if (!org) return <Loading />;

  const joinNow = async () => {
    await api(`/orgs/${org.id}/join`, { method: 'POST', body: { status } });
    await refresh();
    nav(me.onboarded ? `/orgs/${org.id}` : '/welcome');
  };
  const signUp = () => {
    localStorage.setItem(INVITE_KEY, JSON.stringify({ code, org_id: org.id, org_name: org.name, status }));
    nav('/signup');
  };

  return (
    <div className="auth-wrap">
      <Link to="/" className="auth-brand"><Brand /></Link>
      <div className="card auth-card">
        <p className="eyebrow">You’re invited</p>
        <h2>Join the {org.name} network</h2>
        <p className="muted">{org.network ? `${org.network} · ` : ''}{kindLabel(org.kind)}{org.city ? ` · ${org.city}, ${org.state}` : ''}</p>
        <p>Meet the people who serve here now, the alumni who came before you, and people doing the same work in other cities, one coffee chat at a time.</p>
        <div className="seg small">
          <button className={status === 'current' ? 'on' : ''} onClick={() => setStatus('current')}>I serve here now</button>
          <button className={status === 'alumni' ? 'on' : ''} onClick={() => setStatus('alumni')}>I’m an alum</button>
        </div>
        {me ? (
          <button className="btn big" onClick={joinNow}>Add {org.name} to my profile</button>
        ) : (
          <>
            <button className="btn big" onClick={signUp}>Create my account</button>
            <p className="muted small center">Already have one? <Link to="/login" onClick={() => localStorage.setItem(INVITE_KEY, JSON.stringify({ code, org_id: org.id, org_name: org.name, status }))}>Log in</Link></p>
          </>
        )}
      </div>
    </div>
  );
}
