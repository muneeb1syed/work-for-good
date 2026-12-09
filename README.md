# Work for Good

Coffee-chat mentorship and alumni networks for Muslim volunteers, all year, with a
one-time Ramadan accountability mentor as the highlight.
Built during the BuildGood Ramadan Buildathon 2026 (7–13 Dec), Social Good track.

Every Ramadan, thousands of Muslims run iftars, food drives and Sunday-school classes. After Eid, the
connections fade. Work for Good keeps people who *already volunteer* connected:

- **Ramadan accountability mentor (the highlight).** Before Ramadan, pick **one** mentor from the network,
  set up to three goals together, then check in once a week through the month (kickoff + weeks 1–4). Mentors
  accept or decline; sample mentors in the demo say yes right away. It's a one-time program per Ramadan.
- **Weekly coffee-chat match**, at the pace you choose (weekly, every 2 weeks or monthly). The match is mutual
  and fixed for the round: both people see the same match, with no skipping or rerolling. Each one comes with a 1–2 sentence **"why you two should meet"**
  written by Claude (Haiku) from both profiles, or a template reason when no API key is set.
  The only thing you can turn down is a direct chat request someone sent you.
- **Affiliations as badges.** Anyone can browse any organization and declare an affiliation (current or alum);
  it shows right away. It becomes **✓ Verified** when a member whose own affiliation is verified vouches for it,
  or when you sign in with an email on the organization's domain (e.g. `@youngmuslims.com`). Whoever adds an organization is its
  **Founder** and is verified for it, so a new organization can start verifying right away. No admin approval.
- **Alumni network per organization**: chapters, national teams, Sunday/weekend schools, MSAs and relief orgs,
  showing who serves now, who served before, and similar organizations elsewhere, plus an invite link.
- **Give back**: organizations post volunteer roles and projects, and the ones that fit your skills come first.
- **Streaks, points and badges** (including Accountable and Ramadan Mentor).
- **Onboarding with Qur'an and hadith reminders**, each with its source, on why serving the community matters.
- **Sign-in**: we suggest a personal Google account first; LinkedIn or a work Google login can be linked later
  from your profile. Email and password remain as a fallback.

## For judges

- Open the live app and press **Try the demo**. You get a private copy of "Sara", a YM Hartford volunteer,
  with 3 weeks of chat history and a request from Noor to be her Ramadan mentor. Nothing you click (including
  verifying someone) affects anyone else.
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

### Optional keys (set as Replit Secrets or environment variables; never commit them)

| Variable | Turns on |
|---|---|
| `ANTHROPIC_API_KEY` | AI-written "why you two should meet" notes (model `claude-haiku-5-5`) |
| `GOOGLE_CLIENT_ID` | "Sign in with Google" (Google Identity Services web client; add your app URL as an authorized JavaScript origin) |
| `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET` | "Sign In with LinkedIn using OpenID Connect" (redirect URL: `<app URL>/api/auth/linkedin/callback`) |
| `RESEND_API_KEY`, `EMAIL_FROM` | The weekly match email ("Your coffee chat this week") through [Resend](https://resend.com). Sample and demo accounts are never emailed. On a host that sleeps when idle, also schedule `npm run email:weekly`. Anyone signed in can preview their email from Home. |
| `PUBLIC_URL` | Your app's public URL, if the LinkedIn redirect needs it spelled out |

Without them the app still works: template match reasons and email/password sign-in.

## Stack

React + Vite front end, Express API, Postgres (`pg` on Replit/Neon, PGlite locally). Matching lives in
`server/matching.js` and is a transparent weighted score; `server/ai.js` turns its facts into a short note.
The Ramadan program is in `server/ramadan.js`, sign-in and email-domain verification in `server/auth.js`.

## Brand

Young Muslims 2027 kit: Royal Blue `#234080`, Midnight Blue `#16294F`, Sky Blue `#4A90D9`, Cool Slate `#99ADC8`;
Boldonse for display headlines and Figtree for text, with organic blobs, rings and arcs as accents (from the
YM brandbook). The Work for Good mark and wordmark are original; no third-party logo is used.

## Tools used

Built with Claude Code (AI coding assistant). Hosted on Replit.

## Sources

- US mosques: 2,769 (ISPU, *American Mosque Survey 2020*). About 71% of mosques run a regular weekend school
  (Hartford Institute, *The American Mosque*).
- Hadith references are shown in the app with their sources, and should be reviewed by a qualified person.
