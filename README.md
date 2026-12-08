# Work for Good ☕

**Coffee-chat mentorship and alumni networks for Muslim volunteers.**
Built during the BuildGood Ramadan Buildathon 2026 (7–13 Dec), Social Good track.

Every Ramadan, thousands of Muslims run iftars, food drives and Sunday-school classes. After Eid, the
connections fade. Work for Good keeps people who *already volunteer* connected:

- **Weekly coffee-chat match**, at the pace you choose (weekly, every 2 weeks or monthly), with a clear
  reason for each pairing: a mentor in what you want to learn, someone who wants what you know, an alum of
  your organization, someone doing the same work in another city, or a surprise.
- **Streaks, badges and a 30-day goal** to keep you showing up.
- **Alumni network per organization**: chapters, national teams, Sunday/weekend schools, MSAs and relief orgs,
  showing who serves now, who served before, and similar organizations elsewhere.
- **Give back**: organizations post needs, and the ones that fit your skills come first.
- **Onboarding with Qur'an and hadith reminders**, each with its source, on why serving the community matters.

## For judges

- Open the live app and press **Try the demo**. You get a private copy of "Sara", a YM Hartford volunteer,
  with 3 weeks of chat history, so nothing you click affects anyone else.
- Shared test account: `demo@workforgood.app` / `ramadan2027`
- Everyone else in the network is **sample data** (fictional people; some organization names are stand-ins).

## Run it

```bash
npm install
npm run build
npm start          # http://localhost:3001
# or, while developing:
npm run dev        # API on :3001, Vite on :5173
```

With no `DATABASE_URL`, it uses an embedded Postgres (PGlite) in `.data/`. On Replit, add the PostgreSQL
tool and `DATABASE_URL` is set for you. The schema and sample data are created on first start.
`npm run seed:reset` wipes the database and reseeds it.

## Stack

React + Vite front end, Express API, Postgres (`pg` on Replit/Neon, PGlite locally). Matching lives in
`server/matching.js` and is a transparent weighted score, not a black box: every match shows why it was made.

## Tools used

Built with Claude Code (AI coding assistant). Hosted on Replit.

## Sources

- US mosques: 2,769 (ISPU, *American Mosque Survey 2020*). About 71% of mosques run a regular weekend school
  (Hartford Institute, *The American Mosque*).
- Hadith references are shown in the app with their sources, and should be reviewed by a qualified person.
