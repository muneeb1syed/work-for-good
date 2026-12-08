import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ORG_KINDS } from './content.js';

const COLORS = ['#1f4e5f', '#7a4b2a', '#3b5d3a', '#5b3a6b', '#8a5a00', '#2f4b7c', '#7c2f3d'];

export function Avatar({ name = '?', size = 44 }) {
  const initials = name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  const color = COLORS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
  return (
    <div className="avatar" style={{ width: size, height: size, background: color, fontSize: size * 0.38 }}>
      {initials}
    </div>
  );
}

export function Reminder({ r, compact }) {
  if (!r) return null;
  return (
    <figure className={`reminder ${compact ? 'compact' : ''}`}>
      <span className="reminder-mark">☾</span>
      <blockquote>“{r.text}”</blockquote>
      <figcaption>{r.source}</figcaption>
      {r.note && !compact && <p className="reminder-note">{r.note}</p>}
    </figure>
  );
}

export function Chips({ items = [], tone, highlight = [] }) {
  const hl = new Set(highlight.map((s) => s.toLowerCase()));
  return (
    <div className="chips">
      {items.map((s) => (
        <span key={s} className={`chip ${tone || ''} ${hl.has(s.toLowerCase()) ? 'hl' : ''}`}>{s}</span>
      ))}
    </div>
  );
}

export function ChipPicker({ value = [], onChange, suggestions = [], placeholder = 'Add your own…' }) {
  const [draft, setDraft] = useState('');
  const set = new Set(value.map((v) => v.toLowerCase()));
  const toggle = (s) =>
    set.has(s.toLowerCase()) ? onChange(value.filter((v) => v.toLowerCase() !== s.toLowerCase())) : onChange([...value, s]);
  const add = () => {
    const s = draft.trim();
    if (s && !set.has(s.toLowerCase())) onChange([...value, s]);
    setDraft('');
  };
  const extra = value.filter((v) => !suggestions.some((s) => s.toLowerCase() === v.toLowerCase()));
  return (
    <div className="chip-picker">
      <div className="chips">
        {[...suggestions, ...extra].map((s) => (
          <button type="button" key={s} className={`chip selectable ${set.has(s.toLowerCase()) ? 'on' : ''}`} onClick={() => toggle(s)}>
            {set.has(s.toLowerCase()) ? '✓ ' : '+ '}{s}
          </button>
        ))}
      </div>
      <div className="row">
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={placeholder}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} />
        <button type="button" className="btn ghost" onClick={add}>Add</button>
      </div>
    </div>
  );
}

export function OrgLine({ m, link = true }) {
  const label = (
    <>
      {m.role ? `${m.role}, ` : ''}<strong>{m.org_name}</strong>
      {m.status === 'alumni' ? <span className="tag alumni">Alum{m.since_year ? ` ${m.since_year}–${m.until_year || ''}` : ''}</span> : <span className="tag current">Current</span>}
      {m.verified_via && <VerifiedMark m={m} />}
    </>
  );
  return <div className="org-line">{link ? <Link to={`/orgs/${m.org_id}`}>{label}</Link> : label}</div>;
}

export function VerifiedMark({ m }) {
  const how = m.verified_via === 'email' ? 'Verified by an email on the organization’s domain'
    : m.verified_via === 'founder' ? 'Added this organization to Work for Good'
    : m.verified_by_name ? `Verified by ${m.verified_by_name}` : 'Verified by a fellow member';
  return <span className="verified" title={how}>✓ Verified</span>;
}

// Affiliations as badges: one pill per organization, with Current/Alum and a Verified mark.
export function AffiliationBadges({ memberships = [], children }) {
  return (
    <div className="affiliations">
      {memberships.map((m) => (
        <Link key={m.id ?? m.org_id} to={`/orgs/${m.org_id}`} className={`aff-badge ${m.verified_via ? 'is-verified' : ''}`}
          title={[m.role, m.verified_via ? 'Verified' : 'Not verified yet'].filter(Boolean).join(' · ')}>
          <span className="aff-name">{m.org_name}</span>
          <span className={`aff-status ${m.status}`}>{m.status === 'alumni' ? 'Alum' : 'Current'}</span>
          {m.verified_via && <span className="aff-check" aria-label="Verified">✓</span>}
        </Link>
      ))}
      {children}
    </div>
  );
}

export function PersonCard({ p, children }) {
  return (
    <div className="card person-card">
      <div className="person-head">
        <Avatar name={p.name} />
        <div>
          <Link to={`/people/${p.id}`} className="person-name">{p.name}</Link>
          <div className="muted">{p.headline}{p.city ? ` · ${p.city}` : ''}</div>
        </div>
      </div>
      {(p.memberships || []).length > 0 && <AffiliationBadges memberships={p.memberships.slice(0, 3)} />}
      {children}
    </div>
  );
}

export const kindLabel = (k) => ORG_KINDS[k] || k;

export function fmtWhen(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export function fmtAgo(iso) {
  const days = Math.round((Date.now() - new Date(iso)) / 86400000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 14) return `${days} days ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function Loading() {
  return <div className="loading">Loading…</div>;
}

export function ErrorNote({ error }) {
  if (!error) return null;
  return <div className="error">{String(error.message || error)}</div>;
}
