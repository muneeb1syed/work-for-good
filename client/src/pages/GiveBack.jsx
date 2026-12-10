import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useMe } from '../App.jsx';
import { ChipPicker, Chips, ErrorNote, Loading, Reminder, fmtAgo, kindLabel } from '../components.jsx';
import { REMINDERS, SKILL_SUGGESTIONS } from '../content.js';

export default function GiveBack() {
  const { me } = useMe();
  const [needs, setNeeds] = useState(null);
  const [error, setError] = useState(null);
  const [posting, setPosting] = useState(false);
  const load = () => api('/needs').then(setNeeds).catch(setError);
  useEffect(() => { load(); }, []);

  const toggle = async (n) => {
    const r = await api(`/needs/${n.id}/interest`, { method: 'POST' });
    setNeeds(needs.map((x) => (x.id === n.id ? { ...x, i_am_interested: r.interested, interested_count: x.interested_count + (r.interested ? 1 : -1) } : x)));
  };

  return (
    <div>
      <h1>Give back</h1>
      <p className="muted">Organizations post roles and projects they need help with. Raise your hand and they can reach you. Needs that match your skills come first.</p>
      <Reminder r={REMINDERS[2]} compact />
      <div className="row between">
        <h3 className="section-title">Open needs</h3>
        {!posting && <button className="btn small" onClick={() => setPosting(true)}>+ Post a need for your org</button>}
      </div>
      {posting && <PostNeed me={me} onDone={() => { setPosting(false); load(); }} />}
      <ErrorNote error={error} />
      {!needs ? <Loading /> : needs.map((n) => (
        <div key={n.id} className={`card need ${n.matching_skills.length ? 'fits' : ''}`}>
          <div className="row between">
            <div>
              {n.matching_skills.length > 0 && <span className="tag fit">Fits your skills</span>}
              {n.my_org && <span className="tag current">Your org</span>}
              <h3>{n.title}</h3>
              <Link to={`/orgs/${n.org_id}`} className="muted small">{n.org_name} · {kindLabel(n.org_kind)}{n.org_city ? ` · ${n.org_city}, ${n.org_state}` : ''}</Link>
            </div>
            <span className="tag">{n.commitment}</span>
          </div>
          <p>{n.description}</p>
          <Chips items={n.skills} highlight={n.matching_skills} />
          <div className="row between">
            <span className="muted small">{n.interested_count} interested · posted {fmtAgo(n.created_at)}</span>
            <button className={`btn small ${n.i_am_interested ? 'ghost' : ''}`} onClick={() => toggle(n)}>
              {n.i_am_interested ? '✓ You raised your hand' : '🤲 I can help'}
            </button>
          </div>
          {n.i_am_interested && !n.my_org && (
            <p className="notice small">{n.org_name}’s members can now see that you raised your hand, along with your email, so they can reach out.</p>
          )}
          {n.my_org && (
            <div className="helpers">
              <h5>Who raised a hand {n.helpers?.length ? `(${n.helpers.length})` : ''}</h5>
              {!n.helpers?.length && <p className="muted small">No one yet. You’re seeing this because you’re part of {n.org_name}.</p>}
              {n.helpers?.map((h) => (
                <div key={h.id} className="helper small">
                  <Link to={`/people/${h.id}`}><strong>{h.name}</strong></Link>{h.headline ? ` · ${h.headline}` : ''}
                  {' · '}{h.email ? <a href={`mailto:${h.email}?subject=${encodeURIComponent(n.title)}`}>{h.email}</a> : <span className="muted">sample member</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function PostNeed({ me, onDone }) {
  const [f, setF] = useState({ org_id: me.memberships[0]?.org_id || '', title: '', description: '', skills: [], commitment: 'one-off' });
  const [error, setError] = useState(null);
  const submit = async () => {
    try { await api('/needs', { method: 'POST', body: f }); onDone(); } catch (e) { setError(e); }
  };
  if (!me.memberships.length) return <div className="card">Join an organization first to post its needs.</div>;
  return (
    <div className="card inline-form">
      <label>Organization
        <select value={f.org_id} onChange={(e) => setF({ ...f, org_id: e.target.value })}>
          {me.memberships.map((m) => <option key={m.org_id} value={m.org_id}>{m.org_name}</option>)}
        </select>
      </label>
      <label>What do you need?<input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. 4 volunteers to run the kids' corner at our Eid party" /></label>
      <label>Details<textarea rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></label>
      <div className="seg small">
        {['one-off', 'event', 'ongoing'].map((c) => <button key={c} className={f.commitment === c ? 'on' : ''} onClick={() => setF({ ...f, commitment: c })}>{c}</button>)}
      </div>
      <h5>Skills that help</h5>
      <ChipPicker value={f.skills} onChange={(v) => setF({ ...f, skills: v })} suggestions={SKILL_SUGGESTIONS.slice(0, 12)} />
      <ErrorNote error={error} />
      <div className="row"><button className="btn" disabled={!f.title.trim()} onClick={submit}>Post need</button><button className="btn ghost" onClick={onDone}>Cancel</button></div>
    </div>
  );
}
