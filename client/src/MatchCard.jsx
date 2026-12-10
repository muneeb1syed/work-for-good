import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from './api.js';
import { Avatar, Chips, ErrorNote, OrgLine, fmtWhen, fmtAgo } from './components.jsx';

const STATUS = {
  suggested: 'Suggested',
  accepted: 'Accepted, pick a time',
  scheduled: 'Scheduled',
  done: 'Done',
};

// One coffee chat: the person, why you were matched, and the next action.
// A suggested monthly match can only be accepted: there is no skip or swap.
// The one thing you can turn down is a direct request someone sent you.
export default function MatchCard({ match, onChange, featured }) {
  const [mode, setMode] = useState(null); // schedule | done | cant
  const [cantNote, setCantNote] = useState('');
  const [when, setWhen] = useState(defaultWhen());
  const [link, setLink] = useState(match.meeting_link || '');
  const [reflection, setReflection] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const p = match.other;

  const act = async (path, body) => {
    setBusy(true); setError(null);
    try {
      const m = await api(`/matches/${match.id}/${path}`, { method: 'POST', body });
      setMode(null);
      onChange?.(m);
    } catch (e) { setError(e); }
    setBusy(false);
  };

  const incoming = match.source === 'request' && !match.initiated_by_me && match.status === 'suggested';
  const myReflection = match.reflections?.find((r) => r.author !== p.name);

  return (
    <div className={`card match-card ${featured ? 'featured' : ''} status-${match.status}`}>
      {featured && <p className="eyebrow">Your coffee chat {featured}</p>}
      {incoming && <p className="eyebrow">{p.name.split(' ')[0]} asked to chat with you</p>}
      <div className="match-head">
        <Avatar name={p.name} size={featured ? 64 : 48} />
        <div className="grow">
          <Link to={`/people/${p.id}`} className="person-name big">{p.name}</Link>
          <div className="muted">{p.headline}{p.city ? ` · ${p.city}` : ''}</div>
          {!featured && <span className={`status-pill ${match.status}`}>{STATUS[match.status]}</span>}
        </div>
        {p.linkedin_url && <a className="btn ghost small" href={p.linkedin_url} target="_blank" rel="noreferrer">LinkedIn ↗</a>}
      </div>

      {match.reason && (
        <div className="why">
          <span className="why-label">Why you two should meet{match.reason_ai && <span className="ai-tag" title="Written by Claude from both profiles">✨ AI</span>}</span>
          <p>{match.reason}</p>
        </div>
      )}

      {featured && (
        <>
          {(p.memberships || []).map((m) => <OrgLine key={m.id} m={m} />)}
          {p.community_work && <p className="quote">{p.community_work}</p>}
          <div className="two-col">
            {p.can_mentor?.length > 0 && <div><h5>Happy to talk about</h5><Chips items={p.can_mentor} tone="green" /></div>}
            {p.wants_to_learn?.length > 0 && <div><h5>Curious about</h5><Chips items={p.wants_to_learn} tone="amber" /></div>}
          </div>
        </>
      )}

      {match.contact && match.status !== 'done' && (
        <div className="contact-row small">
          {match.contact.email
            ? <>✉️ Reach {p.name.split(' ')[0]} at <a href={`mailto:${match.contact.email}?subject=${encodeURIComponent('Our Work for Good coffee chat')}`}>{match.contact.email}</a> to pick a time.</>
            : <span className="muted">✉️ {p.name.split(' ')[0]} is a sample member, so there’s no real inbox. With a real match you’d see their email here.</span>}
        </div>
      )}
      {match.cant_make_it && match.status !== 'done' && (
        <p className="notice small">
          {match.cant_make_it.by_me
            ? <>You let {p.name.split(' ')[0]} know you can’t make it. Pick a new time when you can.</>
            : <>{p.name.split(' ')[0]} can’t make it this time{match.cant_make_it.note ? `: “${match.cant_make_it.note}”` : '.'} Pick a new time together.</>}
        </p>
      )}

      {match.status === 'scheduled' && (
        <div className="scheduled">
          📅 <strong>{fmtWhen(match.scheduled_at)}</strong>
          {match.meeting_link && <> · <a href={match.meeting_link} target="_blank" rel="noreferrer">Join link</a></>}
          {' · '}<a href={`/api/matches/${match.id}/ics`}>Add to calendar</a>
        </div>
      )}
      {match.status === 'done' && (
        <div className="scheduled done">✅ Chatted {fmtAgo(match.completed_at)}</div>
      )}
      {myReflection && <p className="reflection">“{myReflection.body}”</p>}

      <ErrorNote error={error} />

      {mode === 'schedule' && (
        <div className="inline-form">
          <label>When?<input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} /></label>
          <label>Video or meeting link <span className="muted">(optional)</span><input value={link} onChange={(e) => setLink(e.target.value)} placeholder="meet.google.com/… or a café address" /></label>
          <div className="row">
            <button className="btn" disabled={busy} onClick={() => act('schedule', { scheduled_at: new Date(when).toISOString(), meeting_link: link })}>Save time</button>
            <button className="btn ghost" onClick={() => setMode(null)}>Cancel</button>
          </div>
        </div>
      )}
      {mode === 'done' && (
        <div className="inline-form">
          <label>One thing you took away <span className="muted">(only you and {p.name.split(' ')[0]} see this)</span>
            <textarea rows={3} value={reflection} onChange={(e) => setReflection(e.target.value)} placeholder="e.g. She shared how her chapter recruits iftar volunteers. Trying it next month." />
          </label>
          <div className="row">
            <button className="btn" disabled={busy} onClick={() => act('done', { reflection })}>Mark as done</button>
            <button className="btn ghost" onClick={() => setMode(null)}>Cancel</button>
          </div>
        </div>
      )}

      {mode === 'cant' && (
        <div className="inline-form">
          <label>Let {p.name.split(' ')[0]} know <span className="muted">(optional note)</span>
            <textarea rows={2} value={cantNote} onChange={(e) => setCantNote(e.target.value)} maxLength={500} placeholder="e.g. Traveling for work this week. Can we do the 20th instead?" />
          </label>
          <p className="muted small">Letting your match know means this doesn’t count as a missed chat.</p>
          <div className="row">
            <button className="btn" disabled={busy} onClick={() => act('cant-make-it', { note: cantNote })}>Send</button>
            <button className="btn ghost" onClick={() => setMode(null)}>Cancel</button>
          </div>
        </div>
      )}

      {!mode && (
        <div className="row actions">
          {match.status === 'suggested' && (
            <>
              <button className="btn" disabled={busy} onClick={() => act('accept')}>{incoming ? 'Accept' : 'I’m in, let’s chat'}</button>
              {incoming && <button className="btn ghost" disabled={busy} onClick={() => act('decline')}>Not now</button>}
            </>
          )}
          {match.status === 'accepted' && (
            <>
              <button className="btn" onClick={() => setMode('schedule')}>Pick a time</button>
              <button className="btn ghost" onClick={() => setMode('done')}>We already chatted</button>
            </>
          )}
          {match.status === 'scheduled' && (
            <>
              <button className="btn" onClick={() => setMode('done')}>We chatted ✓</button>
              <button className="btn ghost" onClick={() => setMode('schedule')}>Reschedule</button>
            </>
          )}
          {!incoming && match.status !== 'done' && !match.cant_make_it?.by_me && (
            <button className="btn ghost small" onClick={() => setMode('cant')}>Can’t make it</button>
          )}
        </div>
      )}
    </div>
  );
}

function defaultWhen() {
  const d = new Date(Date.now() + 2 * 86400000);
  d.setHours(19, 30, 0, 0);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
