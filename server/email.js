// The monthly email: "Your coffee chat this month". One email per person per
// matching round, so the habit doesn't depend on remembering to open the app.
//
// Sending uses Resend's HTTP API and only turns on when RESEND_API_KEY and
// EMAIL_FROM are set (Replit Secrets; never commit them). Without them the
// app still works and anyone signed in can preview their email in the app.
// Sample and demo accounts are never emailed.
import { q, one } from './db.js';
import { currentMatch } from './matching.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const first = (n) => String(n || '').split(' ')[0];
const ROUND = { weekly: 'this week', biweekly: 'these two weeks', monthly: 'this month' };

export const emailEnabled = () => !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
const appUrl = () => (process.env.PUBLIC_URL || 'https://work-for-good.replit.app').replace(/\/$/, '');

// Builds the email for one person from their current match (or null if they have none).
export async function matchEmailFor(userId) {
  const me = await one('SELECT id, name, email, cadence FROM users WHERE id = $1', [userId]);
  if (!me) return null;
  const { match } = await currentMatch(userId);
  if (!match) return null;
  const otherId = match.user_a === userId ? match.user_b : match.user_a;
  const other = await one('SELECT name, headline, city FROM users WHERE id = $1', [otherId]);
  const reason = match.user_b === userId && match.reason_b ? match.reason_b : match.reason;
  const round = ROUND[me.cadence] || 'this month';
  const url = `${appUrl()}/home`;
  const subject = `Your coffee chat ${round}: ${first(other.name)}`;

  const text = [
    `Assalamu alaikum ${first(me.name)},`,
    '',
    `Your coffee chat ${round} is with ${other.name}${other.headline ? ` (${other.headline})` : ''}.`,
    reason ? `Why you two should meet: ${reason}` : '',
    '',
    `You're both matched with each other for the round, so say yes and pick a time: ${url}`,
    '',
    'Work for Good',
  ].filter((l) => l !== null).join('\n');

  const html = `<!doctype html><html><body style="margin:0;background:#f3f6fb;font-family:Figtree,Arial,sans-serif;color:#16294F">
<div style="max-width:520px;margin:0 auto;padding:28px 20px">
  <p style="font-weight:700;color:#234080;margin:0 0 18px">Work for Good</p>
  <div style="background:#fff;border:1px solid #d9e2ef;border-radius:16px;padding:24px">
    <p style="margin:0 0 6px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#56678a">Your coffee chat ${esc(round)}</p>
    <h1 style="margin:0 0 4px;font-size:22px">${esc(other.name)}</h1>
    <p style="margin:0 0 16px;color:#56678a">${esc(other.headline || '')}${other.city ? ` · ${esc(other.city)}` : ''}</p>
    ${reason ? `<div style="background:#e8f1fb;border-radius:12px;padding:12px 14px;margin:0 0 18px"><strong style="font-size:13px">Why you two should meet</strong><p style="margin:6px 0 0">${esc(reason)}</p></div>` : ''}
    <p style="margin:0 0 18px">Assalamu alaikum ${esc(first(me.name))}. You and ${esc(first(other.name))} are matched with each other for the round. Say yes and pick a time that works for you both.</p>
    <a href="${esc(url)}" style="display:inline-block;background:#234080;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:600">Open my match</a>
  </div>
  <p style="font-size:12px;color:#56678a;margin:16px 4px 0">There's no skipping: show up for the person you're given. Missing several chats without telling your match removes you from matching.</p>
</div></body></html>`;

  return { to: me.email, subject, text, html, period_key: match.period_key, match_id: match.id };
}

async function send({ to, subject, html, text }) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, html, text }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}`);
}

// Sends this round's email to everyone who hasn't had it yet. Safe to run often.
export async function sendMatchEmails() {
  if (!emailEnabled()) return { sent: 0, skipped: 'RESEND_API_KEY or EMAIL_FROM not set' };
  const users = await q(
    `SELECT id FROM users WHERE onboarded = true AND is_demo = false AND email IS NOT NULL
        AND email NOT LIKE '%@workforgood.app'`
  );
  let sent = 0;
  for (const { id } of users) {
    try {
      const mail = await matchEmailFor(id);
      if (!mail || !mail.to) continue;
      const already = await one('SELECT 1 FROM email_log WHERE user_id = $1 AND period_key = $2', [id, mail.period_key]);
      if (already) continue;
      await send(mail);
      await q('INSERT INTO email_log (user_id, period_key) VALUES ($1, $2) ON CONFLICT DO NOTHING', [id, mail.period_key]);
      sent++;
    } catch (err) {
      console.warn(`[email] user ${id}: ${err.message}`);
    }
  }
  if (sent) console.log(`[email] sent ${sent} monthly match email(s)`);
  return { sent };
}

// Checks once an hour and sends after 8 AM Eastern (13:00 UTC). On hosts that
// sleep when idle, also run `npm run email:monthly` on a schedule.
export function startMatchEmailJob() {
  if (!emailEnabled()) return;
  const tick = () => { if (new Date().getUTCHours() >= 13) sendMatchEmails().catch((e) => console.warn('[email]', e.message)); };
  setInterval(tick, 60 * 60 * 1000);
  setTimeout(tick, 30 * 1000);
}

// Lets your match know you can't make this round's chat (when email is on).
export async function notifyCantMakeIt(fromId, toId, note) {
  if (!emailEnabled()) return;
  const from = await one('SELECT name FROM users WHERE id = $1', [fromId]);
  const to = await one('SELECT name, email, is_demo FROM users WHERE id = $1', [toId]);
  if (!to?.email || to.is_demo || /@workforgood\.app$/i.test(to.email)) return;
  const subject = `${first(from.name)} can't make your coffee chat`;
  const text = `Assalamu alaikum ${first(to.name)},\n\n${from.name} let you know they can't make your coffee chat this round.${note ? `\n\nTheir note: ${note}` : ''}\n\nYou can reschedule from ${appUrl()}/home\n\nWork for Good`;
  const html = `<div style="font-family:Arial,sans-serif;color:#16294F;max-width:520px"><p>Assalamu alaikum ${esc(first(to.name))},</p><p>${esc(from.name)} let you know they can't make your coffee chat this round.</p>${note ? `<p style="background:#e8f1fb;border-radius:10px;padding:10px 12px">${esc(note)}</p>` : ''}<p><a href="${esc(appUrl())}/home">Reschedule in Work for Good</a></p></div>`;
  await send({ to: to.email, subject, text, html });
}

// Tells whoever posted a need that someone raised their hand (when email is on).
export async function notifyNeedInterest(needId, helperId) {
  if (!emailEnabled()) return;
  const need = await one(`SELECT n.title, n.posted_by, o.name AS org_name FROM needs n JOIN orgs o ON o.id = n.org_id WHERE n.id = $1`, [needId]);
  if (!need?.posted_by) return;
  const poster = await one('SELECT name, email, is_demo FROM users WHERE id = $1', [need.posted_by]);
  const helper = await one('SELECT name, email, headline FROM users WHERE id = $1', [helperId]);
  if (!poster?.email || poster.is_demo || /@workforgood\.app$/i.test(poster.email)) return;
  const subject = `${first(helper.name)} can help with "${need.title}"`;
  const text = `Assalamu alaikum ${first(poster.name)},\n\n${helper.name}${helper.headline ? ` (${helper.headline})` : ''} raised their hand for "${need.title}" at ${need.org_name}.\n\nReach them at ${helper.email}, or see everyone who raised a hand at ${appUrl()}/give\n\nWork for Good`;
  const html = `<div style="font-family:Arial,sans-serif;color:#16294F;max-width:520px"><p>Assalamu alaikum ${esc(first(poster.name))},</p><p><strong>${esc(helper.name)}</strong>${helper.headline ? ` (${esc(helper.headline)})` : ''} raised their hand for <strong>${esc(need.title)}</strong> at ${esc(need.org_name)}.</p><p>Reach them at <a href="mailto:${esc(helper.email)}">${esc(helper.email)}</a>, or <a href="${esc(appUrl())}/give">see everyone who raised a hand</a>.</p></div>`;
  await send({ to: poster.email, subject, text, html });
}
