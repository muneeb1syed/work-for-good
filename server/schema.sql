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
