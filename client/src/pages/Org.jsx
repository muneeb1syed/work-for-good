import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useMe } from '../App.jsx';
import { Chips, ErrorNote, Loading, PersonCard, VerifiedMark, kindLabel } from '../components.jsx';

export default function Org() {
  const { id } = useParams();
  const { me, refresh } = useMe();
  const [d, setD] = useState(null);
  const [error, setError] = useState(null);
  const [join, setJoin] = useState(null);
  const load = () => api(`/orgs/${id}`).then(setD).catch(setError);
  useEffect(() => { setD(null); load(); }, [id]);
  if (error) return <ErrorNote error={error} />;
  if (!d) return <Loading />;
  const { org } = d;

  const doJoin = async () => {
    await api(`/orgs/${id}/join`, { method: 'POST', body: join });
    setJoin(null);
    await refresh();
    load();
  };

  const role = (p) => d.roles[p.id] || {};
  const vouch = async (p) => {
    try { await api(`/orgs/${id}/verify/${p.id}`, { method: 'POST' }); load(); } catch (e) { setError(e); }
  };
  // Verified mark, or a Verify button for verified members looking at someone unverified.
  const Verify = ({ p }) => {
    const r = role(p);
    if (r.verified_via) return <>{r.founder && <span className="founder-tag" title="Added this organization">Founder</span>}<VerifiedMark m={r} /></>;
    if (d.can_verify && p.id !== me.id) {
      return <button className="btn ghost small" onClick={() => vouch(p)}>✓ Verify {p.name.split(' ')[0]}</button>;
    }
    return <span className="muted small">Not verified yet</span>;
  };

  return (
    <div>
      <div className="card org-hero">
        <p className="eyebrow">{org.network ? `${org.network} · ` : ''}{kindLabel(org.kind)}{org.city ? ` · ${org.city}, ${org.state}` : ''}</p>
        <h1>{org.name}</h1>
        <p>{org.blurb}</p>
        <div className="row">
          <span><strong>{d.current.length}</strong> serving now</span>
          <span><strong>{d.alumni.length}</strong> alumni</span>
          {d.my_membership
            ? <span className={`tag ${d.my_membership.status}`}>You’re {d.my_membership.status === 'alumni' ? 'an alum' : 'a member'}</span>
            : !join && <button className="btn small" onClick={() => setJoin({ status: 'current', role: '' })}>I serve(d) here</button>}
        </div>
        {join && (
          <div className="inline-form">
            <div className="seg small">
              <button className={join.status === 'current' ? 'on' : ''} onClick={() => setJoin({ ...join, status: 'current' })}>I serve here now</button>
              <button className={join.status === 'alumni' ? 'on' : ''} onClick={() => setJoin({ ...join, status: 'alumni' })}>I’m an alum</button>
            </div>
            <input placeholder="Your role" value={join.role} onChange={(e) => setJoin({ ...join, role: e.target.value })} />
            <div className="row"><button className="btn" onClick={doJoin}>Add to my profile</button><button className="btn ghost" onClick={() => setJoin(null)}>Cancel</button></div>
          </div>
        )}
      </div>

      {d.invite_code && <InviteBox code={d.invite_code} name={org.name} />}

      <TrustBox d={d} id={id} onChange={load} />

      <p className="muted small">
        Anyone can browse any organization here. Adding one to your profile shows right away; it gets a
        <span className="verified"> ✓ Verified</span> mark when a verified member vouches for you
        {org.email_domain ? <>, or when you sign in with an <strong>@{org.email_domain}</strong> email</> : ''}. No admin approval.
      </p>

      {d.needs.length > 0 && (
        <section>
          <h3 className="section-title">Needs right now</h3>
          {d.needs.map((n) => (
            <div key={n.id} className="card need-mini">
              <strong>{n.title}</strong> <span className="tag">{n.commitment}</span>
              <p className="small">{n.description}</p>
              <Chips items={n.skills} />
            </div>
          ))}
          <Link to="/give" className="small">See all needs →</Link>
        </section>
      )}

      <section>
        <h3 className="section-title">Serving now</h3>
        <div className="grid">
          {d.current.map((p) => (
            <PersonCard key={p.id} p={{ ...p, memberships: [] }}>
              <p className="small"><strong>{role(p).role}</strong>{role(p).since_year ? ` · since ${role(p).since_year}` : ''}</p>
              <Verify p={p} />
            </PersonCard>
          ))}
        </div>
      </section>

      <section>
        <h3 className="section-title">Alumni</h3>
        {d.alumni.length ? (
          <div className="grid">
            {d.alumni.map((p) => (
              <PersonCard key={p.id} p={{ ...p, memberships: [] }}>
                <p className="small"><strong>{role(p).role}</strong>{role(p).since_year ? ` · ${role(p).since_year}–${role(p).until_year || ''}` : ''}</p>
                <p className="small muted">Now: {p.memberships.filter((m) => m.org_id !== org.id && m.status === 'current').map((m) => m.org_name).join(', ') || p.headline}</p>
                <Verify p={p} />
              </PersonCard>
            ))}
          </div>
        ) : <div className="card empty">No alumni have joined yet. Invite the people who served before you.</div>}
      </section>

      {d.similar.length > 0 && (
        <section>
          <h3 className="section-title">Similar organizations in the network</h3>
          <div className="row wrap">
            {d.similar.map((o) => <Link key={o.id} to={`/orgs/${o.id}`} className="chip">{o.name}{o.city ? ` · ${o.city}` : ''}</Link>)}
          </div>
        </section>
      )}
    </div>
  );
}

// For members: your own verification status and, once verified, the email domain setting.
function TrustBox({ d, id, onChange }) {
  const [domain, setDomain] = useState(d.org.email_domain || '');
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);
  if (!d.my_membership) return null;
  const save = async () => {
    setError(null);
    try { await api(`/orgs/${id}/domain`, { method: 'PUT', body: { email_domain: domain } }); setSaved(true); onChange(); }
    catch (e) { setError(e); }
  };
  return (
    <div className="card trust-box">
      {d.can_verify ? (
        <>
          <h4><span className="verified">✓ Verified</span> You’re a verified member</h4>
          <p className="small muted">You can verify other members below if you know they serve(d) here.</p>
          <label className="small">Organization email domain <span className="muted">(people who sign in with it are verified automatically)</span>
            <div className="row">
              <span className="muted">@</span>
              <input value={domain} onChange={(e) => { setSaved(false); setDomain(e.target.value); }} placeholder="example.org" />
              <button className="btn ghost small" onClick={save}>{saved ? 'Saved ✓' : 'Save'}</button>
            </div>
          </label>
          <ErrorNote error={error} />
        </>
      ) : (
        <>
          <h4>Your affiliation isn’t verified yet</h4>
          <p className="small muted">
            Ask a verified member here to vouch for you from your profile
            {d.org.email_domain ? <>, or <Link to="/profile">link a work login</Link> with an @{d.org.email_domain} email</> : ''}.
          </p>
        </>
      )}
    </div>
  );
}

function InviteBox({ code, name }) {
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}/join/${code}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setCopied(true); } catch { /* clipboard blocked */ }
  };
  return (
    <div className="card invite-box">
      <div className="grow">
        <h4>Bring your alumni in</h4>
        <p className="small muted">Share this link with people who serve, or once served, at {name}. They’ll land on this organization when they sign up.</p>
        <code>{link}</code>
      </div>
      <button className="btn small" onClick={copy}>{copied ? 'Copied ✓' : 'Copy link'}</button>
    </div>
  );
}
