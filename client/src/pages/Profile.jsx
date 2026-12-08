import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useMe } from '../App.jsx';
import { AffiliationBadges, Avatar, ChipPicker, ErrorNote, OrgLine } from '../components.jsx';
import { GoogleButton, LinkedInButton } from '../signin.jsx';

const PROVIDER = { google: 'Google', linkedin: 'LinkedIn' };

// Ways to sign in, and adding LinkedIn or a work login later. A work login on an
// organization's email domain verifies that affiliation automatically.
function SignInMethods({ onVerified }) {
  const [d, setD] = useState(null);
  const [note, setNote] = useState(null);
  const [error, setError] = useState(null);
  const [params] = useSearchParams();
  const load = () => api('/me/logins').then(setD).catch(setError);
  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (params.get('linked') === 'linkedin') setNote('LinkedIn linked ✓');
    if (params.get('error') === 'linkedin') setError(new Error('LinkedIn didn’t finish linking. Try again.'));
  }, [params]);
  if (!d) return null;
  const linked = async (out) => {
    setNote(out.verified ? `Linked ✓ and ${out.verified} affiliation${out.verified > 1 ? 's' : ''} verified by your work email` : 'Linked ✓');
    await load(); onVerified?.();
  };
  const unlink = async (id) => {
    try { await api(`/me/logins/${id}`, { method: 'DELETE' }); load(); } catch (e) { setError(e); }
  };
  const has = (p) => d.logins.some((l) => l.provider === p);
  const anyProvider = d.config.google_client_id || d.config.linkedin;
  return (
    <div className="card">
      <h4>Sign-in and verification</h4>
      <ul className="login-list">
        {d.has_password && <li><span className="grow">Email and password</span></li>}
        {d.logins.map((l) => (
          <li key={l.id}>
            <span className="grow"><strong>{PROVIDER[l.provider] || l.provider}</strong> · {l.email || 'no email shared'}{' '}
              <span className="tag">{l.kind === 'work' ? 'Work' : 'Personal'}</span></span>
            <button className="btn ghost small" onClick={() => unlink(l.id)}>Remove</button>
          </li>
        ))}
      </ul>
      {anyProvider ? (
        <div className="login-actions">
          {d.config.google_client_id && (
            <>
              <span className="small">{has('google') ? 'Add another Google account, such as your work one:' : 'Add your Google account:'}</span>
              <GoogleButton clientId={d.config.google_client_id} link text="signin_with" onDone={linked} onError={setError} />
            </>
          )}
          {d.config.linkedin && !has('linkedin') && <LinkedInButton link label="Link LinkedIn" />}
        </div>
      ) : (
        <p className="muted small">Google and LinkedIn sign-in turn on once this server has their app keys (see the README).</p>
      )}
      <p className="muted small">Sign in with a work or organization email (for example @youngmuslims.com) and your matching affiliations are verified automatically.</p>
      {note && <p className="small ok">{note}</p>}
      <ErrorNote error={error} />
    </div>
  );
}
import { CADENCES, INTEREST_SUGGESTIONS, MATCH_STYLES, SKILL_SUGGESTIONS } from '../content.js';

export default function Profile() {
  const { me, refresh } = useMe();
  const [f, setF] = useState(() => ({
    name: me.name, headline: me.headline || '', city: me.city || '', linkedin_url: me.linkedin_url || '',
    community_work: me.community_work || '', skills: me.skills, can_mentor: me.can_mentor, wants_to_learn: me.wants_to_learn,
    interests: me.interests, cadence: me.cadence, match_style: me.match_style,
  }));
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(null);
  const set = (k, v) => { setSaved(false); setF({ ...f, [k]: v }); };
  const save = async () => {
    try { await api('/me', { method: 'PUT', body: f }); await refresh(); setSaved(true); } catch (e) { setError(e); }
  };

  return (
    <div className="profile-page">
      <div className="card profile-hero">
        <Avatar name={me.name} size={72} />
        <div className="grow"><h1>{me.name}</h1><p className="muted">{me.email}</p></div>
      </div>
      <div className="two-col">
        <div className="card inline-form">
          <h4>About you</h4>
          <label>Name<input value={f.name} onChange={(e) => set('name', e.target.value)} /></label>
          <label>Headline<input value={f.headline} onChange={(e) => set('headline', e.target.value)} /></label>
          <label>City<input value={f.city} onChange={(e) => set('city', e.target.value)} /></label>
          <label>LinkedIn<input value={f.linkedin_url} onChange={(e) => set('linkedin_url', e.target.value)} placeholder="linkedin.com/in/…" /></label>
          <label>In the community<textarea rows={4} value={f.community_work} onChange={(e) => set('community_work', e.target.value)} /></label>
          <h4>Affiliations</h4>
          <AffiliationBadges memberships={me.memberships} />
          {me.memberships.map((m) => <OrgLine key={m.id} m={m} />)}
          <p className="muted small">Add more from any organization’s page. An affiliation shows right away and gets a ✓ when a verified member vouches for you or you sign in with that organization’s email.</p>
        </div>
        <div className="card inline-form">
          <h4>Coffee chats</h4>
          <div className="seg small">
            {CADENCES.map((c) => <button key={c.id} className={f.cadence === c.id ? 'on' : ''} onClick={() => set('cadence', c.id)}>{c.label}</button>)}
          </div>
          <select value={f.match_style} onChange={(e) => set('match_style', e.target.value)}>
            {MATCH_STYLES.map((s) => <option key={s.id} value={s.id}>{s.label}: {s.desc}</option>)}
          </select>
          <h4>Skills</h4><ChipPicker value={f.skills} onChange={(v) => set('skills', v)} suggestions={SKILL_SUGGESTIONS.slice(0, 12)} />
          <h4>Can mentor in</h4><ChipPicker value={f.can_mentor} onChange={(v) => set('can_mentor', v)} suggestions={[]} />
          <h4>Want to learn</h4><ChipPicker value={f.wants_to_learn} onChange={(v) => set('wants_to_learn', v)} suggestions={[]} />
          <h4>Cares about</h4><ChipPicker value={f.interests} onChange={(v) => set('interests', v)} suggestions={INTEREST_SUGGESTIONS.slice(0, 8)} />
        </div>
      </div>
      <SignInMethods onVerified={refresh} />
      <ErrorNote error={error} />
      <div className="sticky-save">
        <button className="btn big" onClick={save}>{saved ? 'Saved ✓' : 'Save changes'}</button>
      </div>
    </div>
  );
}
