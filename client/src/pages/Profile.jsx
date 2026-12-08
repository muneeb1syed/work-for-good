import { useState } from 'react';
import { api } from '../api.js';
import { useMe } from '../App.jsx';
import { Avatar, ChipPicker, ErrorNote, OrgLine } from '../components.jsx';
import { CADENCES, INTEREST_SUGGESTIONS, MATCH_STYLES, SKILL_SUGGESTIONS } from '../content.js';

export default function Profile() {
  const { me, refresh } = useMe();
  const [f, setF] = useState(() => ({
    name: me.name, headline: me.headline || '', city: me.city || '', linkedin_url: me.linkedin_url || '',
    community_work: me.community_work || '', skills: me.skills, can_mentor: me.can_mentor, wants_to_learn: me.wants_to_learn,
    interests: me.interests, cadence: me.cadence, match_style: me.match_style, ramadan_goal: me.ramadan_goal,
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
          <h4>Where you serve</h4>
          {me.memberships.map((m) => <OrgLine key={m.id} m={m} />)}
          <p className="muted small">Add more from any organization’s page.</p>
        </div>
        <div className="card inline-form">
          <h4>Coffee chats</h4>
          <div className="seg small">
            {CADENCES.map((c) => <button key={c.id} className={f.cadence === c.id ? 'on' : ''} onClick={() => set('cadence', c.id)}>{c.label}</button>)}
          </div>
          <select value={f.match_style} onChange={(e) => set('match_style', e.target.value)}>
            {MATCH_STYLES.map((s) => <option key={s.id} value={s.id}>{s.label}: {s.desc}</option>)}
          </select>
          <label>30-day goal: {f.ramadan_goal} chats<input type="range" min={1} max={12} value={f.ramadan_goal} onChange={(e) => set('ramadan_goal', +e.target.value)} /></label>
          <h4>Skills</h4><ChipPicker value={f.skills} onChange={(v) => set('skills', v)} suggestions={SKILL_SUGGESTIONS.slice(0, 12)} />
          <h4>Can mentor in</h4><ChipPicker value={f.can_mentor} onChange={(v) => set('can_mentor', v)} suggestions={[]} />
          <h4>Want to learn</h4><ChipPicker value={f.wants_to_learn} onChange={(v) => set('wants_to_learn', v)} suggestions={[]} />
          <h4>Cares about</h4><ChipPicker value={f.interests} onChange={(v) => set('interests', v)} suggestions={INTEREST_SUGGESTIONS.slice(0, 8)} />
        </div>
      </div>
      <ErrorNote error={error} />
      <div className="sticky-save">
        <button className="btn big" onClick={save}>{saved ? 'Saved ✓' : 'Save changes'}</button>
      </div>
    </div>
  );
}
