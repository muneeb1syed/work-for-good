import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { api } from '../api.js';
import { useMe } from '../App.jsx';
import { Reminder } from '../components.jsx';
import { REMINDERS, RAMADAN_FAQ } from '../content.js';
import { Brand, ShapeCluster } from '../brand.jsx';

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
        <Brand />
        <div className="row">
          <Link to="/login" className="btn ghost">Log in</Link>
          <Link to="/signup" className="btn">Join</Link>
        </div>
      </header>

      <section className="hero">
        <ShapeCluster className="hero-shapes" />
        <p className="eyebrow">For people who already serve, all year</p>
        <h1>Spend the year preparing for Ramadan.<br /><em>Together, one coffee at a time.</em></h1>
        <p className="lead">
          Work for Good connects Muslim volunteers with each other and with the alumni of their own chapters, Sunday schools and MSAs.
          A coffee chat each week at the pace you choose, a board of volunteer roles that need your skills, and once a year,
          a mentor who keeps you accountable through Ramadan.
        </p>
        <div className="row">
          <button className="btn big" onClick={tryDemo} disabled={busy}>{busy ? 'Opening…' : 'Try the demo'}</button>
          <Link to="/signup" className="btn big ghost">Join with Google</Link>
        </div>
        <p className="muted small">The demo signs you in as Sara, a YM Hartford volunteer, in a network of sample volunteers.</p>
      </section>

      <section className="card ramadan-highlight">
        <ShapeCluster />
        <div className="rh-moon">🌙</div>
        <div className="grow">
          <p className="eyebrow">The highlight · Ramadan 1448, from about 8 Feb 2027</p>
          <h2>Your Ramadan accountability mentor</h2>
          <p>
            Before Ramadan, pick <strong>one</strong> mentor from the network. Set up to three goals together (Quran, taraweeh,
            iftars you’ll help run) and check in once a week through the month. It’s a one-time program, so it stays special.
          </p>
          <ul className="rh-steps">
            <li><strong>Choose</strong> one mentor, ranked by who can help with what you want to grow in</li>
            <li><strong>Kick off</strong> before Ramadan with your goals</li>
            <li><strong>Check in</strong> weekly: on track, behind or done, plus a note from each of you</li>
          </ul>
        </div>
      </section>

      <section className="how">
        <div className="how-step"><span>1</span><h3>Tell us how you serve</h3><p>Your chapter, Sunday school, MSA or national team, current or alum. Affiliations show as badges and get verified by fellow members.</p></div>
        <div className="how-step"><span>2</span><h3>Meet someone each week</h3><p>One coffee chat per round, with an AI-written note on why you two should meet. No skipping or rerolling: show up for the person you’re given.</p></div>
        <div className="how-step"><span>3</span><h3>Give back</h3><p>Raise your hand for volunteer roles and projects that chapters, schools and national teams post on the Give back board.</p></div>
      </section>

      <section className="faq landing-faq">
        <h2>Why the Ramadan mentor needs a year of coffee chats</h2>
        {RAMADAN_FAQ.slice(0, 2).map((f) => (
          <details key={f.q} className="card faq-item">
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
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
        Work for Good · Built for the BuildGood Ramadan Buildathon 2026 · Social Good track
      </footer>
    </div>
  );
}
