import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { Chips, ErrorNote, Loading, PersonCard, kindLabel } from '../components.jsx';
import { ORG_KINDS } from '../content.js';

export default function Network() {
  const [filters, setFilters] = useState({ q: '', kind: '', status: '', org: '' });
  const [people, setPeople] = useState(null);
  const [orgs, setOrgs] = useState([]);
  const [tab, setTab] = useState('people');
  const [error, setError] = useState(null);

  useEffect(() => { api('/orgs').then(setOrgs).catch(setError); }, []);
  useEffect(() => {
    const t = setTimeout(() => {
      const qs = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString();
      api(`/people?${qs}`).then(setPeople).catch(setError);
    }, 200);
    return () => clearTimeout(t);
  }, [filters]);
  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });

  const groups = Object.entries(ORG_KINDS).map(([k, label]) => [label, orgs.filter((o) => o.kind === k)]).filter(([, os]) => os.length);

  return (
    <div>
      <h1>Network</h1>
      <p className="muted">Every member, whether they serve somewhere now, served before, or are just getting started. Find someone who knows about what you’re curious about, an alum of your org, or someone doing the same work in another city.</p>
      <div className="seg">
        <button className={tab === 'people' ? 'on' : ''} onClick={() => setTab('people')}>People</button>
        <button className={tab === 'orgs' ? 'on' : ''} onClick={() => setTab('orgs')}>Organizations ({orgs.length})</button>
      </div>
      <ErrorNote error={error} />

      {tab === 'people' && (
        <>
          <div className="filters">
            <input placeholder="Search names, skills, experience…" value={filters.q} onChange={set('q')} />
            <select value={filters.kind} onChange={set('kind')}>
              <option value="">Any kind of service</option>
              {Object.entries(ORG_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <select value={filters.org} onChange={set('org')}>
              <option value="">Any organization</option>
              {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
            <select value={filters.status} onChange={set('status')}>
              <option value="">Current & alumni</option>
              <option value="current">Serving now</option>
              <option value="alumni">Alumni only</option>
            </select>
          </div>
          {!people ? <Loading /> : (
            <>
              <p className="muted small">{people.length} people · sorted by name. The highlighted line says why each person might be a good chat for you.</p>
              <div className="grid">
                {people.map((p) => (
                  <PersonCard key={p.id} p={p}>
                    <p className="why-small">{p.reason}</p>
                    <Chips items={(p.can_mentor?.length ? p.can_mentor : p.skills).slice(0, 4)} tone="green" />
                  </PersonCard>
                ))}
              </div>
            </>
          )}
        </>
      )}

      {tab === 'orgs' && groups.map(([label, os]) => (
        <section key={label}>
          <h3 className="section-title">{label}</h3>
          <div className="grid">
            {os.map((o) => (
              <Link key={o.id} to={`/orgs/${o.id}`} className="card org-card">
                <strong>{o.name}</strong>
                <span className="muted small">{o.network ? `${o.network} · ` : ''}{kindLabel(o.kind)}{o.city ? ` · ${o.city}, ${o.state}` : ''}</span>
                <p className="small">{o.blurb}</p>
                <span className="small"><strong>{o.current_count}</strong> current · <strong>{o.alumni_count}</strong> alumni</span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
