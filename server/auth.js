// Sign-in with Google (suggested first: a personal account), plus LinkedIn or a
// work Google account that people can link later from their profile.
// Turned on by environment variables, never committed:
//   GOOGLE_CLIENT_ID                       Google Identity Services web client id
//   LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET  "Sign In with LinkedIn using OpenID Connect"
//   PUBLIC_URL (optional)                  e.g. https://work-for-good.replit.app, for the LinkedIn redirect
// A login on an organization's email domain verifies that affiliation.
import crypto from 'node:crypto';
import { q, one } from './db.js';

const FREE_MAIL = new Set(['gmail.com', 'googlemail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'live.com',
  'icloud.com', 'me.com', 'aol.com', 'proton.me', 'protonmail.com', 'msn.com']);
const domainOf = (email) => String(email || '').split('@')[1]?.toLowerCase() || '';
export const isWorkEmail = (email) => { const d = domainOf(email); return !!d && !FREE_MAIL.has(d); };

export const authConfig = () => ({
  google_client_id: process.env.GOOGLE_CLIENT_ID || null,
  linkedin: !!(process.env.LINKEDIN_CLIENT_ID && process.env.LINKEDIN_CLIENT_SECRET),
  ai: !!process.env.ANTHROPIC_API_KEY,
});

// Mark declared affiliations verified when the person holds a provider-verified
// email on that organization's domain. Returns how many were verified.
export async function verifyByEmailDomains(userId) {
  const logins = await q('SELECT email FROM user_logins WHERE user_id = $1 AND email IS NOT NULL', [userId]);
  const domains = [...new Set(logins.map((l) => domainOf(l.email)).filter((d) => d && !FREE_MAIL.has(d)))];
  if (!domains.length) return 0;
  const rows = await q(
    `UPDATE memberships m SET verified_via = 'email', verified_at = now(), verified_by = NULL
       FROM orgs o WHERE o.id = m.org_id AND m.user_id = $1 AND m.verified_via IS NULL
        AND lower(o.email_domain) = ANY($2::text[]) RETURNING m.id`,
    [userId, domains]
  );
  return rows.length;
}

async function verifyGoogleToken(credential) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) throw Object.assign(new Error('Google sign-in is not set up on this server'), { status: 400 });
  const r = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
  if (!r.ok) throw Object.assign(new Error('Google sign-in failed. Try again.'), { status: 401 });
  const t = await r.json();
  const okIssuer = t.iss === 'accounts.google.com' || t.iss === 'https://accounts.google.com';
  if (t.aud !== clientId || !okIssuer || Number(t.exp) * 1000 < Date.now()) {
    throw Object.assign(new Error('Google sign-in failed. Try again.'), { status: 401 });
  }
  if (t.email_verified !== 'true' && t.email_verified !== true) {
    throw Object.assign(new Error('Your Google email is not verified'), { status: 401 });
  }
  return { subject: t.sub, email: t.email.toLowerCase(), name: t.name || t.email.split('@')[0], work: !!t.hd };
}

// Shared by Google and LinkedIn: link to the signed-in user, or sign in / sign up.
async function completeLogin({ req, res, provider, identity, linkTo, startSession }) {
  const existing = await one('SELECT * FROM user_logins WHERE provider = $1 AND subject = $2', [provider, identity.subject]);
  const kind = identity.work || isWorkEmail(identity.email) ? 'work' : 'personal';

  if (linkTo) {
    if (existing && existing.user_id !== linkTo) {
      throw Object.assign(new Error('That account is already linked to a different Work for Good profile'), { status: 409 });
    }
    if (!existing) {
      await q('INSERT INTO user_logins (user_id, provider, subject, email, kind) VALUES ($1,$2,$3,$4,$5)',
        [linkTo, provider, identity.subject, identity.email, kind]);
    }
    const verified = await verifyByEmailDomains(linkTo);
    return { linked: true, verified };
  }

  let userId = existing?.user_id;
  let isNew = false;
  if (!userId) {
    const byEmail = identity.email && await one('SELECT id FROM users WHERE email = $1 AND is_demo = false', [identity.email]);
    if (byEmail) userId = byEmail.id;
    else {
      const u = await one('INSERT INTO users (email, password_hash, name) VALUES ($1, NULL, $2) RETURNING id',
        [identity.email || `${provider}-${identity.subject}@users.workforgood.app`, identity.name]);
      userId = u.id;
      isNew = true;
    }
    await q('INSERT INTO user_logins (user_id, provider, subject, email, kind) VALUES ($1,$2,$3,$4,$5)',
      [userId, provider, identity.subject, identity.email, kind]);
  }
  const verified = await verifyByEmailDomains(userId);
  await startSession(res, userId);
  return { ok: true, new: isNew, verified };
}

export function mountAuth(api, { wrap, requireAuth, startSession, sessionUserId }) {
  api.get('/config', (req, res) => res.json(authConfig()));

  // Google Identity Services posts an ID token (credential). With link=true and
  // a session, the Google account is added to the signed-in profile instead.
  api.post('/auth/google', wrap(async (req, res) => {
    const identity = await verifyGoogleToken(String(req.body.credential || ''));
    const linkTo = req.body.link ? await sessionUserId(req) : null;
    if (req.body.link && !linkTo) return res.status(401).json({ error: 'Sign in first' });
    res.json(await completeLogin({ req, res, provider: 'google', identity, linkTo, startSession }));
  }));

  const baseUrl = (req) => process.env.PUBLIC_URL?.replace(/\/$/, '') || `${req.protocol}://${req.get('host')}`;

  api.get('/auth/linkedin/start', wrap(async (req, res) => {
    if (!authConfig().linkedin) return res.status(404).json({ error: 'LinkedIn sign-in is not set up on this server' });
    const state = crypto.randomBytes(16).toString('hex');
    const link = req.query.link ? '1' : '0';
    res.cookie('wfg_li_state', `${state}.${link}`, { httpOnly: true, sameSite: 'lax', secure: req.secure, maxAge: 10 * 60 * 1000 });
    const p = new URLSearchParams({
      response_type: 'code', client_id: process.env.LINKEDIN_CLIENT_ID, state,
      redirect_uri: `${baseUrl(req)}/api/auth/linkedin/callback`, scope: 'openid profile email',
    });
    res.redirect(`https://www.linkedin.com/oauth/v2/authorization?${p}`);
  }));

  api.get('/auth/linkedin/callback', wrap(async (req, res) => {
    const [state, link] = String(req.cookies?.wfg_li_state || '').split('.');
    res.clearCookie('wfg_li_state');
    if (!state || req.query.state !== state || !req.query.code) return res.redirect('/login?error=linkedin');
    const tokenRes = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code', code: String(req.query.code),
        redirect_uri: `${baseUrl(req)}/api/auth/linkedin/callback`,
        client_id: process.env.LINKEDIN_CLIENT_ID, client_secret: process.env.LINKEDIN_CLIENT_SECRET,
      }),
    });
    if (!tokenRes.ok) return res.redirect('/login?error=linkedin');
    const { access_token } = await tokenRes.json();
    const infoRes = await fetch('https://api.linkedin.com/v2/userinfo', { headers: { Authorization: `Bearer ${access_token}` } });
    if (!infoRes.ok) return res.redirect('/login?error=linkedin');
    const info = await infoRes.json();
    const identity = {
      subject: info.sub, name: info.name || 'New member',
      email: info.email_verified ? String(info.email || '').toLowerCase() || null : null, work: false,
    };
    const linkTo = link === '1' ? await sessionUserId(req) : null;
    try {
      const out = await completeLogin({ req, res, provider: 'linkedin', identity, linkTo, startSession });
      res.redirect(linkTo ? '/profile?linked=linkedin' : out.new ? '/welcome' : '/home');
    } catch {
      res.redirect(linkTo ? '/profile?error=linkedin' : '/login?error=linkedin');
    }
  }));

  api.get('/me/logins', requireAuth, wrap(async (req, res) => {
    const rows = await q('SELECT id, provider, email, kind, created_at FROM user_logins WHERE user_id = $1 ORDER BY created_at', [req.userId]);
    const u = await one('SELECT password_hash IS NOT NULL AS has_password FROM users WHERE id = $1', [req.userId]);
    res.json({ logins: rows, has_password: u.has_password, config: authConfig() });
  }));

  api.delete('/me/logins/:id', requireAuth, wrap(async (req, res) => {
    const rows = await q('SELECT id FROM user_logins WHERE user_id = $1', [req.userId]);
    const u = await one('SELECT password_hash IS NOT NULL AS has_password FROM users WHERE id = $1', [req.userId]);
    if (rows.length + (u.has_password ? 1 : 0) <= 1) return res.status(400).json({ error: 'Keep at least one way to sign in' });
    await q('DELETE FROM user_logins WHERE id = $1 AND user_id = $2', [req.params.id, req.userId]);
    res.json({ ok: true });
  }));
}
