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
  const { match, stats, upcoming, incoming, leaderboard = [] } = data;
  const daysToRamadan = Math.ceil((RAMADAN_START - Date.now()) / 86400000);
  const pct = Math.min(100, Math.round((stats.last30 / stats.goal) * 100));

  const skip = async (m) => {
    await api(`/matches/${m.id}/skip`, { method: 'POST' });
    load();
  };

  return (
    <div className="home">
      <div className="home-head">
        <div>
          <p className="eyebrow">Assalamu alaikum</p>
          <h1>{me.name.split(' ')[0]}, here’s your week</h1>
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
            <MatchCard match={match} featured={data.period_label} onChange={load} onSkip={() => skip(match)} />
          ) : (
            <div className="card empty">
              {data.exhausted
                ? <p>That’s all the suggestions for {data.period_label}. Browse the <Link to="/network">network</Link> to pick someone yourself.</p>
                : <p>No new match right now. You’ve met everyone available this round, mashaAllah! Check the <Link to="/network">network</Link>.</p>}
            </div>
          )}

          {incoming.length > 0 && (
            <section>
              <h3 className="section-title">Chat requests</h3>
              {incoming.map((m) => <MatchCard key={m.id} match={m} onChange={load} onSkip={() => skip(m)} />)}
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
          {daysToRamadan > 0 && (
            <div className="card ramadan-card">
              <span className="moon">🌙</span>
              <div>
                <strong>{daysToRamadan} days</strong> until Ramadan 1448 <span className="muted small">(expected around 8 Feb 2027)</span>
                <p className="small">Every chat now is someone you can call when the iftars, food drives and Qiyam nights start.</p>
              </div>
            </div>
          )}
          <div className="card stat-card">
            <div className="streak">
              <span className="flame">🔥</span>
              <div>
                <strong>{stats.streak}</strong>
                <span>{stats.cadence === 'monthly' ? 'month' : stats.cadence === 'biweekly' ? 'two-week' : 'week'} streak</span>
              </div>
              <div className="points"><strong>{stats.points}</strong><span>points</span></div>
            </div>
            <div className="goal">
              <div className="row between"><span>30-day goal</span><strong>{stats.last30} / {stats.goal} chats</strong></div>
              <div className="bar"><span style={{ width: `${pct}%` }} /></div>
              <p className="muted small">{stats.last30 >= stats.goal ? 'Goal reached. Alhamdulillah!' : `${stats.goal - stats.last30} more to go.`}</p>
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

          <div className="card">
            <h4>Today’s reminder</h4>
            <Reminder r={reminderOfTheDay()} compact />
          </div>

          <div className="card">
            <h4>Your organizations</h4>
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
