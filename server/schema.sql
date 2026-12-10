CREATE TABLE IF NOT EXISTS orgs (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  kind TEXT NOT NULL,           -- chapter | national_team | sunday_school | msa | relief | masjid
  network TEXT,                 -- e.g. "Young Muslims"
  city TEXT,
  state TEXT,
  blurb TEXT,
  invite_code TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  headline TEXT,
  linkedin_url TEXT,
  city TEXT,
  community_work TEXT,          -- what they've done in the Islamic community
  skills TEXT[] DEFAULT '{}',
  interests TEXT[] DEFAULT '{}',
  can_mentor TEXT[] DEFAULT '{}',
  wants_to_learn TEXT[] DEFAULT '{}',
  cadence TEXT DEFAULT 'weekly',        -- weekly | biweekly | monthly
  match_style TEXT DEFAULT 'balanced',  -- balanced | similar | learn | mentor | interests | random
  ramadan_goal INT DEFAULT 4,
  onboarded BOOLEAN DEFAULT false,
  is_demo BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS memberships (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  org_id INT NOT NULL REFERENCES orgs(id) ON DELETE CASCADE,
  role TEXT,
  status TEXT NOT NULL DEFAULT 'current',  -- current | alumni
  since_year INT,
  until_year INT,
  UNIQUE (user_id, org_id)
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS matches (
  id SERIAL PRIMARY KEY,
  user_a INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,  -- the person the suggestion was made for / requester
  user_b INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  period_key TEXT,                -- e.g. "weekly:2026-12-07" for suggested matches; NULL for direct requests
  source TEXT NOT NULL DEFAULT 'suggested',  -- suggested | request
  reason TEXT,
  status TEXT NOT NULL DEFAULT 'suggested',  -- suggested | accepted | scheduled | done | skipped
  scheduled_at TIMESTAMPTZ,
  meeting_link TEXT,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reflections (
  id SERIAL PRIMARY KEY,
  match_id INT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS needs (
  id SERIAL PRIMARY KEY,
  org_id INT NOT NULL REFERENCES orgs(id) ON DELETE CASCADE,
  posted_by INT REFERENCES users(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  skills TEXT[] DEFAULT '{}',
  commitment TEXT DEFAULT 'one-off',   -- one-off | event | ongoing
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS need_interest (
  need_id INT NOT NULL REFERENCES needs(id) ON DELETE CASCADE,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (need_id, user_id)
);

-- Ramadan accountability mentor: a one-time program. Each person picks ONE
-- mentor for the month of Ramadan; together they set goals and check in weekly.
CREATE TABLE IF NOT EXISTS ramadan_mentorships (
  id SERIAL PRIMARY KEY,
  ramadan_year INT NOT NULL,                -- Hijri year, e.g. 1448
  mentee_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mentor_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'requested', -- requested | active | declined
  goals TEXT[] DEFAULT '{}',
  message TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  accepted_at TIMESTAMPTZ
);
-- "One mentor per Ramadan" is enforced in server/ramadan.js rather than with a
-- unique index, because each demo copy re-creates a sample request to Sara.
DROP INDEX IF EXISTS one_ramadan_mentor;
CREATE INDEX IF NOT EXISTS ramadan_mentee ON ramadan_mentorships (ramadan_year, mentee_id);
CREATE INDEX IF NOT EXISTS ramadan_mentor ON ramadan_mentorships (ramadan_year, mentor_id);

CREATE TABLE IF NOT EXISTS ramadan_checkins (
  id SERIAL PRIMARY KEY,
  mentorship_id INT NOT NULL REFERENCES ramadan_mentorships(id) ON DELETE CASCADE,
  week INT NOT NULL,                        -- 0 = kickoff before Ramadan, 1-4 = weeks of Ramadan
  author_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  note TEXT,
  goal_status TEXT[] DEFAULT '{}',          -- per goal: on_track | behind | done (mentee only)
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (mentorship_id, week, author_id)
);

-- Was this match's "why you two should meet" written by Claude (true) or the template?
ALTER TABLE matches ADD COLUMN IF NOT EXISTS reason_ai BOOLEAN DEFAULT false;
-- Matches are mutual: the reason as the other person (user_b) sees it.
ALTER TABLE matches ADD COLUMN IF NOT EXISTS reason_b TEXT;
ALTER TABLE matches ADD COLUMN IF NOT EXISTS reason_b_ai BOOLEAN DEFAULT false;

-- Affiliations: anyone can declare one and it shows right away. It becomes
-- "Verified" when a verified member of the same organization vouches for it
-- (peer), or when the person signs in with an email on the organization's
-- domain (email). No admin approval.
ALTER TABLE orgs ADD COLUMN IF NOT EXISTS email_domain TEXT;
ALTER TABLE memberships ADD COLUMN IF NOT EXISTS verified_via TEXT;   -- peer | email | NULL
ALTER TABLE memberships ADD COLUMN IF NOT EXISTS verified_by INT REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE memberships ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ;

-- Sign-in: a personal Google login first; LinkedIn or a work Google login can
-- be added later. Password logins remain for the demo account.
ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;
CREATE TABLE IF NOT EXISTS user_logins (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,          -- google | linkedin
  subject TEXT NOT NULL,           -- the provider's stable user id
  email TEXT,
  kind TEXT DEFAULT 'personal',    -- personal | work
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (provider, subject)
);

-- Vouches made from a demo copy stay private to it, so judges don't change the
-- shared sample network for each other. Deleted with the demo copy.
CREATE TABLE IF NOT EXISTS demo_vouches (
  demo_user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  membership_id INT NOT NULL REFERENCES memberships(id) ON DELETE CASCADE,
  PRIMARY KEY (demo_user_id, membership_id)
);

-- Whoever adds an organization is its founder and is verified for it automatically.
ALTER TABLE orgs ADD COLUMN IF NOT EXISTS created_by INTEGER REFERENCES users(id) ON DELETE SET NULL;

-- One match email per person per matching round.
CREATE TABLE IF NOT EXISTS email_log (
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  period_key TEXT NOT NULL,
  sent_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (user_id, period_key)
);

-- Coffee chats are monthly for everyone (Dec 10).
ALTER TABLE users ALTER COLUMN cadence SET DEFAULT 'monthly';
UPDATE users SET cadence = 'monthly' WHERE cadence IS DISTINCT FROM 'monthly';

-- "Can't make it": the person who let their match know, and why.
ALTER TABLE matches ADD COLUMN IF NOT EXISTS cant_make_it_by INT REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE matches ADD COLUMN IF NOT EXISTS cant_make_it_note TEXT;
ALTER TABLE matches ADD COLUMN IF NOT EXISTS cant_make_it_at TIMESTAMPTZ;
