import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { Avatar, Chips, ErrorNote, Loading, OrgLine, Reminder } from '../components.jsx';
import { REMINDERS, RAMADAN_FAQ } from '../content.js';

const GOAL_IDEAS = [
  'Read one juz of Quran every day',
  'Pray taraweeh at least 5 nights a week',
  'Volunteer at 2 community iftars',
  'Give a little sadaqah every day',
  'Memorize a new surah',
  'Check in on a younger volunteer',
];
const STATUS_LABEL = { on_track: 'On track', behind: 'Behind', done: 'Done ✓' };
const first = (n = '') => n.split(' ')[0];
const DAY = 86400000;

function weekLabel(w, startsAt) {
  if (w === 0) return 'Kickoff · before Ramadan';
  const s = new Date(new Date(startsAt).getTime() + (w - 1) * 7 * DAY);
  const e = new Date(s.getTime() + 6 * DAY);
  const f = (d) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return `Week ${w} · ${f(s)} – ${f(e)}`;
}

// Ramadan accountability partner: a one-time program. One partner, up to three
// goals, one check-in a week for the month. It doesn't repeat.
export default function Ramadan() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const load = () => api('/ramadan').then(setData).catch(setError);
  useEffect(() => { load(); }, []);

  if (error && !data) return <ErrorNote error={error} />;
  if (!data) return <Loading />;
  const { mine, mentoring, current_week } = data;
  const daysLeft = Math.ceil((new Date(data.starts_at).getTime() - Date.now()) / DAY);
  const over = current_week > data.weeks;

  return (
    <div className="ramadan-page">
      <p className="eyebrow">Ramadan {data.year} · one-time program</p>
      <h1>Your Ramadan accountability partner</h1>
      <p className="lede">
        Pick <strong>one</strong> partner for the month. Set up to three goals together, then check in once a week
        so someone is cheering you on and keeping you honest. When Ramadan ends, so does the program.
      </p>
      <div className="ramadan-when muted small">
        {current_week === 0 && daysLeft > 0 && <>Ramadan starts in about <strong>{daysLeft} days</strong> (expected 8 Feb 2027). Use the time before for your kickoff call.</>}
        {current_week >= 1 && !over && <>It’s <strong>week {current_week}</strong> of Ramadan.</>}
        {over && <>Ramadan {data.year} has ended. May Allah accept it from you.</>}
      </div>

      {mentoring.length > 0 && (
        <section>
          <h3 className="section-title">People who asked you to be their partner</h3>
          {mentoring.map((m) => <MentorSide key={m.id} m={m} data={data} onChange={load} />)}
        </section>
      )}

      <section>
        {mentoring.length > 0 && <h3 className="section-title">Your own partner</h3>}
        {!mine && !over && data.chats_done < data.unlock_after && (
          <div className="card empty">
            <h3>🔒 Unlocks after {data.unlock_after} coffee chats</h3>
            <p>You’ve had {data.chats_done} of {data.unlock_after}. Accountability works best with someone you already know, so you’ll choose your partner from the people you meet over coffee. Say yes to your monthly match, or <Link to="/network">ask someone for a chat</Link>.</p>
          </div>
        )}
        {!mine && !over && data.chats_done >= data.unlock_after && <Setup data={data} onDone={load} />}
        {!mine && over && <div className="card empty">You didn’t set up a partner this Ramadan. There’s always next year, in shā’ Allāh.</div>}
        {mine?.status === 'requested' && <Waiting m={mine} onChange={load} />}
        {mine?.status === 'active' && (
          <div className="card mentorship">
            <PersonHead p={mine.mentor} label="Your accountability partner for Ramadan" />
            <Goals goals={mine.goals} latest={latestStatus(mine)} />
            <Timeline m={mine} data={data} isMentee onChange={load} />
          </div>
        )}
      </section>

      <section className="faq">
        <h3 className="section-title">Questions</h3>
        {RAMADAN_FAQ.map((f) => (
          <details key={f.q} className="card faq-item">
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </section>

      <div className="card">
        <Reminder r={REMINDERS[5]} compact />
      </div>
    </div>
  );
}

function latestStatus(m) {
  const mine = m.checkins.filter((c) => c.author_id === m.mentee_id && c.goal_status?.length);
  return mine.length ? mine[mine.length - 1].goal_status : [];
}

function PersonHead({ p, label }) {
  return (
    <div className="match-head">
      <Avatar name={p.name} size={56} />
      <div className="grow">
        {label && <p className="eyebrow">{label}</p>}
        <Link to={`/people/${p.id}`} className="person-name big">{p.name}</Link>
        <div className="muted">{p.headline}{p.city ? ` · ${p.city}` : ''}</div>
      </div>
    </div>
  );
}

function Goals({ goals, latest = [] }) {
  return (
    <div className="ramadan-goals">
      <h5>Goals for the month</h5>
      <ol>
        {goals.map((g, i) => (
          <li key={g}>
            <span>{g}</span>
            {latest[i] && <span className={`goal-status ${latest[i]}`}>{STATUS_LABEL[latest[i]]}</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}

function Setup({ data, onDone }) {
  const [goals, setGoals] = useState(['', '', '']);
  const [pick, setPick] = useState(data.suggestions?.[0] || null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const filled = goals.map((g) => g.trim()).filter(Boolean);

  const addIdea = (idea) => {
    if (goals.includes(idea)) return;
    const i = goals.findIndex((g) => !g.trim());
    if (i >= 0) setGoals(goals.map((g, j) => (j === i ? idea : g)));
  };
  const submit = async () => {
    setBusy(true); setError(null);
    try {
      await api('/ramadan/mentor', { method: 'POST', body: { mentor_id: pick.id, goals: filled, message } });
      onDone();
    } catch (e) { setError(e); }
    setBusy(false);
  };

  return (
    <div className="card ramadan-setup">
      {data.last_declined && (
        <p className="notice">{first(data.last_declined.name)} couldn’t take this on. Pick someone else below.</p>
      )}
      <h3><span className="step-num">1</span> What do you want to hold yourself to this Ramadan?</h3>
      <p className="muted small">Up to three goals. Keep them concrete enough that a weekly “how’s it going?” has an answer.</p>
      <div className="goal-inputs">
        {goals.map((g, i) => (
          <input key={i} value={g} maxLength={120} placeholder={`Goal ${i + 1}${i ? ' (optional)' : ''}`}
            onChange={(e) => setGoals(goals.map((x, j) => (j === i ? e.target.value : x)))} />
        ))}
      </div>
      <div className="chips">
        {GOAL_IDEAS.map((idea) => (
          <button type="button" key={idea} className="chip add" onClick={() => addIdea(idea)} disabled={goals.includes(idea)}>+ {idea}</button>
        ))}
      </div>

      <h3><span className="step-num">2</span> Your accountability partner</h3>
      <p className="muted small">You get one partner for the month. We suggest the best fit: someone you’ve already had coffee with, who knows about what you’re curious about.</p>
      <div className="mentor-options">
        {data.suggestions.slice(0, 1).map((s) => (
          <label key={s.id} className={`mentor-option ${pick?.id === s.id ? 'picked' : ''}`}>
            <input type="radio" name="mentor" checked={pick?.id === s.id} onChange={() => setPick(s)} />
            <Avatar name={s.name} size={44} />
            <div className="grow">
              <strong>{s.name}</strong> {s.chatted && <span className="tag current">Met for coffee</span>}
              <div className="muted small">{s.headline}</div>
              {s.memberships.slice(0, 2).map((m) => <OrgLine key={m.org_id} m={m} link={false} />)}
              {s.can_mentor?.length > 0 && <Chips items={s.can_mentor} tone="green" />}
              <p className="why-inline small">{s.reason}</p>
            </div>
          </label>
        ))}
        {!data.suggestions.length && <p className="muted">No one has room right now. Check back soon.</p>}
      </div>

      <h3><span className="step-num">3</span> Ask them</h3>
      <label>A note to {pick ? first(pick.name) : 'your partner'} <span className="muted">(optional)</span>
        <textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={600}
          placeholder="e.g. Salaam! Would you keep me accountable this Ramadan? 15 minutes a week is plenty." />
      </label>
      <ErrorNote error={error} />
      <button className="btn" disabled={busy || !pick || !filled.length} onClick={submit}>
        {pick ? `Ask ${first(pick.name)} to be my Ramadan accountability partner` : 'Pick a partner above'}
      </button>
      {!filled.length && <p className="muted small">Add at least one goal first.</p>}
    </div>
  );
}

function Waiting({ m, onChange }) {
  const [error, setError] = useState(null);
  const withdraw = async () => {
    try { await api(`/ramadan/${m.id}/withdraw`, { method: 'POST' }); onChange(); } catch (e) { setError(e); }
  };
  return (
    <div className="card mentorship">
      <PersonHead p={m.mentor} label="Request sent" />
      <p>Waiting for {first(m.mentor.name)} to say yes. You’ll see your check-in plan here once they do.</p>
      <Goals goals={m.goals} />
      <ErrorNote error={error} />
      <button className="btn ghost small" onClick={withdraw}>Withdraw request</button>
    </div>
  );
}

// What the mentor sees: a pending ask to answer, or the mentee's check-ins.
function MentorSide({ m, data, onChange }) {
  const [error, setError] = useState(null);
  const respond = async (accept) => {
    try { await api(`/ramadan/${m.id}/respond`, { method: 'POST', body: { accept } }); onChange(); } catch (e) { setError(e); }
  };
  return (
    <div className="card mentorship mentor-side">
      <PersonHead p={m.mentee} label={m.status === 'requested' ? `${first(m.mentee.name)} asked you to be their Ramadan accountability partner` : `You’re mentoring ${first(m.mentee.name)} this Ramadan`} />
      {m.message && <p className="quote">{m.message}</p>}
      <Goals goals={m.goals} latest={latestStatus(m)} />
      <ErrorNote error={error} />
      {m.status === 'requested' ? (
        <div className="row actions">
          <button className="btn" onClick={() => respond(true)}>Yes, I’ll be {first(m.mentee.name)}’s partner</button>
          <button className="btn ghost" onClick={() => respond(false)}>I can’t this year</button>
        </div>
      ) : (
        <Timeline m={m} data={data} onChange={onChange} />
      )}
    </div>
  );
}

function Timeline({ m, data, isMentee, onChange }) {
  const weeks = Array.from({ length: data.weeks + 1 }, (_, w) => w);
  const open = Math.min(data.current_week, data.weeks);
  return (
    <div className="timeline">
      <h5>Weekly check-ins</h5>
      {weeks.map((w) => {
        const entries = m.checkins.filter((c) => c.week === w);
        const locked = w > data.current_week;
        return (
          <div key={w} className={`tl-week ${locked ? 'locked' : ''} ${entries.length ? 'has' : ''} ${w === open ? 'now' : ''}`}>
            <div className="tl-dot">{entries.length ? '✓' : locked ? '' : '•'}</div>
            <div className="grow">
              <div className="tl-label">{weekLabel(w, data.starts_at)}</div>
              {entries.map((c) => (
                <div key={c.id} className="tl-entry">
                  <strong>{c.author_id === m.mentee_id ? first(m.mentee.name) : first(m.mentor.name)}:</strong>{' '}
                  {c.note}
                  {c.goal_status?.length > 0 && (
                    <div className="tl-status">
                      {c.goal_status.map((s, i) => <span key={i} className={`goal-status ${s}`}>{i + 1}. {STATUS_LABEL[s]}</span>)}
                    </div>
                  )}
                </div>
              ))}
              {locked
                ? <p className="muted small">Opens {w === 1 ? 'when Ramadan starts' : 'that week'}.</p>
                : <CheckinForm m={m} week={w} isMentee={isMentee} onChange={onChange}
                    existing={entries.find((c) => (isMentee ? c.author_id === m.mentee_id : c.author_id === m.mentor_id))} />}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function CheckinForm({ m, week, isMentee, existing, onChange }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState(existing?.note || '');
  const [status, setStatus] = useState(existing?.goal_status?.length ? existing.goal_status : m.goals.map(() => 'on_track'));
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true); setError(null);
    try {
      await api(`/ramadan/${m.id}/checkin`, { method: 'POST', body: { week, note, goal_status: status } });
      setOpen(false); onChange();
    } catch (e) { setError(e); }
    setBusy(false);
  };
  if (!open) {
    return (
      <button className="btn ghost small" onClick={() => setOpen(true)}>
        {existing ? 'Edit your check-in' : isMentee ? (week === 0 ? 'Log your kickoff call' : 'Check in for this week') : 'Add a note for them'}
      </button>
    );
  }
  return (
    <div className="inline-form">
      {isMentee && m.goals.map((g, i) => (
        <label key={g} className="goal-row">
          <span>{g}</span>
          <select value={status[i]} onChange={(e) => setStatus(status.map((s, j) => (j === i ? e.target.value : s)))}>
            <option value="on_track">On track</option>
            <option value="behind">Behind</option>
            <option value="done">Done</option>
          </select>
        </label>
      ))}
      <label>{isMentee ? 'How did it go?' : `Encouragement or advice for ${first(m.mentee.name)}`}
        <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1200}
          placeholder={isMentee ? (week === 0 ? 'e.g. We agreed on Sunday 15-minute calls after taraweeh.' : 'e.g. Fell behind on Quran mid-week, caught up on the weekend.') : 'e.g. Proud of you. Try reading right after Fajr.'} />
      </label>
      <ErrorNote error={error} />
      <div className="row">
        <button className="btn" disabled={busy} onClick={save}>Save check-in</button>
        <button className="btn ghost" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </div>
  );
}
