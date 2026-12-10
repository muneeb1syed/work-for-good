// Gamification: streaks, points and badges, all derived from
// completed coffee chats so there's no extra state to keep in sync.
import { q } from './db.js';
import { periodKey } from './matching.js';

const DAY = 24 * 60 * 60 * 1000;
const stepDays = { weekly: 7, biweekly: 14, monthly: 30 };

export async function statsFor(user) {
  const done = await q(
    `SELECT m.*, CASE WHEN m.user_a = $1 THEN m.user_b ELSE m.user_a END AS other_id
       FROM matches m WHERE (m.user_a = $1 OR m.user_b = $1) AND m.status = 'done'
      ORDER BY m.completed_at DESC`,
    [user.id]
  );
  const total = done.length;

  // Streak: consecutive periods (by the user's cadence) with at least one completed chat.
  const cadence = user.cadence || 'weekly';
  const keys = new Set(done.map((m) => periodKey(cadence, new Date(m.completed_at))));
  let streak = 0;
  let cursor = new Date();
  // If nothing done yet this period, start counting from the previous one (the streak is still alive).
  if (!keys.has(periodKey(cadence, cursor))) cursor = new Date(cursor.getTime() - stepDays[cadence] * DAY);
  for (let i = 0; i < 104; i++) {
    if (keys.has(periodKey(cadence, cursor))) {
      streak++;
      cursor = new Date(cursor.getTime() - stepDays[cadence] * DAY);
    } else break;
  }

  // Badges
  const otherIds = [...new Set(done.map((m) => m.other_id))];
  let crossOrg = false;
  let alumniBridge = false;
  if (otherIds.length) {
    const mine = await q('SELECT org_id, status FROM memberships WHERE user_id = $1', [user.id]);
    const myOrgs = new Set(mine.map((m) => m.org_id));
    const theirs = await q('SELECT user_id, org_id, status FROM memberships WHERE user_id = ANY($1::int[])', [otherIds]);
    for (const id of otherIds) {
      const t = theirs.filter((m) => m.user_id === id);
      if (t.length && t.every((m) => !myOrgs.has(m.org_id))) crossOrg = true;
      if (t.some((m) => myOrgs.has(m.org_id) && m.status === 'alumni')) alumniBridge = true;
      if (t.some((m) => myOrgs.has(m.org_id)) && mine.some((m) => m.status === 'alumni')) alumniBridge = true;
    }
  }
  const reflections = await q('SELECT count(*)::int AS n FROM reflections WHERE user_id = $1', [user.id]);
  const gave = await q('SELECT count(*)::int AS n FROM need_interest WHERE user_id = $1', [user.id]);
  const [ram] = await q(
    `SELECT count(*) FILTER (WHERE mentee_id = $1)::int AS mentee, count(*) FILTER (WHERE mentor_id = $1)::int AS mentor
       FROM ramadan_mentorships WHERE status = 'active' AND (mentee_id = $1 OR mentor_id = $1)`,
    [user.id]
  );

  const badges = [
    { id: 'first', icon: '☕', name: 'First Chat', desc: 'Completed your first coffee chat', earned: total >= 1 },
    { id: 'streak3', icon: '🔥', name: 'Consistent', desc: '3 periods in a row with a chat', earned: streak >= 3 },
    { id: 'bridge', icon: '🌉', name: 'Alumni Bridge', desc: 'Chatted with someone across alumni/current lines of your org', earned: alumniBridge },
    { id: 'crossorg', icon: '🧭', name: 'Connector', desc: 'Chatted with someone from a different organization', earned: crossOrg },
    { id: 'reflect', icon: '📝', name: 'Reflective', desc: 'Wrote 3 chat reflections', earned: reflections[0].n >= 3 },
    { id: 'giver', icon: '🤲', name: 'Gave Back', desc: 'Raised your hand for an organization need', earned: gave[0].n >= 1 },
    { id: 'ten', icon: '🌟', name: 'Ten Connections', desc: 'Completed 10 coffee chats', earned: total >= 10 },
    { id: 'accountable', icon: '🌙', name: 'Accountable', desc: 'Set up a Ramadan accountability partner and goals for the month', earned: ram.mentee >= 1 },
    { id: 'mentor', icon: '🏮', name: 'Ramadan Partner', desc: 'Agreed to be someone’s accountability partner through Ramadan', earned: ram.mentor >= 1 },
  ];

  return {
    total,
    streak,
    cadence,
    badges,
    points: total * 10 + reflections[0].n * 5 + gave[0].n * 5 + streak * 5 + (ram.mentee + ram.mentor) * 15,
  };
}
