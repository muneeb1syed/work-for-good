// Sample data so judges see a living network. All people and most organizations
// here are fictional; "YM" chapters/teams stand in for Young Muslims' real
// chapter structure.
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { q, one } from './db.js';

export const DEMO_EMAIL = 'demo@workforgood.app';
export const DEMO_PASSWORD = 'ramadan2027';

const ORGS = [
  // key, name, kind, network, city, state, blurb
  ['ym-hartford', 'YM Hartford Chapter', 'chapter', 'Young Muslims', 'Hartford', 'CT', 'Weekly halaqas, youth programs and a big Ramadan iftar series for Greater Hartford.'],
  ['ym-brooklyn', 'YM Brooklyn Chapter', 'chapter', 'Young Muslims', 'Brooklyn', 'NY', 'Halaqas, sports nights and community service across Brooklyn.'],
  ['ym-chicago', 'YM Chicago South Chapter', 'chapter', 'Young Muslims', 'Chicago', 'IL', 'Youth circles and Ramadan food-drive partners on the South Side.'],
  ['ym-houston', 'YM Houston Chapter', 'chapter', 'Young Muslims', 'Houston', 'TX', 'One of the largest chapters: weekly programs, retreats and Qiyam nights.'],
  ['ym-bay', 'YM Bay Area Chapter', 'chapter', 'Young Muslims', 'San Jose', 'CA', 'Tech-heavy chapter running halaqas and career nights.'],
  ['ym-dallas', 'YM Dallas Chapter', 'chapter', 'Young Muslims', 'Dallas', 'TX', 'Youth programs, sisters\' circles and summer camp volunteers.'],
  ['ym-edu', 'YM National Education Team', 'national_team', 'Young Muslims', null, null, 'Builds the halaqa curriculum used by chapters nationwide.'],
  ['ym-events', 'YM National Events Team', 'national_team', 'Young Muslims', null, null, 'Plans conventions, retreats and national Ramadan campaigns.'],
  ['ym-media', 'YM National Media Team', 'national_team', 'Young Muslims', null, null, 'Design, video and social media for the national organization.'],
  ['noor-school', 'Masjid An-Noor Weekend School', 'sunday_school', null, 'Hartford', 'CT', 'Sunday Islamic studies, Quran and Arabic for 180 kids, K–10.'],
  ['huda-school', 'Al-Huda Sunday School', 'sunday_school', null, 'Edison', 'NJ', 'Weekend Quran, Arabic and Islamic studies, with a teen leadership track.'],
  ['arqam-school', 'Darul Arqam Weekend Academy', 'sunday_school', null, 'Houston', 'TX', 'Weekend school with 300+ students and a volunteer teacher corps.'],
  ['ibrahim-school', 'Masjid Ibrahim Sunday School', 'sunday_school', null, 'Columbus', 'OH', 'Small, growing weekend school looking for curriculum help.'],
  ['riverbend-msa', 'Riverbend University MSA', 'msa', null, 'Storrs', 'CT', 'Campus MSA: Jummah, iftars and an annual charity week.'],
  ['lakeshore-msa', 'Lakeshore College MSA', 'msa', null, 'Chicago', 'IL', 'Commuter-campus MSA focused on community service.'],
  ['crescent-relief', 'Crescent Community Relief', 'relief', null, 'Chicago', 'IL', 'Food pantry and Ramadan food-box drive serving 900 families.'],
];

// name, headline, city, community_work, skills, interests, can_mentor, wants_to_learn, memberships[[orgKey, role, status, since, until]]
const PEOPLE = [
  ['Aisha Rahman', 'Program manager in healthcare', 'Hartford, CT', 'Led YM Hartford sisters\' halaqa for 4 years; now organizes the chapter\'s Ramadan iftar series (400+ guests).', ['Event planning', 'Project management', 'Volunteer management'], ['Ramadan iftars', 'Sisters\' programs', 'Youth programs'], ['Event planning', 'Volunteer management'], ['Fundraising', 'Grant writing'], [['ym-hartford', 'Events lead', 'current', 2019]]],
  ['Omar Siddiqui', 'Software engineer', 'San Jose, CA', 'Built the YM Bay Area chapter site; mentors high-schoolers in coding on weekends.', ['Web development', 'Data analysis', 'Public speaking'], ['Tech for good', 'Career growth', 'Youth programs'], ['Web development', 'Career growth'], ['Public speaking', 'Leadership'], [['ym-bay', 'Tech coordinator', 'current', 2021], ['ym-media', 'Volunteer developer', 'current', 2023]]],
  ['Fatima Khan', 'Middle-school teacher', 'Hartford, CT', 'Taught 3rd grade at An-Noor Weekend School for 6 years; rewrote its seerah unit.', ['Teaching', 'Curriculum design', 'Youth mentorship'], ['Islamic education', 'Seerah', 'Youth programs'], ['Curriculum design', 'Teaching'], ['Social media', 'Graphic design'], [['noor-school', 'Lead teacher, grade 3', 'current', 2020]]],
  ['Bilal Ahmed', 'Nonprofit finance analyst', 'Chicago, IL', 'Runs logistics for Crescent Community Relief\'s Ramadan food-box drive (900 families).', ['Finance', 'Operations', 'Fundraising'], ['Food drives', 'Refugee support', 'Ramadan iftars'], ['Fundraising', 'Finance', 'Operations'], ['Data analysis'], [['crescent-relief', 'Operations volunteer', 'current', 2018], ['lakeshore-msa', 'Former treasurer', 'alumni', 2014, 2018]]],
  ['Maryam Yusuf', 'UX designer', 'Brooklyn, NY', 'Designs flyers and the Ramadan campaign look for YM National Media; former YM Brooklyn youth coordinator.', ['Graphic design', 'Social media', 'Marketing'], ['Tech for good', 'Sisters\' programs', 'Dawah'], ['Graphic design', 'Social media'], ['Project management'], [['ym-media', 'Design lead', 'current', 2022], ['ym-brooklyn', 'Youth coordinator', 'alumni', 2016, 2021]]],
  ['Hamza Ali', 'Medical student', 'Houston, TX', 'Taught Quran at Darul Arqam Weekend Academy through college; now runs YM Houston\'s Qiyam nights.', ['Quran tajweed', 'Teaching', 'Public speaking'], ['Islamic education', 'Youth programs', 'Mental health'], ['Quran tajweed', 'Public speaking'], ['Event planning'], [['ym-houston', 'Halaqa leader', 'current', 2022], ['arqam-school', 'Quran teacher', 'alumni', 2015, 2021]]],
  ['Zainab Hussain', 'Licensed therapist', 'Dallas, TX', 'Runs mental-health workshops for YM chapters; trained 60 halaqa leaders on recognizing burnout.', ['Counseling', 'Public speaking', 'Youth mentorship'], ['Mental health', 'Sisters\' programs', 'Youth programs'], ['Counseling', 'Youth mentorship'], ['Writing'], [['ym-dallas', 'Wellness lead', 'current', 2020], ['ym-edu', 'Advisor', 'current', 2023]]],
  ['Yusuf Patel', 'Grant writer', 'Edison, NJ', 'Wrote the grant that funded Al-Huda\'s new classrooms; former Al-Huda student and teen leader.', ['Grant writing', 'Writing', 'Fundraising'], ['Islamic education', 'Entrepreneurship'], ['Grant writing', 'Fundraising', 'Writing'], ['Video editing'], [['huda-school', 'Board member', 'current', 2021]]],
  ['Sumayyah Ibrahim', 'Product manager', 'Hartford, CT', 'Alum of An-Noor Weekend School (student, then teacher); co-founded the Riverbend MSA charity week.', ['Project management', 'Leadership', 'Data analysis'], ['Career growth', 'Tech for good', 'Islamic education'], ['Project management', 'Career growth', 'Leadership'], ['Curriculum design'], [['noor-school', 'Teacher', 'alumni', 2012, 2018], ['riverbend-msa', 'Co-founder, charity week', 'alumni', 2015, 2019]]],
  ['Ibrahim Saleh', 'Video producer', 'Chicago, IL', 'Shot YM\'s national Ramadan series; teaches teens phone filmmaking.', ['Video editing', 'Photography', 'Social media'], ['Dawah', 'Youth programs', 'Tech for good'], ['Video editing', 'Photography'], ['Marketing'], [['ym-media', 'Video lead', 'current', 2020], ['ym-chicago', 'Media volunteer', 'current', 2019]]],
  ['Khadijah Morgan', 'High-school counselor', 'Columbus, OH', 'Started Masjid Ibrahim\'s Sunday school with 12 kids; now 70 students.', ['Teaching', 'Counseling', 'Volunteer management'], ['Islamic education', 'Youth programs', 'Interfaith work'], ['Volunteer management', 'Counseling'], ['Curriculum design', 'Fundraising'], [['ibrahim-school', 'Principal (volunteer)', 'current', 2022]]],
  ['Ahmed Farooq', 'Civil engineer', 'Houston, TX', 'Coordinates 40 volunteer teachers at Darul Arqam; YM Houston alum.', ['Operations', 'Volunteer management', 'Leadership'], ['Islamic education', 'Sports', 'Youth programs'], ['Operations', 'Leadership'], ['Social media'], [['arqam-school', 'Volunteer coordinator', 'current', 2019], ['ym-houston', 'Chapter president', 'alumni', 2010, 2016]]],
  ['Noor Abdullah', 'Junior, computer science', 'Storrs, CT', 'Current Riverbend MSA president; organizes daily campus iftars in Ramadan.', ['Event planning', 'Web development', 'Leadership'], ['Ramadan iftars', 'Career growth', 'Tech for good'], ['Event planning'], ['Career growth', 'Fundraising', 'Public speaking'], [['riverbend-msa', 'President', 'current', 2024]]],
  ['Rashid Karim', 'Marketing director', 'Dallas, TX', 'Ran YM Dallas fundraising dinners for 5 years; raised $250k for the chapter\'s youth center.', ['Marketing', 'Fundraising', 'Public speaking'], ['Entrepreneurship', 'Youth programs', 'Ramadan iftars'], ['Fundraising', 'Marketing', 'Public speaking'], ['Data analysis'], [['ym-dallas', 'Fundraising chair', 'alumni', 2015, 2020]]],
  ['Hana Qureshi', 'Arabic instructor', 'Edison, NJ', 'Teaches Arabic at Al-Huda; wrote a kids\' Ramadan activity book.', ['Arabic', 'Teaching', 'Writing'], ['Islamic education', 'Ramadan iftars', 'Sisters\' programs'], ['Arabic', 'Writing'], ['Graphic design', 'Marketing'], [['huda-school', 'Arabic teacher', 'current', 2018]]],
  ['Musa Jallow', 'Logistics coordinator', 'Chicago, IL', 'Drives the Crescent Relief food-box routes every Ramadan; YM Chicago South sports night lead.', ['Operations', 'Community outreach', 'Volunteer management'], ['Food drives', 'Sports', 'Refugee support'], ['Operations', 'Community outreach'], ['Grant writing', 'Leadership'], [['crescent-relief', 'Route lead', 'current', 2020], ['ym-chicago', 'Sports night lead', 'current', 2021]]],
  ['Amina Osman', 'Nurse', 'Brooklyn, NY', 'Leads YM Brooklyn\'s sisters\' halaqa and a monthly health clinic table.', ['Public speaking', 'Community outreach', 'Youth mentorship'], ['Sisters\' programs', 'Mental health', 'Refugee support'], ['Youth mentorship', 'Community outreach'], ['Event planning', 'Social media'], [['ym-brooklyn', 'Sisters\' halaqa lead', 'current', 2021]]],
  ['Tariq Hassan', 'Data scientist', 'San Jose, CA', 'Built the dashboard YM National uses to track chapter programs.', ['Data analysis', 'Web development', 'Project management'], ['Tech for good', 'Career growth', 'Seerah'], ['Data analysis', 'Career growth'], ['Public speaking', 'Writing'], [['ym-bay', 'Halaqa leader', 'current', 2019], ['ym-edu', 'Data volunteer', 'current', 2024]]],
  ['Layla Mansour', 'Curriculum specialist', 'Hartford, CT', 'Writes the YM national halaqa curriculum; former An-Noor teacher.', ['Curriculum design', 'Writing', 'Teaching'], ['Islamic education', 'Seerah', 'Sisters\' programs'], ['Curriculum design', 'Writing'], ['Video editing'], [['ym-edu', 'Curriculum lead', 'current', 2020], ['noor-school', 'Teacher', 'alumni', 2013, 2019]]],
  ['Kareem Haddad', 'Startup founder', 'Brooklyn, NY', 'YM Brooklyn alum; hosts career nights pairing youth with Muslim professionals.', ['Entrepreneurship', 'Leadership', 'Public speaking'], ['Entrepreneurship', 'Career growth', 'Youth programs'], ['Career growth', 'Leadership'], ['Grant writing'], [['ym-brooklyn', 'Chapter president', 'alumni', 2011, 2015]]],
  ['Safiya Bello', 'Social worker', 'Houston, TX', 'Coordinates refugee family mentorship through YM Houston.', ['Counseling', 'Community outreach', 'Volunteer management'], ['Refugee support', 'Mental health', 'Food drives'], ['Community outreach', 'Volunteer management'], ['Data analysis', 'Marketing'], [['ym-houston', 'Service coordinator', 'current', 2020]]],
  ['Daniyal Mirza', 'High-school senior', 'Edison, NJ', 'Al-Huda teen leadership track; helps teach the 1st-grade class.', ['Teaching', 'Video editing'], ['Youth programs', 'Sports', 'Tech for good'], [], ['Web development', 'Public speaking', 'Career growth'], [['huda-school', 'Teaching assistant', 'current', 2024]]],
  ['Rania Elsayed', 'Event producer', 'Dallas, TX', 'Produced the YM national convention stage program two years running.', ['Event planning', 'Project management', 'Marketing'], ['Ramadan iftars', 'Dawah', 'Entrepreneurship'], ['Event planning', 'Project management'], ['Fundraising'], [['ym-events', 'Program producer', 'current', 2021], ['ym-dallas', 'Events volunteer', 'current', 2019]]],
  ['Idris Coleman', 'Imam & chaplain', 'Columbus, OH', 'University chaplain; teaches the teen class at Masjid Ibrahim.', ['Public speaking', 'Counseling', 'Teaching'], ['Interfaith work', 'Seerah', 'Youth programs'], ['Public speaking', 'Counseling'], ['Social media'], [['ibrahim-school', 'Teen class teacher', 'current', 2022]]],
  ['Sana Javed', 'Accountant', 'Chicago, IL', 'Treasurer of Lakeshore MSA alumni fund; volunteers at Crescent Relief intake.', ['Finance', 'Data analysis', 'Operations'], ['Food drives', 'Career growth', 'Sisters\' programs'], ['Finance'], ['Leadership', 'Public speaking'], [['lakeshore-msa', 'Treasurer', 'alumni', 2017, 2021], ['crescent-relief', 'Intake volunteer', 'current', 2022]]],
  ['Junaid Sheikh', 'Physical therapist', 'Hartford, CT', 'Runs YM Hartford\'s brothers\' basketball league and Ramadan night games.', ['Event planning', 'Youth mentorship', 'Community outreach'], ['Sports', 'Youth programs', 'Ramadan iftars'], ['Youth mentorship'], ['Fundraising', 'Social media'], [['ym-hartford', 'Sports lead', 'current', 2020]]],
  ['Mariam Toure', 'PhD student, education', 'Houston, TX', 'Researches weekend Islamic schools; former Darul Arqam student and teacher.', ['Curriculum design', 'Data analysis', 'Writing'], ['Islamic education', 'Seerah', 'Mental health'], ['Curriculum design', 'Data analysis'], ['Grant writing'], [['arqam-school', 'Teacher', 'alumni', 2014, 2020]]],
  ['Hassan Raza', 'IT manager', 'Hartford, CT', 'Keeps An-Noor\'s school tech running; dad of three students there.', ['Web development', 'Operations', 'Project management'], ['Islamic education', 'Tech for good'], ['Web development', 'Operations'], ['Curriculum design'], [['noor-school', 'Tech volunteer', 'current', 2021], ['ym-hartford', 'Chapter member', 'alumni', 2008, 2012]]],
  ['Asma Wahid', 'Communications lead', 'San Jose, CA', 'Edits the YM national newsletter; ran Bay Area MSA council communications.', ['Writing', 'Social media', 'Marketing'], ['Dawah', 'Sisters\' programs', 'Career growth'], ['Writing', 'Social media'], ['Data analysis'], [['ym-media', 'Newsletter editor', 'current', 2022], ['ym-bay', 'Sisters\' coordinator', 'current', 2020]]],
  ['Elijah Brooks', 'Youth pastor turned Muslim youth worker', 'Columbus, OH', 'Converted in college; mentors new Muslims through Masjid Ibrahim and YM Events retreats.', ['Youth mentorship', 'Public speaking', 'Community outreach'], ['Youth programs', 'Interfaith work', 'Dawah'], ['Youth mentorship', 'Community outreach'], ['Arabic', 'Quran tajweed'], [['ibrahim-school', 'Mentor', 'current', 2023], ['ym-events', 'Retreat counselor', 'current', 2023]]],
];

const NEEDS = [
  ['ym-hartford', 'Iftar series: 6 volunteer team leads', 'Lead a crew of 8 for one night of the Ramadan iftar series (setup, serving, cleanup). Training in January.', ['Event planning', 'Volunteer management'], 'event'],
  ['ibrahim-school', 'Help us write a Ramadan unit for grades 1–5', 'We have 70 students and no Ramadan curriculum. Looking for 2 people with curriculum experience for 4 calls in January.', ['Curriculum design', 'Teaching'], 'one-off'],
  ['crescent-relief', 'Ramadan food-box drive: route drivers & packers', '900 families, 3 weekends. Drivers need a car; packers just need two free Saturdays.', ['Operations', 'Community outreach'], 'event'],
  ['ym-media', 'Short videos for the national Ramadan campaign', 'Film and edit 30–60s clips of chapter iftars and service projects.', ['Video editing', 'Social media'], 'ongoing'],
  ['huda-school', 'Grant application for teen leadership program', 'Help us apply to a local foundation (due Jan 31).', ['Grant writing', 'Writing'], 'one-off'],
  ['ym-edu', 'Review the new "Ramadan & Service" halaqa module', 'Read and give feedback on 6 halaqa lessons before they ship to 200 chapters.', ['Curriculum design', 'Teaching', 'Writing'], 'one-off'],
  ['riverbend-msa', 'Daily campus iftar: fundraising lead', 'Raise $6k for 30 nights of campus iftars.', ['Fundraising', 'Marketing'], 'ongoing'],
  ['arqam-school', 'Website for volunteer teacher sign-ups', 'Our sign-ups live in a group chat. A simple form + schedule would help 40 teachers.', ['Web development', 'Project management'], 'one-off'],
];

const DAY = 24 * 60 * 60 * 1000;

export async function seedIfEmpty() {
  const n = await one('SELECT count(*)::int AS n FROM orgs');
  if (n.n > 0) { await ensureSampleInterest(); return false; }
  await seed();
  await ensureSampleInterest();
  return true;
}

// A few sample members raise their hands on YM Hartford's iftar need, so the
// demo (Sara is a Hartford member) shows what an organization sees. Safe to run
// on every start: it only adds what's missing, and only for sample members.
async function ensureSampleInterest() {
  const need = await one(`SELECT n.id FROM needs n JOIN orgs o ON o.id = n.org_id
                           WHERE o.name = 'YM Hartford Chapter' AND n.title LIKE 'Iftar series%' ORDER BY n.id LIMIT 1`);
  if (!need) return;
  for (const name of ['Junaid Sheikh', 'Sumayyah Ibrahim']) {
    const u = await one(`SELECT id FROM users WHERE name = $1 AND is_demo = false AND email LIKE 'sample%@workforgood.app'`, [name]);
    if (u) await q('INSERT INTO need_interest (need_id, user_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [need.id, u.id]);
  }
}

export async function resetSeed() {
  await q('TRUNCATE demo_vouches, user_logins, ramadan_checkins, ramadan_mentorships, need_interest, needs, reflections, matches, sessions, memberships, users, orgs RESTART IDENTITY CASCADE');
  await seed();
}

async function seed() {
  console.log('[seed] seeding sample network…');
  const orgIds = {};
  for (const [key, name, kind, network, city, state, blurb] of ORGS) {
    const o = await one(
      `INSERT INTO orgs (name, kind, network, city, state, blurb, invite_code) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
      [name, kind, network, city, state, blurb, crypto.randomBytes(3).toString('hex').toUpperCase()]
    );
    orgIds[key] = o.id;
  }

  // Seed people can't log in (random password).
  const lockedHash = await bcrypt.hash(crypto.randomBytes(16).toString('hex'), 8);
  const ids = [];
  for (const [i, p] of PEOPLE.entries()) {
    const [name, headline, city, work, skills, interests, canMentor, wantsToLearn, mems] = p;
    const cadence = 'monthly';
    const u = await one(
      `INSERT INTO users (email, password_hash, name, headline, city, community_work, skills, interests, can_mentor, wants_to_learn, cadence, onboarded)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,true) RETURNING id`,
      [`sample${i + 1}@workforgood.app`, lockedHash, name, headline, city, work, skills, interests, canMentor, wantsToLearn, cadence]
    );
    ids.push(u.id);
    for (const [orgKey, role, status, since, until] of mems) {
      if (!orgIds[orgKey]) continue;
      await q(
        `INSERT INTO memberships (user_id, org_id, role, status, since_year, until_year) VALUES ($1,$2,$3,$4,$5,$6)`,
        [u.id, orgIds[orgKey], role, status, since || null, until || null]
      );
    }
  }

  // Affiliation verification for the sample network. Young Muslims orgs use the
  // youngmuslims.com domain, so a YM work login verifies them. In each org, the
  // first sample member counts as verified before launch and vouches for most
  // of the others; every third member is left unverified so there's someone to verify.
  await q(`UPDATE orgs SET email_domain = 'youngmuslims.com' WHERE network = 'Young Muslims'`);
  const orgRows = await q(`SELECT id, network FROM orgs`);
  for (const o of orgRows) {
    const mems = await q('SELECT id, user_id FROM memberships WHERE org_id = $1 ORDER BY id', [o.id]);
    for (const [i, m] of mems.entries()) {
      if (i === 0) {
        await q(`UPDATE memberships SET verified_via = $2, verified_at = now() WHERE id = $1`,
          [m.id, o.network === 'Young Muslims' ? 'email' : 'peer']);
      } else if (i % 3 !== 2) {
        await q(`UPDATE memberships SET verified_via = 'peer', verified_by = $2, verified_at = now() WHERE id = $1`, [m.id, mems[0].user_id]);
      }
    }
  }

  // Some chat history between sample volunteers, so the network (and the
  // "most connected" leaderboard) looks alive.
  const pairs = [
    ['Aisha Rahman', 'Rania Elsayed', 3], ['Fatima Khan', 'Layla Mansour', 5], ['Bilal Ahmed', 'Musa Jallow', 8],
    ['Hamza Ali', 'Ahmed Farooq', 4], ['Noor Abdullah', 'Sumayyah Ibrahim', 10], ['Khadijah Morgan', 'Mariam Toure', 12],
    ['Omar Siddiqui', 'Tariq Hassan', 2], ['Zainab Hussain', 'Amina Osman', 9], ['Junaid Sheikh', 'Aisha Rahman', 15],
    ['Yusuf Patel', 'Hana Qureshi', 6], ['Elijah Brooks', 'Idris Coleman', 11], ['Hassan Raza', 'Fatima Khan', 18],
    ['Safiya Bello', 'Hamza Ali', 20], ['Kareem Haddad', 'Daniyal Mirza', 7], ['Maryam Yusuf', 'Asma Wahid', 13],
    ['Ibrahim Saleh', 'Musa Jallow', 22], ['Sana Javed', 'Bilal Ahmed', 16], ['Layla Mansour', 'Khadijah Morgan', 25],
  ];
  const idOf = (n) => ids[PEOPLE.findIndex((p) => p[0] === n)];
  for (const [a, b, daysAgo] of pairs) {
    const when = new Date(Date.now() - daysAgo * DAY).toISOString();
    await q(
      `INSERT INTO matches (user_a, user_b, source, reason, status, scheduled_at, completed_at, created_at)
       VALUES ($1,$2,'suggested','Seeded history','done',$3,$3,$3)`,
      [idOf(a), idOf(b), when]
    );
  }

  await createDemoUser(DEMO_EMAIL, await bcrypt.hash(DEMO_PASSWORD, 10));

  for (const [orgKey, title, desc, skills, commitment] of NEEDS) {
    await q(
      `INSERT INTO needs (org_id, title, description, skills, commitment) VALUES ($1,$2,$3,$4,$5)`,
      [orgIds[orgKey], title, desc, skills, commitment]
    );
  }
  console.log(`[seed] ${PEOPLE.length + 1} people, ${ORGS.length} organizations, ${NEEDS.length} needs`);
}

// The demo persona: Sara, a current YM Hartford volunteer who grew up at An-Noor.
// "Try the demo" makes a fresh private copy each time, so judges never see
// each other's clicks; the shared judge login uses DEMO_EMAIL.
export async function createDemoUser(email, passwordHash) {
  const orgId = async (name) => (await one('SELECT id FROM orgs WHERE name = $1', [name]))?.id;
  const byName = async (name) => (await one('SELECT id FROM users WHERE name = $1 AND is_demo = false ORDER BY id LIMIT 1', [name]))?.id;
  const demo = await one(
    `INSERT INTO users (email, password_hash, name, headline, linkedin_url, city, community_work, skills, interests,
                        can_mentor, wants_to_learn, cadence, match_style, onboarded, is_demo)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'monthly','balanced',true,true) RETURNING id`,
    [
      email, passwordHash, 'Sara Malik', 'Marketing coordinator · YM Hartford volunteer', null, 'Hartford, CT',
      'Grew up at An-Noor Weekend School and taught the 2nd-grade class in college. Now helps run YM Hartford\'s Ramadan iftar series and its social media.',
      ['Social media', 'Event planning', 'Marketing'], ['Ramadan iftars', 'Youth programs', 'Islamic education'],
      ['Social media', 'Marketing'], ['Fundraising', 'Curriculum design', 'Leadership'],
    ]
  );
  // Sara's YM Hartford affiliation was verified by a fellow member; her An-Noor
  // alumni affiliation is declared but not yet verified.
  const hartford = await orgId('YM Hartford Chapter');
  const voucher = await one(`SELECT user_id FROM memberships WHERE org_id = $1 AND verified_via IS NOT NULL ORDER BY id LIMIT 1`, [hartford]);
  await q(`INSERT INTO memberships (user_id, org_id, role, status, since_year, verified_via, verified_by, verified_at)
           VALUES ($1,$2,'Social media & iftar volunteer','current',2023,'peer',$3,now())`, [demo.id, hartford, voucher?.user_id || null]);
  await q(`INSERT INTO memberships (user_id, org_id, role, status, since_year, until_year) VALUES ($1,$2,'2nd-grade teacher','alumni',2016,2021)`, [demo.id, await orgId('Masjid An-Noor Weekend School')]);

  // Past monthly chats so the demo shows a 3-month streak, badges and reflections.
  const now = Date.now();
  const past = [
    ['Layla Mansour', 66, 'Layla taught at An-Noor too, so we swapped stories about the old 2nd-grade books. She offered to share the YM halaqa curriculum template for our youth nights.', 'Layla is an alum of Masjid An-Noor Weekend School (2013–2019), where you also served. Layla knows about Curriculum design, which you\'re curious about.'],
    ['Rashid Karim', 36, 'Rashid walked me through how YM Dallas plans fundraising dinners: start sponsor asks 8 weeks out and give every table a host. Going to try it for our iftar series.', 'Rashid knows about Fundraising, which you\'re curious about. You share skills in Marketing.'],
    ['Bilal Ahmed', 6, 'Bilal runs the Crescent Relief food-box drive. We\'re going to pair YM Hartford\'s iftar leftovers with a local pantry. Small thing, big barakah.', 'Bilal knows about Fundraising, which you\'re curious about. You both care about Ramadan iftars.'],
  ];
  for (const [name, daysAgo, reflection, reason] of past) {
    const when = new Date(now - daysAgo * DAY);
    const m = await one(
      `INSERT INTO matches (user_a, user_b, period_key, source, reason, status, scheduled_at, completed_at, created_at)
       VALUES ($1,$2,NULL,'suggested',$3,'done',$4,$4,$5) RETURNING id`,
      [demo.id, await byName(name), reason, when.toISOString(), new Date(when.getTime() - 2 * DAY).toISOString()]
    );
    await q('INSERT INTO reflections (match_id, user_id, body, created_at) VALUES ($1,$2,$3,$4)', [m.id, demo.id, reflection, when.toISOString()]);
  }
  // An upcoming chat someone requested with Sara, plus one waiting for her answer.
  await q(
    `INSERT INTO matches (user_a, user_b, source, reason, status, scheduled_at)
     VALUES ($1,$2,'request',$3,'scheduled',$4)`,
    [await byName('Noor Abdullah'), demo.id, 'Noor is curious about Fundraising and Career growth. You both care about Ramadan iftars.', new Date(now + 3 * DAY).toISOString()]
  );
  await q(
    `INSERT INTO matches (user_a, user_b, source, reason, status) VALUES ($1,$2,'request',$3,'suggested')`,
    [await byName('Daniyal Mirza'), demo.id, 'Daniyal is a teen teaching assistant at a weekend school, like you were. He\'s curious about Career growth and Public speaking.']
  );
  // Sara hasn't picked her own Ramadan mentor yet (that's for the judge to try),
  // but Noor has asked Sara to be hers, to show the mentor side.
  await q(
    `INSERT INTO ramadan_mentorships (ramadan_year, mentee_id, mentor_id, status, goals, message)
     VALUES (1448,$1,$2,'requested',$3,$4)`,
    [await byName('Noor Abdullah'), demo.id,
      ['Read one juz of Quran every day', 'Help run 2 iftars at my MSA', 'Send 3 sponsor asks for our Eid event'],
      'Salaam Sara! You made the iftar series look easy. Would you keep me honest this Ramadan? A 15-minute check-in each week is plenty.']
  );
  return demo;
}
