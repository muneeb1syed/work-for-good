import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useMe } from '../App.jsx';
import { Brand } from '../brand.jsx';
import { ChipPicker, ErrorNote, Reminder, kindLabel } from '../components.jsx';
import { REMINDERS, SKILL_SUGGESTIONS, INTEREST_SUGGESTIONS, MATCH_STYLES, ORG_KINDS, JOURNEY, MISSED_CHAT_LIMIT } from '../content.js';

const STEPS = ['Welcome', 'Your communities', 'About you', 'What you know', 'Coffee chats'];
const STEP_REMINDER = [REMINDERS[1], REMINDERS[6], REMINDERS[5], REMINDERS[4], REMINDERS[0]];
const thisYear = new Date().getFullYear();

export default function Onboarding() {
  const { me, refresh } = useMe();
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const [orgs, setOrgs] = useState([]);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: me.name || '',
    headline: me.headline || '',
    city: me.city || '',
    linkedin_url: me.linkedin_url || '',
    community_work: me.community_work || '',
    skills: me.skills || [],
    can_mentor: me.can_mentor || [],
    wants_to_learn: me.wants_to_learn || [],
    interests: me.interests || [],
    cadence: 'monthly',
    match_style: me.match_style || 'balanced',
    memberships: (() => {
      // Arrived from an organization's invite link? Start with that org.
      try {
        const inv = JSON.parse(localStorage.getItem('wfg_invite') || 'null');
        if (inv?.org_id) return [{ org_id: inv.org_id, org_name: inv.org_name, status: inv.status || 'current', role: '', since_year: '', until_year: '' }];
      } catch { /* ignore */ }
      return [];
    })(),
  });
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => { api('/orgs').then(setOrgs).catch(setError); }, []);

  const canNext = [
    form.name.trim().length > 1,
    true, // organizations are optional: you don't need to serve anywhere yet
    form.headline.trim() && form.interests.length > 0,
    form.skills.length + form.can_mentor.length + form.wants_to_learn.length > 0,
    true,
  ][step];

  const finish = async () => {
    setBusy(true); setError(null);
    try {
      await api('/me/onboard', { method: 'POST', body: form });
      localStorage.removeItem('wfg_invite');
      await refresh();
      nav('/home?welcome=1');
    } catch (e) { setError(e); setBusy(false); }
  };

  return (
    <div className="onboard">
      <div className="onboard-top">
        <Brand />
        <div className="progress">
          {STEPS.map((s, i) => <span key={s} className={i <= step ? 'on' : ''} title={s} />)}
        </div>
      </div>
      <div className="onboard-grid">
        <section className="card onboard-card">
          <p className="eyebrow">Step {step + 1} of {STEPS.length} · {STEPS[step]}</p>
          {step === 0 && (
            <>
              <h2>Assalamu alaikum{form.name ? `, ${form.name.split(' ')[0]}` : ''}.</h2>
              <p>
                Work for Good is for anyone who’s service-minded, whether you serve somewhere already or haven’t started
                yet. It starts with something small: a coffee chat with another member, about whatever you’re curious about.
              </p>
              <Journey />
              <p className="small muted">🌙 Once a year, the people you’ve met help keep you accountable through Ramadan.</p>
              <p>Three minutes of setup, then you get your first coffee-chat match.</p>
              <label>What should people call you?<input value={form.name} onChange={(e) => set('name', e.target.value)} /></label>
            </>
          )}
          {step === 1 && <OrgStep orgs={orgs} value={form.memberships} onChange={(v) => set('memberships', v)} />}
          {step === 2 && (
            <>
              <h2>Tell people who you are</h2>
              <label>Headline<input value={form.headline} onChange={(e) => set('headline', e.target.value)} placeholder="e.g. Nurse · YM Brooklyn sisters' halaqa lead" /></label>
              <label>City<input value={form.city} onChange={(e) => set('city', e.target.value)} placeholder="e.g. Hartford, CT" /></label>
              <label>LinkedIn <span className="muted">(optional)</span>
                <input value={form.linkedin_url} onChange={(e) => set('linkedin_url', e.target.value)} placeholder="linkedin.com/in/your-name" />
              </label>
              <h4>What would you like to talk about?</h4>
              <p className="muted small">Pick a few. Your matches see these, so they know where to start.</p>
              <ChipPicker value={form.interests} onChange={(v) => set('interests', v)} suggestions={INTEREST_SUGGESTIONS} />
              <label>Anything you’ve done in the community? <span className="muted">(optional)</span>
                <textarea rows={3} value={form.community_work} onChange={(e) => set('community_work', e.target.value)}
                  placeholder="e.g. Helped at our masjid’s Ramadan iftars, or nothing yet. That’s fine too." />
              </label>
            </>
          )}
          {step === 3 && (
            <>
              <h2>What you know, and what you’re curious about</h2>
              <p className="muted small">Everyone has something to learn and something to share. Add at least one.</p>
              <h4>Your skills</h4>
              <ChipPicker value={form.skills} onChange={(v) => set('skills', v)} suggestions={SKILL_SUGGESTIONS.slice(0, 16)} />
              <h4>I’m happy to talk about…</h4>
              <ChipPicker value={form.can_mentor} onChange={(v) => set('can_mentor', v)} suggestions={unique([...form.skills, ...SKILL_SUGGESTIONS.slice(0, 8)])} />
              <h4>I’m curious about…</h4>
              <ChipPicker value={form.wants_to_learn} onChange={(v) => set('wants_to_learn', v)} suggestions={unique(['Leadership', 'Fundraising', 'Public speaking', 'Career growth', ...SKILL_SUGGESTIONS.slice(0, 10)])} />
            </>
          )}
          {step === 4 && (
            <>
              <h2>How should we match you?</h2>
              <p>You’ll get one coffee-chat match a month. It’s the same match for both of you, so you each know who you’re meeting.</p>
              <h4>Who would you like to meet?</h4>
              <div className="style-grid">
                {MATCH_STYLES.map((s) => (
                  <button type="button" key={s.id} className={`style-opt ${form.match_style === s.id ? 'on' : ''}`} onClick={() => set('match_style', s.id)}>
                    <strong>{s.label}</strong><span>{s.desc}</span>
                  </button>
                ))}
              </div>
              <div className="card ramadan-mentor-card onboard-note">
                <strong>🌙 Coming up: your Ramadan accountability partner</strong>
                <p className="small">Before Ramadan you’ll pick one partner, set up to three goals together and check in weekly through the month. It’s a one-time program. You’ll find it on your home page.</p>
              </div>
              <div className="card house-rules">
                <h4>How matches work</h4>
                <ul className="small">
                  <li>One match a month. You and your match are paired with each other, so you both see the same match.</li>
                  <li>There’s no skipping or rerolling. Show up for the person you’re given.</li>
                  <li>Can’t make a chat? Press <strong>Can’t make it</strong> to let your match know. If you miss {MISSED_CHAT_LIMIT} of your monthly coffee chats without letting your match know, you’ll be removed from matching.</li>
                </ul>
              </div>
              <p className="muted small">You can change all of this later from your profile.</p>
            </>
          )}
          <ErrorNote error={error} />
          <div className="onboard-actions">
            {step > 0 ? <button className="btn ghost" onClick={() => setStep(step - 1)}>Back</button> : <span />}
            {step < STEPS.length - 1
              ? <button className="btn" disabled={!canNext} onClick={() => setStep(step + 1)}>{step === 1 && !form.memberships.length ? 'Skip for now' : 'Continue'}</button>
              : <button className="btn" disabled={busy} onClick={finish}>{busy ? 'Finding your first match…' : 'Find my first match'}</button>}
          </div>
        </section>
        <aside className="onboard-side">
          <Reminder r={STEP_REMINDER[step]} />
        </aside>
      </div>
    </div>
  );
}

// The path through the app: coffee chat, explore, then give back.
function Journey() {
  return (
    <ol className="journey" aria-label="How Work for Good works">
      {JOURNEY.map((s, i) => (
        <li key={s.title} className="journey-step">
          <span className="journey-icon" aria-hidden="true">{s.icon}</span>
          <div>
            <strong>{i + 1}. {s.title}</strong>
            <p className="small">{s.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

const unique = (xs) => [...new Map(xs.map((x) => [x.toLowerCase(), x])).values()];

function OrgStep({ orgs, value, onChange }) {
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const [newOrg, setNewOrg] = useState({ name: '', kind: 'sunday_school', city: '', state: '' });
  const results = useMemo(() => {
    const s = search.toLowerCase();
    const chosen = new Set(value.map((m) => m.org_id));
    return orgs.filter((o) => !chosen.has(o.id) && (!s || `${o.name} ${o.city || ''} ${o.network || ''}`.toLowerCase().includes(s))).slice(0, 8);
  }, [orgs, search, value]);
  const add = (entry) => onChange([...value, { status: 'current', role: '', since_year: '', until_year: '', ...entry }]);
  const update = (i, k, v) => onChange(value.map((m, j) => (j === i ? { ...m, [k]: v } : m)));
  const remove = (i) => onChange(value.filter((_, j) => j !== i));

  return (
    <>
      <h2>Are you part of any Muslim organizations?</h2>
      <p className="muted">Add a chapter, masjid, Sunday school, MSA or relief group you’re part of now or were part of before. It helps us match you with people who share it.</p>
      {value.length === 0 && <p className="notice small">Not involved anywhere yet? That’s fine, and it’s who Work for Good is for. Press <strong>Skip for now</strong>.</p>}
      {value.map((m, i) => (
        <div key={i} className="membership-edit">
          <div className="row between">
            <strong>{m.org_name || m.new_org?.name}</strong>
            <button type="button" className="link" onClick={() => remove(i)}>Remove</button>
          </div>
          <div className="seg small">
            <button type="button" className={m.status === 'current' ? 'on' : ''} onClick={() => update(i, 'status', 'current')}>I serve here now</button>
            <button type="button" className={m.status === 'alumni' ? 'on' : ''} onClick={() => update(i, 'status', 'alumni')}>I’m an alum</button>
          </div>
          <div className="row wrap">
            <input placeholder="Your role (e.g. 3rd-grade teacher)" value={m.role} onChange={(e) => update(i, 'role', e.target.value)} />
            <input className="year" type="number" placeholder="Since" min={1970} max={thisYear} value={m.since_year} onChange={(e) => update(i, 'since_year', e.target.value)} />
            {m.status === 'alumni' && <input className="year" type="number" placeholder="Until" min={1970} max={thisYear} value={m.until_year} onChange={(e) => update(i, 'until_year', e.target.value)} />}
          </div>
        </div>
      ))}
      {value.length < 4 && (
        <div className="org-search">
          <input placeholder="Search chapters, Sunday schools, MSAs…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <div className="org-results">
            {results.map((o) => (
              <button type="button" key={o.id} className="org-result" onClick={() => { add({ org_id: o.id, org_name: o.name }); setSearch(''); }}>
                <strong>{o.name}</strong>
                <span className="muted small">{kindLabel(o.kind)}{o.city ? ` · ${o.city}, ${o.state}` : ''} · {o.current_count + o.alumni_count} people</span>
              </button>
            ))}
          </div>
          {!adding ? (
            <button type="button" className="link" onClick={() => setAdding(true)}>Can’t find it? Add your organization</button>
          ) : (
            <div className="membership-edit">
              <input placeholder="Organization name" value={newOrg.name} onChange={(e) => setNewOrg({ ...newOrg, name: e.target.value })} />
              <div className="row wrap">
                <select value={newOrg.kind} onChange={(e) => setNewOrg({ ...newOrg, kind: e.target.value })}>
                  {Object.entries(ORG_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
                <input placeholder="City" value={newOrg.city} onChange={(e) => setNewOrg({ ...newOrg, city: e.target.value })} />
                <input className="year" placeholder="State" value={newOrg.state} onChange={(e) => setNewOrg({ ...newOrg, state: e.target.value })} />
              </div>
              <button type="button" className="btn ghost" disabled={!newOrg.name.trim()}
                onClick={() => { add({ new_org: newOrg, org_name: newOrg.name }); setAdding(false); setNewOrg({ name: '', kind: 'sunday_school', city: '', state: '' }); }}>
                Add organization
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
