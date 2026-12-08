import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import MatchCard from '../MatchCard.jsx';
import { ErrorNote, Loading } from '../components.jsx';

export default function Chats() {
  const [list, setList] = useState(null);
  const [error, setError] = useState(null);
  const load = () => api('/matches').then(setList).catch(setError);
  useEffect(() => { load(); }, []);
  if (error) return <ErrorNote error={error} />;
  if (!list) return <Loading />;

  const open = list.filter((m) => m.status !== 'done');
  const done = list.filter((m) => m.status === 'done');
  const skip = async (m) => { await api(`/matches/${m.id}/skip`, { method: 'POST' }); load(); };

  return (
    <div>
      <h1>Coffee chats</h1>
      <p className="muted">Your matches, requests and the people you’ve already met. Want someone specific? Find them in the <Link to="/network">network</Link>.</p>
      <h3 className="section-title">Open ({open.length})</h3>
      {open.length ? open.map((m) => <MatchCard key={m.id} match={m} onChange={load} onSkip={m.status === 'suggested' ? () => skip(m) : undefined} />)
        : <div className="card empty">No open chats. Your next match shows up on Home.</div>}
      <h3 className="section-title">Done ({done.length})</h3>
      {done.map((m) => <MatchCard key={m.id} match={m} onChange={load} />)}
    </div>
  );
}
