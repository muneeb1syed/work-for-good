import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Navigate, NavLink, Route, Routes, useNavigate, useLocation } from 'react-router-dom';
import { api } from './api.js';
import { Loading, Avatar } from './components.jsx';
import Landing from './pages/Landing.jsx';
import { Login, Signup } from './pages/Auth.jsx';
import Onboarding from './pages/Onboarding.jsx';
import Home from './pages/Home.jsx';
import Chats from './pages/Chats.jsx';
import Network from './pages/Network.jsx';
import Person from './pages/Person.jsx';
import Org from './pages/Org.jsx';
import GiveBack from './pages/GiveBack.jsx';
import Profile from './pages/Profile.jsx';
import Join from './pages/Join.jsx';
import Ramadan from './pages/Ramadan.jsx';
import { Brand } from './brand.jsx';

const MeCtx = createContext(null);
export const useMe = () => useContext(MeCtx);

export default function App() {
  const [me, setMe] = useState(undefined);
  const refresh = useCallback(async () => {
    try { setMe(await api('/me')); } catch { setMe(null); }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  if (me === undefined) return <Loading />;

  return (
    <MeCtx.Provider value={{ me, refresh, setMe }}>
      <Routes>
        <Route path="/" element={me ? <Navigate to={me.onboarded ? '/home' : '/welcome'} /> : <Landing />} />
        <Route path="/login" element={me ? <Navigate to="/" /> : <Login />} />
        <Route path="/signup" element={me ? <Navigate to="/" /> : <Signup />} />
        <Route path="/join/:code" element={<Join />} />
        <Route path="/welcome" element={<Gate onboarding><Onboarding /></Gate>} />
        <Route path="/home" element={<Gate><Home /></Gate>} />
        <Route path="/chats" element={<Gate><Chats /></Gate>} />
        <Route path="/network" element={<Gate><Network /></Gate>} />
        <Route path="/people/:id" element={<Gate><Person /></Gate>} />
        <Route path="/orgs/:id" element={<Gate><Org /></Gate>} />
        <Route path="/ramadan" element={<Gate><Ramadan /></Gate>} />
        <Route path="/give" element={<Gate><GiveBack /></Gate>} />
        <Route path="/profile" element={<Gate><Profile /></Gate>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </MeCtx.Provider>
  );
}

function Gate({ children, onboarding }) {
  const { me } = useMe();
  if (!me) return <Navigate to="/login" />;
  if (!onboarding && !me.onboarded) return <Navigate to="/welcome" />;
  if (onboarding) return children;
  return <Shell>{children}</Shell>;
}

function Shell({ children }) {
  const { me, setMe } = useMe();
  const nav = useNavigate();
  const loc = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);
  const logout = async () => {
    await api('/auth/logout', { method: 'POST' });
    setMe(null);
    nav('/');
  };
  const links = [
    ['/home', 'Home', '🏠'],
    ['/chats', 'Coffee chats', '☕'],
    ['/ramadan', 'Ramadan partner', '🌙'],
    ['/network', 'Network', '🧭'],
    ['/give', 'Give back', '🤲'],
  ];
  return (
    <div className="shell">
      <header className="topbar">
        <NavLink to="/home" className="brand"><Brand /></NavLink>
        <nav className="topnav">
          {links.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
        </nav>
        <div className="top-right">
          <NavLink to="/profile" className="me-link" title="Your profile"><Avatar name={me.name} size={32} /></NavLink>
          <button className="btn ghost small" onClick={logout}>Log out</button>
        </div>
      </header>
      {me.is_demo && (
        <div className="demo-banner">
          You’re exploring the demo account (Sara, a Hartford Muslim Youth volunteer). Everyone else here is sample data.
        </div>
      )}
      <main className="page">{children}</main>
      <nav className="bottomnav">
        {links.map(([to, label, icon]) => (
          <NavLink key={to} to={to}><span>{icon}</span>{label.split(' ')[0]}</NavLink>
        ))}
      </nav>
    </div>
  );
}
