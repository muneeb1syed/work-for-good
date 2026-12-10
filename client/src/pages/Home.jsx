import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useMe } from '../App.jsx';
import MatchCard from '../MatchCard.jsx';
import { ErrorNote, Loading, Reminder } from '../components.jsx';
import { REMINDERS, reminderOfTheDay, RAMADAN_START } from '../content.js';

export default function Home() {
  const { me } = useMe();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [params] = useSearchParams();
  const welcome = params.get('welcome');

  const load = () => api('/home').then(setData).catch(setError);
  useEffect(() => { load(); }, []);

  if (error) return <ErrorNote error={error} />;
  if (!data) return <Loading />;
  const { match, stats, upcoming, incoming, leaderboard = [], ramadan } = data;
  const daysToRamadan = Math.ceil((RAMADAN_START - Date.now()) / 86400000);

  return (
    <div className="home">
      <div className="home-head">
        <div>
          <p className="eyebrow">Assalamu alaikum</p>
          <h1>{me.name.split(' ')[0]}, here’s your month</h1>
        </div>
      </div>

      {welcome && (
        <div className="card welcome-card">
          <h3>You’re in. Welcome to the network 🌙</h3>
          <p>We found your first coffee chat below. Say yes, pick a time, and come back to log it. Each chat grows your streak.</p>
          <Reminder r={REMINDERS[0]} compact />
        </div>
      )}

      <div className="home-grid">
        <div className="home-main">
          {match ? (
            <MatchCard match={match} featured={data.period_label} onChange={load} />
          ) : (
            <div className="card empty">
              <p>No new match right now. You’ve met everyone available this round, mashaAllah! Check the <Link to="/network">network</Link>.</p>
            </div>
          )}

          {incoming.length > 0 && (
            <section>
              <h3 className="section-title">Chat requests</h3>
              {incoming.map((m) => <MatchCard key={m.id} match={m} onChange={load} />)}
            </section>
          )}

          {upcoming.length > 0 && (
            <section>
              <h3 className="section-title">Coming up</h3>
              {upcoming.map((m) => <MatchCard key={m.id} match={m} onChange={load} />)}
            </section>
          )}
        </div>

        <aside className="home-side">
          <div className="card email-card">
            <h4>✉️ Monthly email</h4>
            <p className="small">Each month, you and your match both get an email with who you’re meeting and why.</p>
            <a className="btn ghost small full" href="/api/email/preview" target="_blank" rel="noreferrer">Preview this month’s email</a>
          </div>

          {stats.total > 0 ? (
            <>
            <div className="card stat-card">
              <div className="streak">
                <span className="flame">🔥</span>
                <div>
                  <strong>{stats.streak}</strong>
                  <span>{stats.cadence === 'monthly' ? 'month' : stats.cadence === 'biweekly' ? 'two-week' : 'week'} streak</span>
                </div>
                <div className="points"><strong>{stats.points}</strong><span>points</span></div>
              </div>
            </div>

            <div className="card">
              <h4>Badges</h4>
              <div className="badges">
                {stats.badges.map((b) => (
                  <div key={b.id} className={`badge ${b.earned ? 'earned' : ''}`} title={b.desc}>
                    <span>{b.icon}</span>
                    <small>{b.name}</small>
                  </div>
                ))}
              </div>
            </div>

            {leaderboard.length > 0 && (
              <div className="card">
                <h4>Most connected this month</h4>
                <ol className="leaderboard">
                  {leaderboard.map((o, i) => (
                    <li key={o.id}>
                      <span className="rank">{['🥇', '🥈', '🥉'][i] || i + 1}</span>
                      <Link to={`/orgs/${o.id}`}>{o.name}</Link>
                      <span className="muted small">{o.chats} chats</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
            </>
          ) : (
            <div className="card">
              <h4>Your first chat</h4>
              <p className="small">Say yes to your match, email them to pick a time, then come back and mark it done. Your streak and badges start after your first chat.</p>
            </div>
          )}

          <div className="card">
            <h4>Want to meet someone sooner?</h4>
            <p className="small">Matches come once a month, but you can ask anyone in the network for a chat.</p>
            <Link to="/network" className="btn ghost small full">Browse the network →</Link>
          </div>

          <RamadanMentorCard ramadan={ramadan} />

          {daysToRamadan > 0 && (
            <div className="card ramadan-card">
              <span className="moon">🌙</span>
              <div>
                <strong>{daysToRamadan} days</strong> until Ramadan 1448 <span className="muted small">(expected around 8 Feb 2027)</span>
                <p className="small">The whole year is preparation for Ramadan. Every chat now is someone you can call when the iftars, food drives and Qiyam nights start.</p>
              </div>
            </div>
          )}
          <div className="card">
            <h4>Today’s reminder</h4>
            <Reminder r={reminderOfTheDay()} compact />
          </div>

          <div className="card">
            <h4>Your organizations</h4>
            {!me.memberships.length && <p className="small muted">You haven’t added any yet. Find yours, or one you’d like to get involved with, in the <Link to="/network">network</Link>.</p>}
            {me.memberships.map((m) => (
              <Link key={m.id} to={`/orgs/${m.org_id}`} className="side-link">
                {m.org_name} <span className={`tag ${m.status}`}>{m.status === 'alumni' ? 'Alum' : 'Current'}</span>
              </Link>
            ))}
            <Link to="/give" className="btn ghost small full">See who needs help →</Link>
          </div>
        </aside>
      </div>
    </div>
  );
}

// The one-time Ramadan accountability partner, at a glance.
function RamadanMentorCard({ ramadan }) {
  if (!ramadan) return null;
  const { mine, asks = [], current_week } = ramadan;
  if (current_week > 4 && !mine) return null;
  const locked = (ramadan.chats_done ?? 0) < (ramadan.unlock_after ?? 0);
  const first = (n) => n.split(' ')[0];
  return (
    <div className="card ramadan-mentor-card">
      <h4>🌙 Ramadan accountability partner</h4>
      {!mine && locked && (
        <>
          <p className="small">🔒 Unlocks after {ramadan.unlock_after} coffee chats ({ramadan.chats_done} of {ramadan.unlock_after} done). Accountability works best with someone you already know, so the people you meet this year are who you’ll choose from.</p>
          <Link to="/ramadan" className="small">How it works →</Link>
        </>
      )}
      {!mine && !locked && (
        <>
          <p className="small">Pick one partner to keep you accountable through Ramadan. You set up to three goals together and check in once a week. It’s a one-time program, just for this month.</p>
          <Link to="/ramadan" className="btn small full">Choose my Ramadan partner</Link>
        </>
      )}
      {mine?.status === 'requested' && (
        <p className="small">Waiting for <strong>{first(mine.mentor.name)}</strong> to say yes. <Link to="/ramadan">View request</Link></p>
      )}
      {mine?.status === 'active' && (
        <>
          <p className="small"><strong>{mine.mentor.name}</strong> is your accountability partner for Ramadan.</p>
          <ul className="goal-list small">{mine.goals.map((g) => <li key={g}>{g}</li>)}</ul>
          <Link to="/ramadan" className="btn ghost small full">{current_week === 0 ? 'Log your kickoff' : `Week ${Math.min(current_week, 4)} check-in`} →</Link>
        </>
      )}
      {asks.length > 0 && (
        <p className="small ask-note">🤝 {asks.map((a) => first(a.mentee_name)).join(', ')} asked you to be their Ramadan accountability partner. <Link to="/ramadan">Answer</Link></p>
      )}
    </div>
  );
}
