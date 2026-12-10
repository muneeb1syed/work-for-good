import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { AffiliationBadges, Avatar, Chips, ErrorNote, Loading } from '../components.jsx';
import { useMe } from '../App.jsx';

export default function Person() {
  const { id } = useParams();
  const { me } = useMe();
  const nav = useNavigate();
  const [p, setP] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setP(null); api(`/people/${id}`).then(setP).catch(setError); }, [id]);
  if (error) return <ErrorNote error={error} />;
  if (!p) return <Loading />;
  if (p.id === me.id) { nav('/profile'); return null; }

  const open = p.chats.find((c) => c.status !== 'done');
  const doneCount = p.chats.filter((c) => c.status === 'done').length;
  const request = async () => {
    setBusy(true);
    try { await api('/matches/request', { method: 'POST', body: { user_id: p.id } }); nav('/chats'); }
    catch (e) { setError(e); setBusy(false); }
  };

  // Their unverified affiliations at organizations where my own affiliation is verified.
  const myVerified = new Set(me.memberships.filter((m) => m.verified_via).map((m) => m.org_id));
  const canVouch = p.memberships.filter((m) => !m.verified_via && myVerified.has(m.org_id));
  const vouch = async (orgId) => {
    setBusy(true);
    try { await api(`/orgs/${orgId}/verify/${p.id}`, { method: 'POST' }); setP(await api(`/people/${id}`)); }
    catch (e) { setError(e); }
    setBusy(false);
  };

  const learnFromThem = (p.can_mentor || []).filter((s) => (me.wants_to_learn || []).some((w) => w.toLowerCase() === s.toLowerCase()));
  const helpThem = (p.wants_to_learn || []).filter((s) => (me.can_mentor || []).some((w) => w.toLowerCase() === s.toLowerCase()));

  return (
    <div className="profile-page">
      <div className="card profile-hero">
        <Avatar name={p.name} size={84} />
        <div className="grow">
          <h1>{p.name}</h1>
          <p className="muted">{p.headline}{p.city ? ` · ${p.city}` : ''}</p>
          {p.linkedin_url && <a href={p.linkedin_url} target="_blank" rel="noreferrer">LinkedIn profile ↗</a>}
        </div>
        <div className="hero-actions">
          {open ? <Link className="btn" to="/chats">Chat in progress →</Link>
            : <button className="btn" disabled={busy} onClick={request}>☕ Ask for a coffee chat</button>}
          {doneCount > 0 && <span className="muted small">You’ve chatted {doneCount}×</span>}
        </div>
      </div>

      <div className="why"><span className="why-label">Why you two should meet</span><p>{p.reason}</p></div>

      <div className="two-col">
        <div className="card">
          <h4>Affiliations</h4>
          <AffiliationBadges memberships={p.memberships} />
          <ul className="role-list small">
            {p.memberships.filter((m) => m.role).map((m) => (
              <li key={m.id}>{m.role}, {m.org_name}{m.since_year ? ` (${m.since_year}${m.status === 'alumni' ? `–${m.until_year || ''}` : '–now'})` : ''}</li>
            ))}
          </ul>
          {canVouch.length > 0 && (
            <div className="vouch">
              {canVouch.map((m) => (
                <button key={m.org_id} className="btn ghost small" disabled={busy} onClick={() => vouch(m.org_id)}>
                  ✓ Verify {p.name.split(' ')[0]} at {m.org_name}
                </button>
              ))}
              <p className="muted small">You’re a verified member there, so you can vouch that {p.name.split(' ')[0]} really serves(d) with you.</p>
            </div>
          )}
          {p.community_work && <><h4>In the community</h4><p>{p.community_work}</p></>}
        </div>
        <div className="card">
          <h4>Happy to talk about</h4><Chips items={p.can_mentor} tone="green" highlight={learnFromThem} />
          <h4>Curious about</h4><Chips items={p.wants_to_learn} tone="amber" highlight={helpThem} />
          <h4>Skills</h4><Chips items={p.skills} />
          <h4>Cares about</h4><Chips items={p.interests} />
          {(learnFromThem.length > 0 || helpThem.length > 0) && <p className="muted small">Highlighted: where your goals line up.</p>}
        </div>
      </div>
    </div>
  );
}
