import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { api } from '../api.js';
import { useMe } from '../App.jsx';
import { Reminder } from '../components.jsx';
import { REMINDERS, RAMADAN_FAQ, FAQ } from '../content.js';
import { Brand, ShapeCluster } from '../brand.jsx';

export default function Landing() {
  const { refresh } = useMe();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const tryDemo = async () => {
    setBusy(true);
    sessionStorage.setItem('wfg_guided_demo', '1');
    await api('/auth/demo', { method: 'POST', body: { guided: true } });
    await refresh();
    nav('/welcome');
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
        <p className="eyebrow">For anyone who’s community-minded</p>
        <h1>Serving starts with a coffee.<br /><em>One conversation a month.</em></h1>
        <p className="lead">Lots of Muslims want to serve their community, but the usual way in is a big commitment to one organization, so many never start and others drift away.</p>
        <p>Work for Good connects motivated Muslims across the country through small coffee chats. Every month, you’re matched with someone who shares your passion for conversation and community work.</p>
        <p>That includes students and first-time volunteers, and it includes professionals who are accomplished in their fields. Your career and experience are exactly what someone else hopes to hear about, and a coffee chat is an easy way to give back without a big commitment.</p>
        <p>Talk about whatever you like: career advice, travel recommendations, politics or the weather. The topic matters less than the connection. When you spend time around people who are already doing the work, you start to feel part of something bigger, and that feeling is what moves people to work for good.</p>
        <div className="row">
          <button className="btn big" onClick={tryDemo} disabled={busy}>{busy ? 'Opening…' : 'Try the demo'}</button>
          <Link to="/signup" className="btn big ghost">Join</Link>
        </div>
        <p className="muted small">The demo walks you through signing up as Sara, a Hartford Muslim Youth volunteer, filling in her answers as you go, then opens her account in a network of sample members.</p>
      </section>

      <section className="how">
        <div className="how-step"><span>1</span><h3>Tell us what you care about</h3><p>What you’d like to talk about, what you know, and any Muslim organizations you’re part of. No experience needed.</p></div>
        <div className="how-step"><span>2</span><h3>Meet someone each month</h3><p>One coffee chat a month with another member, with a note on why you two should meet. You’re each other’s match, so you both show up.</p></div>
        <div className="how-step"><span>3</span><h3>Find your way to serve</h3><p>Conversations lead somewhere. When something clicks, raise your hand for a role or project an organization has posted.</p></div>
      </section>

      <section className="card ramadan-highlight">
        <ShapeCluster />
        <div className="rh-moon">🌙</div>
        <div className="grow">
          <p className="eyebrow">Once a year · Ramadan 1448, from about 8 Feb 2027</p>
          <h2>Your Ramadan accountability partner</h2>
          <p>
            Before Ramadan, pick <strong>one</strong> partner from the network. Set up to three goals together (Quran, taraweeh,
            iftars you’ll help run) and check in once a week through the month. It’s a one-time program, so it stays special.
          </p>
          <ul className="rh-steps">
            <li><strong>Choose</strong> one partner, ranked by who you’ve met and what you want to grow in</li>
            <li><strong>Kick off</strong> before Ramadan with your goals</li>
            <li><strong>Check in</strong> weekly: on track, behind or done, plus a note from each of you</li>
          </ul>
        </div>
      </section>

      <section className="faq landing-faq">
        <h2>Questions</h2>
        {[...FAQ, ...RAMADAN_FAQ.slice(0, 2)].map((f) => (
          <details key={f.q} className="card faq-item">
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </section>

      <section className="landing-reminder">
        <Reminder r={REMINDERS[0]} />
      </section>


      <footer className="landing-foot muted small">
        Work for Good · Built for the BuildGood Ramadan Buildathon 2026 · Social Good track
      </footer>
    </div>
  );
}
