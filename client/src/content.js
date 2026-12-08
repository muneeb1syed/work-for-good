// Ayat and ahadith shown through onboarding and on the home screen.
// References are given so they can be checked; have each one reviewed by a
// qualified person before launch.
export const REMINDERS = [
  {
    text: 'The most beloved of people to Allah are those most beneficial to people… and that I walk with a brother in need is more beloved to me than doing i‘tikāf in this masjid for a month.',
    source: 'al-Ṭabarānī; graded ḥasan by al-Albānī (Ṣaḥīḥ al-Jāmi‘ 176)',
    note: 'Even the last ten nights of Ramadan don’t outweigh showing up for someone.',
  },
  {
    text: 'Help one another in righteousness and piety.',
    source: 'Qur’an, al-Mā’idah 5:2',
    note: 'Service was never meant to be done alone.',
  },
  {
    text: 'Whoever gives iftar to a fasting person will have a reward like theirs, without the fasting person’s reward being reduced at all.',
    source: 'al-Tirmidhī 807 (ṣaḥīḥ)',
    note: 'Every iftar you help run multiplies.',
  },
  {
    text: 'Allah helps His servant as long as the servant helps his brother.',
    source: 'Ṣaḥīḥ Muslim 2699',
    note: 'When you make time for someone else, Allah makes room for you.',
  },
  {
    text: 'Whoever guides someone to good will have a reward like the one who does it.',
    source: 'Ṣaḥīḥ Muslim 1893',
    note: 'A good coffee chat can be that guidance.',
  },
  {
    text: 'The religion is sincere counsel (naṣīḥah).',
    source: 'Ṣaḥīḥ Muslim 55',
    note: 'Mentorship is naṣīḥah: honest, caring advice.',
  },
  {
    text: 'The believers are like a building, each part strengthening the other.',
    source: 'Ṣaḥīḥ al-Bukhārī 481; Ṣaḥīḥ Muslim 2585',
    note: 'Alumni and new volunteers: one structure.',
  },
  {
    text: 'None of you truly believes until he loves for his brother what he loves for himself.',
    source: 'Ṣaḥīḥ al-Bukhārī 13; Ṣaḥīḥ Muslim 45',
    note: 'Share what you’ve learned the way you wish someone had shared with you.',
  },
];

export const reminderOfTheDay = () => REMINDERS[Math.floor(Date.now() / 86400000) % REMINDERS.length];

export const ORG_KINDS = {
  chapter: 'Chapter',
  national_team: 'National team',
  sunday_school: 'Sunday / weekend school',
  msa: 'MSA',
  relief: 'Relief org',
  masjid: 'Masjid',
};

export const SKILL_SUGGESTIONS = [
  'Event planning', 'Fundraising', 'Teaching', 'Curriculum design', 'Social media', 'Graphic design',
  'Public speaking', 'Volunteer management', 'Project management', 'Grant writing', 'Web development',
  'Data analysis', 'Video editing', 'Youth mentorship', 'Counseling', 'Arabic', 'Quran tajweed',
  'Finance', 'Marketing', 'Operations', 'Writing', 'Leadership', 'Community outreach', 'Photography',
];

export const INTEREST_SUGGESTIONS = [
  'Ramadan iftars', 'Youth programs', 'Islamic education', 'Food drives', 'Sisters\' programs',
  'Mental health', 'Career growth', 'Tech for good', 'Refugee support', 'Dawah', 'Seerah',
  'Interfaith work', 'Sports', 'Entrepreneurship',
];

export const MATCH_STYLES = [
  { id: 'balanced', label: 'Balanced', desc: 'A bit of everything, the best overall fit' },
  { id: 'learn', label: 'Find me a mentor', desc: 'People who can teach what I want to learn' },
  { id: 'mentor', label: 'Let me mentor', desc: 'People who want to learn what I know' },
  { id: 'similar', label: 'Similar work', desc: 'People doing my kind of service elsewhere' },
  { id: 'interests', label: 'Shared interests', desc: 'People who care about the same causes' },
  { id: 'random', label: 'Surprise me', desc: 'Anyone in the network, at random' },
];

export const CADENCES = [
  { id: 'weekly', label: 'Weekly' },
  { id: 'biweekly', label: 'Every 2 weeks' },
  { id: 'monthly', label: 'Monthly' },
];

// Ramadan 1448 is expected to begin around 8 February 2027 (subject to moon sighting).
export const RAMADAN_START = new Date('2027-02-08T00:00:00').getTime();
