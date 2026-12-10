// Ramadan accountability mentor: a one-time program, not a recurring match.
// Before Ramadan each person picks ONE mentor. Together they set up to three
// goals, then check in once a week for the four weeks of the month.
import { q, one } from './db.js';
import { loadProfile, scorePair } from './matching.js';

export const RAMADAN_YEAR = 1448; // AH
export const RAMADAN_START = new Date('2027-02-08T00:00:00Z');
export const RAMADAN_WEEKS = 4;
const DAY = 24 * 60 * 60 * 1000;
const MAX_MENTEES = 3;

// 0 = kickoff (before Ramadan), 1-4 = weeks of Ramadan, 5 = finished.
export function currentWeek(now = Date.now()) {
  if (now < RAMADAN_START.getTime()) return 0;
  return Math.min(RAMADAN_WEEKS + 1, Math.floor((now - RAMADAN_START.getTime()) / (7 * DAY)) + 1);
}

export const isSampleUser = (u) => /^sample\d+@workforgood\.app$/.test(u?.email || '');

async function person(id) {
  const u = await one(
    `SELECT id, name, headline, city, linkedin_url, can_mentor, skills FROM users WHERE id = $1`,
    [id]
  );
  if (!u) return null;
  u.memberships = await q(
    `SELECT m.org_id, m.role, m.status, o.name AS org_name, o.kind FROM memberships m
       JOIN orgs o ON o.id = m.org_id WHERE m.user_id = $1 ORDER BY m.status, o.name`,
    [id]
  );
  return u;
}

export async function mentorshipView(m) {
  const [mentee, mentor] = await Promise.all([person(m.mentee_id), person(m.mentor_id)]);
  const checkins = await q(
    `SELECT c.*, u.name AS author FROM ramadan_checkins c JOIN users u ON u.id = c.author_id
      WHERE c.mentorship_id = $1 ORDER BY c.week, c.created_at`,
    [m.id]
  );
  return { ...m, mentee, mentor, checkins };
}

export async function mentorshipFor(userId) {
  return one(
    `SELECT * FROM ramadan_mentorships WHERE ramadan_year = $1 AND mentee_id = $2 AND status <> 'declined'
      ORDER BY id DESC LIMIT 1`,
    [RAMADAN_YEAR, userId]
  );
}

// Who would make a good Ramadan mentor for me? Favor people who can teach what
// I want to learn, people I've already had coffee with, and people with room.
async function suggestMentors(userId, limit = 6) {
  const me = await loadProfile(userId);
  const rows = await q(
    `SELECT u.* FROM users u WHERE u.onboarded = true AND u.is_demo = false AND u.id <> $1
        AND cardinality(u.can_mentor) > 0
        AND (SELECT count(*) FROM ramadan_mentorships r JOIN users me ON me.id = r.mentee_id
              WHERE r.mentor_id = u.id AND r.ramadan_year = $2 AND r.status <> 'declined'
                AND me.is_demo = false) < $3`,
    [userId, RAMADAN_YEAR, MAX_MENTEES]
  );
  if (!rows.length) return [];
  const mems = await q(
    `SELECT m.*, o.name AS org_name, o.kind FROM memberships m JOIN orgs o ON o.id = m.org_id
      WHERE m.user_id = ANY($1::int[])`,
    [rows.map((r) => r.id)]
  );
  const chatted = new Set((await q(
    `SELECT CASE WHEN user_a = $1 THEN user_b ELSE user_a END AS id FROM matches
      WHERE (user_a = $1 OR user_b = $1) AND status = 'done'`,
    [userId]
  )).map((r) => r.id));
  const scored = rows.map((u) => {
    const them = { ...u, memberships: mems.filter((m) => m.user_id === u.id) };
    let { score, reason } = scorePair(me, them, 'learn');
    if (chatted.has(u.id)) {
      score += 4;
      reason = `You've already had coffee with ${u.name.split(' ')[0]}. ${reason}`;
    }
    return {
      id: u.id, name: u.name, headline: u.headline, city: u.city, can_mentor: u.can_mentor,
      memberships: them.memberships.map((m) => ({ org_id: m.org_id, org_name: m.org_name, status: m.status, role: m.role })),
      chatted: chatted.has(u.id), score, reason,
    };
  });
  scored.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  return scored.slice(0, limit);
}

// Choosing a partner unlocks after this many coffee chats: accountability works
// with someone you already know, so the network comes first.
export const UNLOCK_CHATS = 2;
export async function chatsDone(userId) {
  const [r] = await q(`SELECT count(*)::int AS n FROM matches WHERE (user_a = $1 OR user_b = $1) AND status = 'done'`, [userId]);
  return r.n;
}

export function mountRamadan(api, { requireAuth, wrap, str, cleanList }) {
  api.get('/ramadan', requireAuth, wrap(async (req, res) => {
    const mine = await mentorshipFor(req.userId);
    const mentoring = await q(
      `SELECT * FROM ramadan_mentorships WHERE ramadan_year = $1 AND mentor_id = $2 AND status <> 'declined'
        ORDER BY status DESC, created_at`,
      [RAMADAN_YEAR, req.userId]
    );
    const declined = await one(
      `SELECT r.id, u.name FROM ramadan_mentorships r JOIN users u ON u.id = r.mentor_id
        WHERE r.ramadan_year = $1 AND r.mentee_id = $2 AND r.status = 'declined' ORDER BY r.id DESC LIMIT 1`,
      [RAMADAN_YEAR, req.userId]
    );
    res.json({
      year: RAMADAN_YEAR,
      starts_at: RAMADAN_START.toISOString(),
      weeks: RAMADAN_WEEKS,
      current_week: currentWeek(),
      mine: mine ? await mentorshipView(mine) : null,
      last_declined: !mine && declined ? declined : null,
      mentoring: await Promise.all(mentoring.map(mentorshipView)),
      suggestions: mine ? [] : await suggestMentors(req.userId),
      chats_done: await chatsDone(req.userId),
      unlock_after: UNLOCK_CHATS,
    });
  }));

  // Ask one person to be my Ramadan mentor. Only one per Ramadan.
  api.post('/ramadan/mentor', requireAuth, wrap(async (req, res) => {
    if (currentWeek() > RAMADAN_WEEKS) return res.status(400).json({ error: 'This Ramadan has ended' });
    const mentorId = parseInt(req.body.mentor_id, 10);
    if (!mentorId || mentorId === req.userId) return res.status(400).json({ error: 'Pick a partner' });
    if ((await chatsDone(req.userId)) < UNLOCK_CHATS) {
      return res.status(403).json({ error: `Choosing a partner unlocks after ${UNLOCK_CHATS} coffee chats` });
    }
    if (await mentorshipFor(req.userId)) {
      return res.status(409).json({ error: 'You already have a Ramadan partner. It is one partner for the month.' });
    }
    const mentor = await one('SELECT id, email, is_demo FROM users WHERE id = $1 AND onboarded = true', [mentorId]);
    if (!mentor || mentor.is_demo) return res.status(404).json({ error: 'Partner not found' });
    const goals = cleanList(req.body.goals).map((g) => g.slice(0, 120)).slice(0, 3);
    if (!goals.length) return res.status(400).json({ error: 'Add at least one goal for the month' });
    // Sample people in the demo network say yes right away so the flow can be tried end to end.
    const autoAccept = isSampleUser(mentor);
    const m = await one(
      `INSERT INTO ramadan_mentorships (ramadan_year, mentee_id, mentor_id, status, goals, message, accepted_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [RAMADAN_YEAR, req.userId, mentorId, autoAccept ? 'active' : 'requested', goals,
        str(req.body.message, 600), autoAccept ? new Date().toISOString() : null]
    );
    res.json(await mentorshipView(m));
  }));

  async function loadMine(req, res) {
    const m = await one('SELECT * FROM ramadan_mentorships WHERE id = $1', [req.params.id]);
    if (!m || (m.mentee_id !== req.userId && m.mentor_id !== req.userId)) {
      res.status(404).json({ error: 'Not found' });
      return null;
    }
    return m;
  }

  // The mentor answers a request.
  api.post('/ramadan/:id/respond', requireAuth, wrap(async (req, res) => {
    const m = await loadMine(req, res); if (!m) return;
    if (m.mentor_id !== req.userId) return res.status(403).json({ error: 'Only the mentor can answer this' });
    if (m.status !== 'requested') return res.status(400).json({ error: 'Already answered' });
    const accept = !!req.body.accept;
    await q(
      `UPDATE ramadan_mentorships SET status = $2, accepted_at = CASE WHEN $2 = 'active' THEN now() ELSE NULL END WHERE id = $1`,
      [m.id, accept ? 'active' : 'declined']
    );
    res.json(await mentorshipView(await one('SELECT * FROM ramadan_mentorships WHERE id = $1', [m.id])));
  }));

  // The mentee can withdraw a request the mentor hasn't answered yet, then pick someone else.
  api.post('/ramadan/:id/withdraw', requireAuth, wrap(async (req, res) => {
    const m = await loadMine(req, res); if (!m) return;
    if (m.mentee_id !== req.userId || m.status !== 'requested') {
      return res.status(400).json({ error: 'Only a request that is still waiting can be withdrawn' });
    }
    await q('DELETE FROM ramadan_mentorships WHERE id = $1', [m.id]);
    res.json({ ok: true });
  }));

  // Weekly check-in. Week 0 is the kickoff; weeks unlock as Ramadan goes on.
  api.post('/ramadan/:id/checkin', requireAuth, wrap(async (req, res) => {
    const m = await loadMine(req, res); if (!m) return;
    if (m.status !== 'active') return res.status(400).json({ error: 'Your partner needs to accept first' });
    const week = parseInt(req.body.week, 10);
    if (!(week >= 0 && week <= RAMADAN_WEEKS)) return res.status(400).json({ error: 'Pick a week' });
    if (week > currentWeek()) return res.status(400).json({ error: 'That week has not started yet' });
    const note = str(req.body.note, 1200);
    const allowed = ['on_track', 'behind', 'done'];
    const status = m.mentee_id === req.userId
      ? (m.goals || []).map((_, i) => (allowed.includes(req.body.goal_status?.[i]) ? req.body.goal_status[i] : 'on_track'))
      : [];
    if (!note && !status.length) return res.status(400).json({ error: 'Write a note' });
    await q(
      `INSERT INTO ramadan_checkins (mentorship_id, week, author_id, note, goal_status) VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (mentorship_id, week, author_id) DO UPDATE SET note = EXCLUDED.note,
         goal_status = EXCLUDED.goal_status, created_at = now()`,
      [m.id, week, req.userId, note, status]
    );
    res.json(await mentorshipView(m));
  }));
}
