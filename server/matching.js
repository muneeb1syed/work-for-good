// Coffee-chat matching. Simple, explainable scoring: every suggestion comes
// with a human-readable reason so people know why they were paired.
import { q, one } from './db.js';
import { writeReason } from './ai.js';

const DAY = 24 * 60 * 60 * 1000;
const EPOCH_MONDAY = Date.UTC(2026, 0, 5); // a Monday, anchors biweekly periods

function mondayOf(date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dow = (d.getUTCDay() + 6) % 7; // Mon=0
  return new Date(d.getTime() - dow * DAY);
}

export function periodKey(cadence, now = new Date()) {
  if (cadence === 'monthly') {
    return `monthly:${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  }
  const mon = mondayOf(now);
  if (cadence === 'biweekly') {
    const weeks = Math.floor((mon.getTime() - EPOCH_MONDAY) / (7 * DAY));
    const start = new Date(EPOCH_MONDAY + (weeks - (((weeks % 2) + 2) % 2)) * 7 * DAY);
    return `biweekly:${start.toISOString().slice(0, 10)}`;
  }
  return `weekly:${mon.toISOString().slice(0, 10)}`;
}

// The period keys that contain "now" for every cadence. A suggested match is
// current for both people while its own period (set by whoever it was made
// for) is still running.
export function currentKeys(now = new Date()) {
  return ['weekly', 'biweekly', 'monthly'].map((c) => periodKey(c, now));
}

export function periodLabel(cadence) {
  return cadence === 'monthly' ? 'this month' : cadence === 'biweekly' ? 'these two weeks' : 'this week';
}

const norm = (arr) => (arr || []).map((s) => String(s).trim().toLowerCase()).filter(Boolean);
function overlap(a, b) {
  const B = new Set(norm(b));
  const seen = new Set();
  return (a || []).filter((x) => {
    const k = String(x).trim().toLowerCase();
    if (!B.has(k) || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
const list = (xs) => (xs.length <= 2 ? xs.join(' & ') : `${xs.slice(0, 2).join(', ')} & more`);
const firstName = (n) => String(n || '').split(' ')[0];

const WEIGHTS = {
  balanced: { learn: 3, mentor: 2, skills: 1.5, interests: 1.5, sameKind: 2, alumni: 2.5, crossOrg: 1 },
  similar: { learn: 0.5, mentor: 0.5, skills: 3, interests: 1, sameKind: 4, alumni: 1, crossOrg: 2 },
  learn: { learn: 5, mentor: 0.5, skills: 0.5, interests: 0.5, sameKind: 1, alumni: 2, crossOrg: 0.5 },
  mentor: { learn: 0.5, mentor: 5, skills: 0.5, interests: 0.5, sameKind: 1, alumni: 1, crossOrg: 0.5 },
  interests: { learn: 0.5, mentor: 0.5, skills: 0.5, interests: 4, sameKind: 1, alumni: 1, crossOrg: 1 },
};

// Explain + score one candidate for a user.
export function scorePair(me, them, style = 'balanced') {
  const w = WEIGHTS[style] || WEIGHTS.balanced;
  const learn = overlap(me.wants_to_learn, them.can_mentor);
  const mentor = overlap(me.can_mentor, them.wants_to_learn);
  const skills = overlap(me.skills, them.skills);
  const interests = overlap(me.interests, them.interests);

  const myOrgIds = new Set(me.memberships.map((m) => m.org_id));
  const shared = them.memberships.filter((m) => myOrgIds.has(m.org_id));
  const myKinds = new Set(me.memberships.map((m) => m.kind));
  const sameKindElsewhere = them.memberships.filter((m) => myKinds.has(m.kind) && !myOrgIds.has(m.org_id));
  const alumniBridge = shared.find((m) => m.status === 'alumni') ||
    (shared.length && me.memberships.find((m) => m.status === 'alumni' && myOrgIds.has(m.org_id)) ? shared[0] : null);

  const parts = [];
  let score = 0;
  const N = firstName(them.name);
  if (learn.length) {
    score += w.learn * learn.length;
    parts.push({ s: w.learn * learn.length, t: `${N} knows about ${list(learn)}, which you're curious about` });
  }
  if (mentor.length) {
    score += w.mentor * mentor.length;
    parts.push({ s: w.mentor * mentor.length, t: `${N} is curious about ${list(mentor)}, which you know about` });
  }
  if (alumniBridge) {
    score += w.alumni * 2;
    const yrs = alumniBridge.since_year
      ? ` (${alumniBridge.since_year}–${alumniBridge.until_year || 'now'})`
      : '';
    parts.push({
      s: w.alumni * 2,
      t: alumniBridge.status === 'alumni'
        ? `${N} is an alum of ${alumniBridge.org_name}${yrs}, the same place you serve`
        : `You're an alum of ${alumniBridge.org_name}, where ${N} serves now`,
    });
  } else if (shared.length) {
    score += 1;
    parts.push({ s: 1, t: `You both serve at ${shared[0].org_name}` });
  }
  if (sameKindElsewhere.length) {
    score += w.sameKind;
    const m = sameKindElsewhere[0];
    parts.push({ s: w.sameKind, t: `${N} does similar work at ${m.org_name}${m.city ? ` in ${m.city}` : ''}` });
  } else if (!shared.length) {
    score += w.crossOrg;
  }
  if (skills.length) {
    score += w.skills * skills.length;
    parts.push({ s: w.skills * skills.length, t: `You share skills in ${list(skills)}` });
  }
  if (interests.length) {
    score += w.interests * interests.length;
    parts.push({ s: w.interests * interests.length, t: `You both care about ${list(interests)}` });
  }
  parts.sort((a, b) => b.s - a.s);
  const reason = parts.length
    ? parts.slice(0, 2).map((p) => p.t).join('. ') + '.'
    : `A fresh connection from a different corner of the community.`;
  return { score, reason };
}

export async function loadProfile(userId) {
  const u = await one('SELECT * FROM users WHERE id = $1', [userId]);
  if (!u) return null;
  u.memberships = await q(
    `SELECT m.*, o.name AS org_name, o.kind, o.city, o.network
       FROM memberships m JOIN orgs o ON o.id = m.org_id WHERE m.user_id = $1`,
    [userId]
  );
  return u;
}

// Matches are mutual: once two people are paired for a round, neither can be
// paired with anyone else until that round ends. Demo copies don't take
// anyone out of the pool, so every judge's private demo still gets a match.
async function loadCandidates(meId) {
  const users = await q(
    `SELECT * FROM users u WHERE u.id <> $1 AND u.onboarded = true AND u.is_demo = false
       AND u.id NOT IN (
         SELECT CASE WHEN user_a = $1 THEN user_b ELSE user_a END FROM matches
          WHERE (user_a = $1 OR user_b = $1) AND created_at > now() - interval '60 days'
       )
       AND NOT EXISTS (
         SELECT 1 FROM matches m
           JOIN users ua ON ua.id = m.user_a JOIN users ub ON ub.id = m.user_b
          WHERE m.source = 'suggested' AND m.period_key = ANY($2::text[])
            AND (m.user_a = u.id OR m.user_b = u.id)
            AND ua.is_demo = false AND ub.is_demo = false
       )`,
    [meId, currentKeys()]
  );
  if (!users.length) return [];
  const mems = await q(
    `SELECT m.*, o.name AS org_name, o.kind, o.city, o.network
       FROM memberships m JOIN orgs o ON o.id = m.org_id WHERE m.user_id = ANY($1::int[])`,
    [users.map((u) => u.id)]
  );
  for (const u of users) u.memberships = mems.filter((m) => m.user_id === u.id);
  return users;
}

// Pick the best match for this user according to their match style.
export async function suggestFor(me) {
  const candidates = await loadCandidates(me.id);
  if (!candidates.length) return null;
  if (me.match_style === 'random') {
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    const { reason } = scorePair(me, pick, 'balanced');
    return { user: pick, reason: `Surprise pick! ${reason}` };
  }
  let best = null;
  for (const c of candidates) {
    const { score, reason } = scorePair(me, c, me.match_style);
    // A small nudge toward people on the same cadence, so rounds line up.
    const jittered = score + (c.cadence === me.cadence ? 1 : 0) + Math.random() * 0.75; // keep it from feeling robotic
    if (!best || jittered > best.score) best = { user: c, reason, score: jittered };
  }
  return best;
}

// Get (or create) this period's suggested match for a user.
// The match is fixed for the period: it can't be skipped or swapped for someone else.
// One in-flight lookup per user, so two quick page loads never create two matches
// while the AI reason is being written.
const inflight = new Map();
export function currentMatch(userId) {
  if (!inflight.has(userId)) {
    inflight.set(userId, findOrCreateMatch(userId).finally(() => inflight.delete(userId)));
  }
  return inflight.get(userId);
}

// Both people get the same match: whoever opens the app first creates it, and
// it shows up as the other person's match for the round too, with a reason
// written from each side.
async function findOrCreateMatch(userId) {
  const me = await loadProfile(userId);
  const key = periodKey(me.cadence || 'monthly');
  let m = await one(
    `SELECT * FROM matches WHERE source = 'suggested' AND (user_a = $1 OR user_b = $1)
        AND period_key = ANY($2::text[])
      ORDER BY (user_a = $1) DESC, id DESC LIMIT 1`,
    [userId, currentKeys()]
  );
  if (!m) {
    const s = await suggestFor(me);
    if (!s) return { match: null, period_key: key };
    const them = await loadProfile(s.user.id);
    const back = scorePair(them, me, them.match_style === 'random' ? 'balanced' : them.match_style);
    const [mine, theirs] = await Promise.all([
      writeReason(me, s.user, s.reason),
      writeReason(them, me, back.reason),
    ]);
    m = await one(
      `INSERT INTO matches (user_a, user_b, period_key, source, reason, reason_ai, reason_b, reason_b_ai, status)
       VALUES ($1, $2, $3, 'suggested', $4, $5, $6, $7, 'suggested') RETURNING *`,
      [userId, s.user.id, key, mine.reason, mine.ai, theirs.reason, theirs.ai]
    );
  }
  return { match: m, period_key: m.period_key || key };
}
