import express from 'express';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { q, one } from './db.js';
import { currentMatch, loadProfile, scorePair, periodLabel } from './matching.js';
import { statsFor } from './stats.js';
import { createDemoUser } from './seed.js';
import { writeReason } from './ai.js';
import { mountAuth, verifyByEmailDomains } from './auth.js';
import { matchEmailFor, emailEnabled, notifyCantMakeIt, notifyNeedInterest } from './email.js';
import { mountRamadan, mentorshipFor, mentorshipView, currentWeek, RAMADAN_YEAR, chatsDone, UNLOCK_CHATS } from './ramadan.js';

export const api = express.Router();
const COOKIE = 'wfg_session';

// ---------- helpers ----------
const cleanList = (v) =>
  [...new Set((Array.isArray(v) ? v : String(v || '').split(','))
    .map((s) => String(s).trim()).filter(Boolean).map((s) => s.slice(0, 60)))].slice(0, 20);
const str = (v, max = 500) => (v == null ? null : String(v).trim().slice(0, max) || null);

function publicUser(u) {
  if (!u) return null;
  const { password_hash, email, is_demo, ...rest } = u;
  return rest;
}

async function memberships(userIds) {
  if (!userIds.length) return [];
  return q(
    `SELECT m.*, o.name AS org_name, o.kind, o.city AS org_city, o.state AS org_state, o.network,
            v.name AS verified_by_name
       FROM memberships m JOIN orgs o ON o.id = m.org_id LEFT JOIN users v ON v.id = m.verified_by
      WHERE m.user_id = ANY($1::int[])
      ORDER BY m.status, o.name`,
    [userIds]
  );
}

async function withMemberships(users) {
  const mems = await memberships(users.map((u) => u.id));
  return users.map((u) => ({ ...publicUser(u), memberships: mems.filter((m) => m.user_id === u.id) }));
}

// A demo copy sees its own private vouches as verified (see demo_vouches in schema.sql).
async function demoVouchedIds(userId) {
  const rows = await q('SELECT membership_id FROM demo_vouches WHERE demo_user_id = $1', [userId]);
  return new Set(rows.map((r) => r.membership_id));
}
function applyDemoVouches(mems, vouched, meName) {
  for (const m of mems) {
    if (!m.verified_via && vouched.has(m.id)) Object.assign(m, { verified_via: 'peer', verified_by_name: meName });
  }
}

async function startSession(res, userId) {
  const token = crypto.randomBytes(24).toString('hex');
  await q('INSERT INTO sessions (token, user_id) VALUES ($1, $2)', [token, userId]);
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });
}

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

async function auth(req, res, next) {
  const token = req.cookies?.[COOKIE];
  if (!token) return res.status(401).json({ error: 'Not signed in' });
  const row = await one('SELECT user_id FROM sessions WHERE token = $1', [token]);
  if (!row) return res.status(401).json({ error: 'Session expired' });
  req.userId = row.user_id;
  next();
}
const requireAuth = wrap(auth);

async function sessionUserId(req) {
  const token = req.cookies?.[COOKIE];
  if (!token) return null;
  return (await one('SELECT user_id FROM sessions WHERE token = $1', [token]))?.user_id || null;
}

async function matchView(m, meId) {
  const otherId = m.user_a === meId ? m.user_b : m.user_a;
  const otherRow = await one('SELECT * FROM users WHERE id = $1', [otherId]);
  const [other] = await withMemberships([otherRow]);
  const refl = await q(
    `SELECT r.*, u.name AS author FROM reflections r JOIN users u ON u.id = r.user_id
      WHERE r.match_id = $1 ORDER BY r.created_at`,
    [m.id]
  );
  // Suggested matches are mutual; the other person sees a reason written from their side.
  const flip = m.user_b === meId && m.source === 'suggested' && m.reason_b;
  const view = flip ? { ...m, reason: m.reason_b, reason_ai: m.reason_b_ai } : m;
  delete view.reason_b; delete view.reason_b_ai;
  // Matched people can reach each other: a monthly match is fixed for both, and a
  // direct request once it's accepted. Sample and demo members have no real inbox.
  const connected = m.source === 'suggested' || m.status !== 'suggested';
  const sample = otherRow.is_demo || /@workforgood\.app$/i.test(otherRow.email || '');
  const contact = connected ? { email: sample ? null : otherRow.email, sample } : null;
  const cantMake = m.cant_make_it_by
    ? { by_me: m.cant_make_it_by === meId, note: m.cant_make_it_note, at: m.cant_make_it_at }
    : null;
  return { ...view, other, contact, cant_make_it: cantMake, reflections: refl, initiated_by_me: m.user_a === meId };
}

// ---------- auth ----------
api.post('/auth/signup', wrap(async (req, res) => {
  const name = str(req.body.name, 80);
  const email = str(req.body.email, 120)?.toLowerCase();
  const password = String(req.body.password || '');
  if (!name || !email || !/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: 'Name and a valid email are required' });
  if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });
  if (await one('SELECT id FROM users WHERE email = $1', [email])) return res.status(409).json({ error: 'An account with that email already exists' });
  const hash = await bcrypt.hash(password, 10);
  const u = await one('INSERT INTO users (email, password_hash, name) VALUES ($1,$2,$3) RETURNING id', [email, hash, name]);
  await startSession(res, u.id);
  res.json({ ok: true });
}));

api.post('/auth/login', wrap(async (req, res) => {
  const email = str(req.body.email, 120)?.toLowerCase();
  const u = email && (await one('SELECT * FROM users WHERE email = $1', [email]));
  if (u && !u.password_hash) return res.status(401).json({ error: 'This account signs in with Google or LinkedIn' });
  if (!u || !(await bcrypt.compare(String(req.body.password || ''), u.password_hash))) {
    return res.status(401).json({ error: 'Wrong email or password' });
  }
  await startSession(res, u.id);
  res.json({ ok: true });
}));

// One-click demo: a fresh private copy of the demo persona for each visitor,
// so judges never trip over each other's clicks. Old copies are cleaned up.
api.post('/auth/demo', wrap(async (req, res) => {
  await q(`DELETE FROM users WHERE is_demo = true AND email LIKE 'demo+%' AND created_at < now() - interval '3 days'`);
  const lockedHash = await bcrypt.hash(crypto.randomBytes(16).toString('hex'), 6);
  const u = await createDemoUser(`demo+${crypto.randomBytes(6).toString('hex')}@workforgood.app`, lockedHash);
  // Guided demo: start Sara at onboarding, which then fills in her answers on screen.
  if (req.body?.guided) await q('UPDATE users SET onboarded = false WHERE id = $1', [u.id]);
  await startSession(res, u.id);
  res.json({ ok: true });
}));

api.post('/auth/logout', wrap(async (req, res) => {
  const token = req.cookies?.[COOKIE];
  if (token) await q('DELETE FROM sessions WHERE token = $1', [token]);
  res.clearCookie(COOKIE);
  res.json({ ok: true });
}));

// ---------- me ----------
api.get('/me', requireAuth, wrap(async (req, res) => {
  const u = await one('SELECT * FROM users WHERE id = $1', [req.userId]);
  const [me] = await withMemberships([u]);
  res.json({ ...me, email: u.email, is_demo: u.is_demo });
}));

const PROFILE_FIELDS = ['name', 'headline', 'linkedin_url', 'city', 'community_work'];
const LIST_FIELDS = ['skills', 'interests', 'can_mentor', 'wants_to_learn'];

async function updateProfile(userId, body) {
  const sets = [];
  const vals = [];
  for (const f of PROFILE_FIELDS) {
    if (f in body) {
      let v = str(body[f], f === 'community_work' ? 1200 : 200);
      if (f === 'linkedin_url' && v && !/^https?:\/\//i.test(v)) v = `https://${v}`;
      if (f === 'name' && !v) continue;
      vals.push(v); sets.push(`${f} = $${vals.length}`);
    }
  }
  for (const f of LIST_FIELDS) {
    if (f in body) { vals.push(cleanList(body[f])); sets.push(`${f} = $${vals.length}`); }
  }
  if ('cadence' in body && body.cadence === 'monthly') {
    vals.push(body.cadence); sets.push(`cadence = $${vals.length}`);
  }
  if ('match_style' in body && ['balanced', 'similar', 'learn', 'mentor', 'interests', 'random'].includes(body.match_style)) {
    vals.push(body.match_style); sets.push(`match_style = $${vals.length}`);
  }
  if (!sets.length) return;
  vals.push(userId);
  await q(`UPDATE users SET ${sets.join(', ')} WHERE id = $${vals.length}`, vals);
}

api.put('/me', requireAuth, wrap(async (req, res) => {
  await updateProfile(req.userId, req.body || {});
  res.json({ ok: true });
}));

async function joinOrg(userId, orgId, body) {
  const status = body.status === 'alumni' ? 'alumni' : 'current';
  const since = parseInt(body.since_year, 10) || null;
  const until = status === 'alumni' ? parseInt(body.until_year, 10) || null : null;
  await q(
    `INSERT INTO memberships (user_id, org_id, role, status, since_year, until_year)
     VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (user_id, org_id) DO UPDATE SET role = EXCLUDED.role, status = EXCLUDED.status,
       since_year = EXCLUDED.since_year, until_year = EXCLUDED.until_year`,
    [userId, orgId, str(body.role, 80), status, since, until]
  );
  // The person who added the organization is verified for it, so they can verify others right away.
  await q(
    `UPDATE memberships m SET verified_via = 'founder', verified_at = now(), verified_by = NULL
       FROM orgs o WHERE o.id = m.org_id AND m.user_id = $1 AND m.org_id = $2
        AND o.created_by = $1 AND m.verified_via IS NULL`,
    [userId, orgId]
  );
  await verifyByEmailDomains(userId);
}

api.post('/me/onboard', requireAuth, wrap(async (req, res) => {
  const b = req.body || {};
  await updateProfile(req.userId, b);
  for (const m of (b.memberships || []).slice(0, 5)) {
    let orgId = parseInt(m.org_id, 10);
    if (!orgId && m.new_org?.name) {
      const o = await createOrg(m.new_org, req.userId);
      orgId = o.id;
    }
    if (orgId) await joinOrg(req.userId, orgId, m);
  }
  await q('UPDATE users SET onboarded = true WHERE id = $1', [req.userId]);
  res.json({ ok: true });
}));

// ---------- orgs ----------
const cleanDomain = (d) => {
  const v = String(d || '').trim().toLowerCase().replace(/^@/, '').replace(/^https?:\/\//, '').split('/')[0];
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(v) ? v : null;
};
const ORG_KINDS = ['chapter', 'national_team', 'sunday_school', 'msa', 'relief', 'masjid'];

async function createOrg(o, userId) {
  const name = str(o.name, 120);
  if (!name) throw Object.assign(new Error('Organization name is required'), { status: 400 });
  const kind = ORG_KINDS.includes(o.kind) ? o.kind : 'masjid';
  const domain = cleanDomain(o.email_domain);
  const code = crypto.randomBytes(3).toString('hex').toUpperCase();
  return one(
    `INSERT INTO orgs (name, kind, network, city, state, blurb, invite_code, email_domain, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [name, kind, str(o.network, 80), str(o.city, 80), str(o.state, 40), str(o.blurb, 400), code, domain, userId || null]
  );
}

api.get('/orgs', requireAuth, wrap(async (req, res) => {
  const rows = await q(
    `SELECT o.id, o.name, o.kind, o.network, o.city, o.state, o.blurb,
            count(m.id) FILTER (WHERE m.status = 'current')::int AS current_count,
            count(m.id) FILTER (WHERE m.status = 'alumni')::int AS alumni_count
       FROM orgs o LEFT JOIN memberships m ON m.org_id = o.id
        AND m.user_id NOT IN (SELECT id FROM users WHERE is_demo = true)
      GROUP BY o.id ORDER BY o.network NULLS LAST, o.name`
  );
  res.json(rows);
}));

api.post('/orgs', requireAuth, wrap(async (req, res) => {
  const b = req.body || {};
  const o = await createOrg(b, req.userId);
  // Adding an organization makes you its first member (and its founder).
  await joinOrg(req.userId, o.id, { status: b.status, role: b.role, since_year: b.since_year, until_year: b.until_year });
  res.json(o);
}));

api.get('/orgs/:id', requireAuth, wrap(async (req, res) => {
  const org = await one('SELECT id, name, kind, network, city, state, blurb, email_domain, created_by FROM orgs WHERE id = $1', [req.params.id]);
  if (!org) return res.status(404).json({ error: 'Not found' });
  const members = await q(
    `SELECT u.*, m.role, m.status AS member_status, m.since_year, m.until_year, m.verified_via, vb.name AS verified_by_name
       FROM memberships m JOIN users u ON u.id = m.user_id LEFT JOIN users vb ON vb.id = m.verified_by
      WHERE m.org_id = $1 AND (u.is_demo = false OR u.id = $2) ORDER BY u.name`,
    [org.id, req.userId]
  );
  const people = await withMemberships(members);
  const viewer = await one('SELECT name, is_demo FROM users WHERE id = $1', [req.userId]);
  if (viewer.is_demo) {
    const vouched = await demoVouchedIds(req.userId);
    const memIds = await q('SELECT id, user_id FROM memberships WHERE org_id = $1', [org.id]);
    for (const m of members) {
      const mid = memIds.find((x) => x.user_id === m.id)?.id;
      if (!m.verified_via && vouched.has(mid)) Object.assign(m, { verified_via: 'peer', verified_by_name: viewer.name });
    }
  }
  const needs = await q('SELECT * FROM needs WHERE org_id = $1 ORDER BY created_at DESC', [org.id]);
  const sameKind = await q(
    `SELECT o.id, o.name, o.city, o.state, count(m.id)::int AS people
       FROM orgs o LEFT JOIN memberships m ON m.org_id = o.id
      WHERE o.kind = $1 AND o.id <> $2 GROUP BY o.id ORDER BY people DESC LIMIT 6`,
    [org.kind, org.id]
  );
  const mine = await one('SELECT * FROM memberships WHERE user_id = $1 AND org_id = $2', [req.userId, org.id]);
  res.json({
    org,
    current: people.filter((p, i) => members[i].member_status === 'current'),
    alumni: people.filter((p, i) => members[i].member_status === 'alumni'),
    roles: Object.fromEntries(members.map((m) => [m.id, { role: m.role, since_year: m.since_year, until_year: m.until_year, verified_via: m.verified_via, verified_by_name: m.verified_by_name, founder: m.id === org.created_by }])),
    can_verify: !!mine?.verified_via,
    needs,
    similar: sameKind,
    my_membership: mine,
    invite_code: mine ? (await one('SELECT invite_code FROM orgs WHERE id = $1', [org.id])).invite_code : null,
  });
}));

api.post('/orgs/:id/join', requireAuth, wrap(async (req, res) => {
  const org = await one('SELECT id FROM orgs WHERE id = $1', [req.params.id]);
  if (!org) return res.status(404).json({ error: 'Not found' });
  await joinOrg(req.userId, org.id, req.body || {});
  res.json({ ok: true });
}));

// A member whose own affiliation is verified can verify another member's. No admin needed.
api.post('/orgs/:id/verify/:userId', requireAuth, wrap(async (req, res) => {
  const orgId = parseInt(req.params.id, 10);
  const targetId = parseInt(req.params.userId, 10);
  if (targetId === req.userId) return res.status(400).json({ error: 'Ask another verified member to verify you' });
  const mine = await one('SELECT verified_via FROM memberships WHERE user_id = $1 AND org_id = $2', [req.userId, orgId]);
  if (!mine?.verified_via) return res.status(403).json({ error: 'Only members whose own affiliation is verified can verify others' });
  const theirs = await one('SELECT id, verified_via FROM memberships WHERE user_id = $1 AND org_id = $2', [targetId, orgId]);
  if (!theirs) return res.status(404).json({ error: 'They have not added this organization' });
  const me = await one('SELECT is_demo FROM users WHERE id = $1', [req.userId]);
  if (me.is_demo) {
    await q('INSERT INTO demo_vouches (demo_user_id, membership_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [req.userId, theirs.id]);
  } else if (!theirs.verified_via) {
    await q("UPDATE memberships SET verified_via = 'peer', verified_by = $2, verified_at = now() WHERE id = $1", [theirs.id, req.userId]);
  }
  res.json({ ok: true });
}));

// Verified members can set the email domain that auto-verifies new members (e.g. youngmuslims.com).
api.put('/orgs/:id/domain', requireAuth, wrap(async (req, res) => {
  const mine = await one('SELECT verified_via FROM memberships WHERE user_id = $1 AND org_id = $2', [req.userId, req.params.id]);
  if (!mine?.verified_via) return res.status(403).json({ error: 'Only verified members can set the email domain' });
  const domain = req.body.email_domain ? cleanDomain(req.body.email_domain) : null;
  if (req.body.email_domain && !domain) return res.status(400).json({ error: 'Enter a domain like example.org' });
  await q('UPDATE orgs SET email_domain = $2 WHERE id = $1', [req.params.id, domain]);
  res.json({ email_domain: domain });
}));

// Public: who is this invite link for?
api.get('/invite/:code', wrap(async (req, res) => {
  const org = await one('SELECT id, name, kind, city, state, network FROM orgs WHERE invite_code = $1', [String(req.params.code).toUpperCase()]);
  if (!org) return res.status(404).json({ error: 'That invite link is not valid' });
  res.json(org);
}));

// Organizations ranked by coffee chats their people completed in the last 30 days.
async function leaderboard() {
  return q(
    `SELECT o.id, o.name, o.kind, count(DISTINCT mt.id)::int AS chats
       FROM orgs o
       JOIN memberships m ON m.org_id = o.id
       JOIN users u ON u.id = m.user_id AND u.is_demo = false
       JOIN matches mt ON (mt.user_a = u.id OR mt.user_b = u.id) AND mt.status = 'done'
        AND mt.completed_at > now() - interval '30 days'
      GROUP BY o.id ORDER BY chats DESC, o.name LIMIT 5`
  );
}

async function ramadanSummary(userId) {
  const mine = await mentorshipFor(userId);
  const asks = await q(
    `SELECT r.id, u.name AS mentee_name FROM ramadan_mentorships r JOIN users u ON u.id = r.mentee_id
      WHERE r.ramadan_year = $1 AND r.mentor_id = $2 AND r.status = 'requested'`,
    [RAMADAN_YEAR, userId]
  );
  return { current_week: currentWeek(), mine: mine ? await mentorshipView(mine) : null, asks, chats_done: await chatsDone(userId), unlock_after: UNLOCK_CHATS };
}

// ---------- home / matches ----------
api.get('/home', requireAuth, wrap(async (req, res) => {
  const me = await loadProfile(req.userId);
  const { match, period_key } = await currentMatch(req.userId);
  const stats = await statsFor(me);
  const upcoming = await q(
    `SELECT * FROM matches WHERE (user_a = $1 OR user_b = $1) AND status IN ('accepted','scheduled')
      ORDER BY scheduled_at NULLS LAST, created_at DESC LIMIT 6`,
    [req.userId]
  );
  const incoming = await q(
    `SELECT * FROM matches WHERE user_b = $1 AND source = 'request' AND status = 'suggested' ORDER BY created_at DESC`,
    [req.userId]
  );
  res.json({
    match: match ? await matchView(match, req.userId) : null,
    period_key,
    period_label: periodLabel(me.cadence),
    stats,
    upcoming: await Promise.all(upcoming.filter((u) => !match || u.id !== match.id).map((m) => matchView(m, req.userId))),
    incoming: await Promise.all(incoming.map((m) => matchView(m, req.userId))),
    leaderboard: await leaderboard(),
    ramadan: await ramadanSummary(req.userId),
  });
}));

// Preview of this round's monthly match email, as the signed-in person would get it.
api.get('/email/preview', requireAuth, wrap(async (req, res) => {
  const mail = await matchEmailFor(req.userId);
  if (!mail) return res.status(404).send('No match this round yet, so there is no email to preview.');
  const note = `<div style="font-family:Arial,sans-serif;font-size:13px;background:#16294F;color:#fff;padding:10px 16px">Preview of the monthly email · Subject: <strong>${mail.subject.replace(/</g, '&lt;')}</strong>${emailEnabled() ? '' : ' · Sending is off until an email key is set'}</div>`;
  res.set('Content-Type', 'text/html; charset=utf-8');
  res.send(mail.html.replace(/(<body[^>]*>)/, `$1${note}`));
}));

api.get('/matches', requireAuth, wrap(async (req, res) => {
  const rows = await q(
    `SELECT * FROM matches WHERE (user_a = $1 OR user_b = $1) AND status <> 'skipped'
      ORDER BY CASE status WHEN 'scheduled' THEN 0 WHEN 'accepted' THEN 1 WHEN 'suggested' THEN 2 ELSE 3 END,
               coalesce(completed_at, scheduled_at, created_at) DESC`,
    [req.userId]
  );
  res.json(await Promise.all(rows.map((m) => matchView(m, req.userId))));
}));

async function myMatch(req, res) {
  const m = await one('SELECT * FROM matches WHERE id = $1 AND (user_a = $2 OR user_b = $2)', [req.params.id, req.userId]);
  if (!m) res.status(404).json({ error: 'Chat not found' });
  return m;
}

// Calendar invite for a scheduled chat.
api.get('/matches/:id/ics', requireAuth, wrap(async (req, res) => {
  const m = await myMatch(req, res); if (!m) return;
  if (!m.scheduled_at) return res.status(400).json({ error: 'Pick a time first' });
  const other = await one('SELECT name FROM users WHERE id = $1', [m.user_a === req.userId ? m.user_b : m.user_a]);
  const fmt = (d) => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const start = new Date(m.scheduled_at);
  const esc = (t) => String(t || '').replace(/[,;\\]/g, (c) => '\\' + c).replace(/\r?\n/g, ' ');
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Work for Good//Coffee chat//EN', 'BEGIN:VEVENT',
    `UID:wfg-${m.id}@workforgood.app`, `DTSTAMP:${fmt(new Date())}`, `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(start.getTime() + 30 * 60000)}`, `SUMMARY:${esc(`Coffee chat with ${other.name}`)}`,
    `DESCRIPTION:${esc(`${m.reason || ''} ${m.meeting_link || ''}`)}`,
    m.meeting_link ? `URL:${m.meeting_link}` : null, 'END:VEVENT', 'END:VCALENDAR',
  ].filter(Boolean).join('\r\n');
  res.set('Content-Type', 'text/calendar; charset=utf-8');
  res.set('Content-Disposition', `attachment; filename="coffee-chat-${m.id}.ics"`);
  res.send(ics);
}));

api.post('/matches/:id/accept', requireAuth, wrap(async (req, res) => {
  const m = await myMatch(req, res); if (!m) return;
  await q(`UPDATE matches SET status = 'accepted' WHERE id = $1 AND status = 'suggested'`, [m.id]);
  res.json(await matchView(await one('SELECT * FROM matches WHERE id=$1', [m.id]), req.userId));
}));

// Monthly matches can't be skipped or swapped. The only thing you can turn down
// is a direct chat request someone else sent you.
api.post('/matches/:id/decline', requireAuth, wrap(async (req, res) => {
  const m = await myMatch(req, res); if (!m) return;
  if (m.source !== 'request' || m.user_b !== req.userId || m.status !== 'suggested') {
    return res.status(400).json({ error: "Monthly matches can't be skipped" });
  }
  await q(`UPDATE matches SET status = 'skipped' WHERE id = $1`, [m.id]);
  res.json({ ok: true });
}));

api.post('/matches/:id/schedule', requireAuth, wrap(async (req, res) => {
  const m = await myMatch(req, res); if (!m) return;
  const when = new Date(req.body.scheduled_at);
  if (isNaN(when)) return res.status(400).json({ error: 'Pick a date and time' });
  let link = str(req.body.meeting_link, 300);
  if (link && !/^https?:\/\//i.test(link)) link = `https://${link}`;
  await q(`UPDATE matches SET status = 'scheduled', scheduled_at = $2, meeting_link = $3 WHERE id = $1`, [m.id, when.toISOString(), link]);
  res.json(await matchView(await one('SELECT * FROM matches WHERE id=$1', [m.id]), req.userId));
}));

// "Can't make it": tells your match you can't meet this round, with an optional
// note. A chat missed this way has an excuse, so it doesn't count toward the
// missed-chats limit.
api.post('/matches/:id/cant-make-it', requireAuth, wrap(async (req, res) => {
  const m = await myMatch(req, res); if (!m) return;
  if (m.status === 'done') return res.status(400).json({ error: 'This chat already happened' });
  const note = str(req.body.note, 500);
  await q(`UPDATE matches SET cant_make_it_by = $2, cant_make_it_note = $3, cant_make_it_at = now() WHERE id = $1`, [m.id, req.userId, note]);
  const otherId = m.user_a === req.userId ? m.user_b : m.user_a;
  notifyCantMakeIt(req.userId, otherId, note).catch((e) => console.warn('[email]', e.message));
  res.json(await matchView(await one('SELECT * FROM matches WHERE id=$1', [m.id]), req.userId));
}));

api.post('/matches/:id/done', requireAuth, wrap(async (req, res) => {
  const m = await myMatch(req, res); if (!m) return;
  if (m.status !== 'done') await q(`UPDATE matches SET status = 'done', completed_at = now() WHERE id = $1`, [m.id]);
  const body = str(req.body.reflection, 1500);
  if (body) await q('INSERT INTO reflections (match_id, user_id, body) VALUES ($1,$2,$3)', [m.id, req.userId, body]);
  res.json(await matchView(await one('SELECT * FROM matches WHERE id=$1', [m.id]), req.userId));
}));

api.post('/matches/request', requireAuth, wrap(async (req, res) => {
  const otherId = parseInt(req.body.user_id, 10);
  if (!otherId || otherId === req.userId) return res.status(400).json({ error: 'Pick someone to chat with' });
  const open = await one(
    `SELECT * FROM matches WHERE status IN ('suggested','accepted','scheduled')
       AND ((user_a=$1 AND user_b=$2) OR (user_a=$2 AND user_b=$1)) LIMIT 1`,
    [req.userId, otherId]
  );
  if (open) return res.json(await matchView(open, req.userId));
  const me = await loadProfile(req.userId);
  const them = await loadProfile(otherId);
  if (!them) return res.status(404).json({ error: 'Not found' });
  const { reason: template } = scorePair(me, them, me.match_style);
  const { reason, ai } = await writeReason(me, them, template);
  const m = await one(
    `INSERT INTO matches (user_a, user_b, source, reason, reason_ai, status) VALUES ($1,$2,'request',$3,$4,'accepted') RETURNING *`,
    [req.userId, otherId, reason, ai]
  );
  res.json(await matchView(m, req.userId));
}));

// ---------- people ----------
api.get('/people', requireAuth, wrap(async (req, res) => {
  const { q: text, org, kind, status, skill } = req.query;
  const where = ['u.onboarded = true', 'u.is_demo = false', 'u.id <> $1'];
  const vals = [req.userId];
  if (text) {
    vals.push(`%${String(text).toLowerCase()}%`);
    where.push(`(lower(u.name) LIKE $${vals.length} OR lower(coalesce(u.headline,'')) LIKE $${vals.length}
      OR lower(coalesce(u.community_work,'')) LIKE $${vals.length}
      OR lower(array_to_string(u.skills || u.interests || u.can_mentor, ' ')) LIKE $${vals.length})`);
  }
  if (org || kind || status) {
    const sub = [];
    if (org) { vals.push(parseInt(org, 10)); sub.push(`m.org_id = $${vals.length}`); }
    if (kind) { vals.push(kind); sub.push(`o.kind = $${vals.length}`); }
    if (status) { vals.push(status); sub.push(`m.status = $${vals.length}`); }
    where.push(`EXISTS (SELECT 1 FROM memberships m JOIN orgs o ON o.id = m.org_id WHERE m.user_id = u.id AND ${sub.join(' AND ')})`);
  }
  if (skill) {
    vals.push(String(skill).toLowerCase());
    where.push(`EXISTS (SELECT 1 FROM unnest(u.skills || u.can_mentor) s WHERE lower(s) = $${vals.length})`);
  }
  const users = await q(`SELECT u.* FROM users u WHERE ${where.join(' AND ')} ORDER BY u.name LIMIT 200`, vals);
  const me = await loadProfile(req.userId);
  const people = await withMemberships(users);
  for (const p of people) {
    const { score, reason } = scorePair(me, { ...p, memberships: p.memberships }, 'balanced');
    p.fit = score; p.reason = reason;
  }
  res.json(people);
}));

api.get('/people/:id', requireAuth, wrap(async (req, res) => {
  const u = await one('SELECT * FROM users WHERE id = $1', [req.params.id]);
  if (!u) return res.status(404).json({ error: 'Not found' });
  const [p] = await withMemberships([u]);
  const me = await loadProfile(req.userId);
  if (me.is_demo) applyDemoVouches(p.memberships, await demoVouchedIds(req.userId), me.name);
  const { reason } = scorePair(me, { ...p }, 'balanced');
  const chats = await q(
    `SELECT id, status FROM matches WHERE ((user_a=$1 AND user_b=$2) OR (user_a=$2 AND user_b=$1)) AND status <> 'skipped'
      ORDER BY created_at DESC`,
    [req.userId, u.id]
  );
  res.json({ ...p, reason, chats });
}));

// ---------- needs (give back) ----------
api.get('/needs', requireAuth, wrap(async (req, res) => {
  const me = await loadProfile(req.userId);
  const rows = await q(
    `SELECT n.*, o.name AS org_name, o.kind AS org_kind, o.city AS org_city, o.state AS org_state,
            (SELECT count(*)::int FROM need_interest i WHERE i.need_id = n.id) AS interested_count,
            EXISTS (SELECT 1 FROM need_interest i WHERE i.need_id = n.id AND i.user_id = $1) AS i_am_interested
       FROM needs n JOIN orgs o ON o.id = n.org_id ORDER BY n.created_at DESC`,
    [req.userId]
  );
  const mySkills = new Set([...(me.skills || []), ...(me.can_mentor || [])].map((s) => s.toLowerCase()));
  const myOrgs = new Set(me.memberships.map((m) => m.org_id));
  // Members of the posting organization see who raised a hand, and how to reach them.
  const mineIds = rows.filter((n) => myOrgs.has(n.org_id)).map((n) => n.id);
  const helpers = mineIds.length ? await q(
    `SELECT i.need_id, u.id, u.name, u.headline, u.email, u.is_demo FROM need_interest i JOIN users u ON u.id = i.user_id
      WHERE i.need_id = ANY($1::int[]) ORDER BY i.need_id, u.name`, [mineIds]) : [];
  for (const n of rows) {
    n.matching_skills = (n.skills || []).filter((s) => mySkills.has(s.toLowerCase()));
    n.my_org = myOrgs.has(n.org_id);
    n.fit = n.matching_skills.length * 2 + (n.my_org ? 1 : 0);
    if (n.my_org) {
      n.helpers = helpers.filter((h) => h.need_id === n.id).map((h) => ({
        id: h.id, name: h.name, headline: h.headline,
        email: h.is_demo || /@workforgood\.app$/i.test(h.email || '') ? null : h.email,
      }));
    }
  }
  rows.sort((a, b) => b.fit - a.fit || new Date(b.created_at) - new Date(a.created_at));
  res.json(rows);
}));

api.post('/needs', requireAuth, wrap(async (req, res) => {
  const orgId = parseInt(req.body.org_id, 10);
  const mem = await one('SELECT 1 FROM memberships WHERE user_id = $1 AND org_id = $2', [req.userId, orgId]);
  if (!mem) return res.status(403).json({ error: 'You can only post needs for an organization you belong to' });
  const title = str(req.body.title, 140);
  if (!title) return res.status(400).json({ error: 'Give the need a title' });
  const commitment = ['one-off', 'event', 'ongoing'].includes(req.body.commitment) ? req.body.commitment : 'one-off';
  const n = await one(
    `INSERT INTO needs (org_id, posted_by, title, description, skills, commitment) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [orgId, req.userId, title, str(req.body.description, 1500), cleanList(req.body.skills), commitment]
  );
  res.json(n);
}));

api.post('/needs/:id/interest', requireAuth, wrap(async (req, res) => {
  const existing = await one('SELECT 1 FROM need_interest WHERE need_id = $1 AND user_id = $2', [req.params.id, req.userId]);
  if (existing) await q('DELETE FROM need_interest WHERE need_id = $1 AND user_id = $2', [req.params.id, req.userId]);
  else {
    await q('INSERT INTO need_interest (need_id, user_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [req.params.id, req.userId]);
    notifyNeedInterest(parseInt(req.params.id, 10), req.userId).catch((e) => console.warn('[email]', e.message));
  }
  res.json({ interested: !existing });
}));

mountRamadan(api, { requireAuth, wrap, str, cleanList });
mountAuth(api, { wrap, requireAuth, startSession, sessionUserId });

// ---------- meta ----------
api.get('/meta', wrap(async (req, res) => {
  const rows = await q(`SELECT unnest(skills || can_mentor || wants_to_learn) AS s FROM users`);
  const ints = await q(`SELECT unnest(interests) AS s FROM users`);
  const count = (xs) => {
    const c = {};
    for (const { s } of xs) c[s] = (c[s] || 0) + 1;
    return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k]) => k).slice(0, 40);
  };
  res.json({ skills: count(rows), interests: count(ints), org_kinds: ORG_KINDS });
}));

api.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Something went wrong' });
});
