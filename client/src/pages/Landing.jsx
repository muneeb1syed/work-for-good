import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { api } from '../api.js';
import { useMe } from '../App.jsx';
import { Reminder } from '../components.jsx';
import { REMINDERS } from '../content.js';

export default function Landing() {
  const { refresh } = useMe();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const tryDemo = async () => {
    setBusy(true);
    await api('/auth/demo', { method: 'POST' });
    await refresh();
    nav('/home');
  };
  return (
    <div className="landing">
      <header className="landing-top">
        <span className="brand"><span className="brand-mark">☕</span> Work for Good</span>
        <div className="row">
          <Link to="/login" className="btn ghost">Log in</Link>
          <Link to="/signup" className="btn">Join</Link>
        </div>
      </header>

      <section className="hero">
        <p className="eyebrow">For people who already serve</p>
        <h1>Ramadan brings volunteers together.<br /><em>Keep them together all year.</em></h1>
        <p className="lead">
          Every Ramadan, thousands of Muslims run iftars, food drives and Sunday-school classes. Then Eid comes and the
          connections fade. Work for Good matches volunteers for a coffee chat each week, links them to the alumni of
          their own organization and to people doing the same work elsewhere, and keeps the service going.
        </p>
        <div className="row">
          <button className="btn big" onClick={tryDemo} disabled={busy}>{busy ? 'Opening…' : 'Try the demo'}</button>
          <Link to="/signup" className="btn big ghost">Create an account</Link>
        </div>
        <p className="muted small">The demo signs you in as Sara, a YM Hartford volunteer, in a network of sample volunteers.</p>
      </section>

      <section className="how">
        <div className="how-step"><span>1</span><h3>Tell us how you serve</h3><p>Your chapter, Sunday school, MSA or national team, current or alum, plus what you know and what you want to learn.</p></div>
        <div className="how-step"><span>2</span><h3>Get a match each week</h3><p>A coffee chat suggestion at the pace you choose, with the reason you were paired: a mentor, a peer, an alum or a surprise.</p></div>
        <div className="how-step"><span>3</span><h3>Grow the network</h3><p>Build streaks, meet your organization's alumni, and raise your hand when a chapter or school needs your skills.</p></div>
      </section>

      <section className="landing-reminder">
        <Reminder r={REMINDERS[0]} />
      </section>

      <section className="stats-band">
        <div><strong>2,769</strong><span>US mosques (US Mosque Survey 2020)</span></div>
        <div><strong>~71%</strong><span>run a regular weekend school</span></div>
        <div><strong>200</strong><span>Young Muslims chapters ready to start</span></div>
      </section>

      <footer className="landing-foot muted small">
        Built in a week for the BuildGood Ramadan Buildathon 2026 · Social Good track
      </footer>
    </div>
  );
}
