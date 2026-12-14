// Neutral organization names: the sample network doesn't name a real
// organization. Applied to the seed source and, once on start, to data that an
// older seed already wrote. Order matters: longer phrases first.
import { q } from './db.js';

export const RENAMES = [
  ['YM Hartford Chapter', 'Hartford Muslim Youth'],
  ['YM Brooklyn Chapter', 'Brooklyn Muslim Youth'],
  ['YM Chicago South Chapter', 'Chicago South Muslim Youth'],
  ['YM Houston Chapter', 'Houston Muslim Youth'],
  ['YM Bay Area Chapter', 'Bay Area Muslim Youth'],
  ['YM Dallas Chapter', 'Dallas Muslim Youth'],
  ['YM National Education Team', 'Halaqa Curriculum Collective'],
  ['YM National Events Team', 'Muslim Events Collective'],
  ['YM National Media Team', 'Muslim Media Collective'],
  ['YM National Media', 'Muslim Media Collective'],
  ['YM National uses', 'the curriculum collective uses'],
  ['YM national convention', 'national convention'],
  ['YM national newsletter', 'national newsletter'],
  ['YM national halaqa', 'national halaqa'],
  ['YM Events retreats', 'national retreats'],
  ['YM halaqa', 'halaqa'],
  ['YM chapters', 'youth groups'],
  ['YM Hartford', 'Hartford Muslim Youth'],
  ['YM Brooklyn', 'Brooklyn Muslim Youth'],
  ['YM Chicago South', 'Chicago South Muslim Youth'],
  ['YM Houston', 'Houston Muslim Youth'],
  ['YM Bay Area', 'Bay Area Muslim Youth'],
  ['YM Dallas', 'Dallas Muslim Youth'],
  ["Shot YM's national Ramadan series", 'Shot a national Ramadan video series'],
  ["YM's ", ''],
  ['YM ', ''],
];

export const scrubText = (s) => (typeof s === 'string' ? RENAMES.reduce((t, [a, b]) => t.split(a).join(b), s) : s);

const COLUMNS = [
  ['orgs', 'name'], ['orgs', 'blurb'], ['users', 'headline'], ['users', 'community_work'],
  ['memberships', 'role'], ['matches', 'reason'], ['reflections', 'body'], ['needs', 'title'],
  ['needs', 'description'], ['ramadan_mentorships', 'message'],
];

export async function scrubDb() {
  await q(`UPDATE orgs SET network = NULL, email_domain = NULL WHERE network = 'Young Muslims'`);
  for (const [t, c] of COLUMNS) {
    for (const [a, b] of RENAMES) {
      await q(`UPDATE ${t} SET ${c} = replace(${c}, $1, $2) WHERE position($1 in ${c}) > 0`, [a, b]);
    }
  }
}
