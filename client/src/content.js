// Ayat and ahadith shown through onboarding and on the home screen.
// References are given so they can be checked; have each one reviewed by a
// qualified person before launch.
export const REMINDERS = [
  {
    text: 'The most beloved of people to Allah are those most beneficial to people.',
    source: 'al-Ṭabarānī; graded ḥasan by al-Albānī (Ṣaḥīḥ al-Jāmi‘ 176)',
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
    note: 'A good conversation is naṣīḥah: honest, caring advice, given both ways.',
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

// How someone moves through Work for Good, shown in onboarding.
export const JOURNEY = [
  { icon: '☕', title: 'Coffee chat', text: 'Low effort, low barrier. Talk about anything: your career, a city you might move to, or the work someone does.' },
  { icon: '🧭', title: 'Explore', text: 'Each chat shows you new people, organizations and kinds of service you didn’t know about.' },
  { icon: '🤲', title: 'Give back', text: 'When something clicks, raise your hand for a volunteer role or project an organization has posted.' },
];

// Shown in onboarding and on the Ramadan page.
export const MISSED_CHAT_LIMIT = 4;
// General questions, shown on the landing page.
export const FAQ = [
  {
    q: 'Why isn’t there a mentor or mentee label?',
    a: 'Everyone has something to learn, and everyone has something to teach. We believe in letting people talk together as equals, so there are no mentors or mentees here, just two members having a conversation. Each of you shares what you know and asks about what you’re curious about.',
  },
  {
    q: 'Do I need to volunteer somewhere already?',
    a: 'No. Work for Good is for anyone who’s community-minded: people who haven’t found their place yet, people already serving, and accomplished professionals whose experience others would love to learn from. A coffee chat is the easiest way to start.',
  },
  {
    q: 'What do we talk about?',
    a: 'Whatever you like: career advice, a city you might move to, the work someone does, or the weather. The topic matters less than the connection.',
  },
];

// Shown on the Ramadan page and the landing page.
export const RAMADAN_FAQ = [
  {
    q: 'Why is the Ramadan accountability partner a one-time program?',
    a: 'It runs once a year, for the month of Ramadan only: one partner, up to three goals, a kickoff call and a weekly check-in. Keeping it short and once a year keeps it special and easy to say yes to.',
  },
  {
    q: 'Why does it need me to use the app all year?',
    a: 'Accountability only works with someone you already trust. The coffee chats you have through the year are how you meet that person. People you’ve already met are suggested first when you choose a partner, so the program works because the network was built before Ramadan started.',
  },
  {
    q: 'Who can be my partner?',
    a: 'Anyone in the network who says yes and doesn’t already have a partner. People you’ve already had coffee with come first.',
  },
  {
    q: 'Can I have more than one partner?',
    a: 'No. Ramadan is about one other person: you pick one partner, and you’re each other’s partner for the whole month. You check in on their goals and they check in on yours.',
  },
  {
    q: 'What happens after Ramadan?',
    a: 'The program ends with the month. Your coffee chats keep going every month, so you’re already connected when next Ramadan comes.',
  },
];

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
  'Career advice', 'Moving to a new city', 'Travel', 'Getting more involved', 'Starting a project',
  'Ramadan iftars', 'Youth programs', 'Islamic education', 'Food drives', 'Sisters\' programs',
  'Mental health', 'Career growth', 'Tech for good', 'Refugee support', 'Dawah', 'Seerah',
  'Interfaith work', 'Sports', 'Entrepreneurship',
];

export const MATCH_STYLES = [
  { id: 'balanced', label: 'Balanced', desc: 'A bit of everything, the best overall fit' },
  { id: 'learn', label: 'Help me learn', desc: 'People who know about what I’m curious about' },
  { id: 'mentor', label: 'Let me share', desc: 'People curious about what I know' },
  { id: 'similar', label: 'Similar work', desc: 'People doing my kind of work or service elsewhere' },
  { id: 'interests', label: 'Shared interests', desc: 'People who care about the same causes' },
  { id: 'random', label: 'Surprise me', desc: 'Anyone in the network, at random' },
];

// Coffee chats are monthly for everyone.
export const CADENCES = [
  { id: 'monthly', label: 'Monthly' },
];

// Ramadan 1448 is expected to begin around 8 February 2027 (subject to moon sighting).
export const RAMADAN_START = new Date('2027-02-08T00:00:00').getTime();
