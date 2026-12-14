-- Application data for KartuBisnisKu on Cloudflare D1: users, sessions, public cards,
-- card images, visit/click analytics and upgrade requests.
-- The admin dashboard reads these rows together with the 0001_admin tables.

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY NOT NULL,
  email TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  full_name TEXT NOT NULL DEFAULT '',
  business TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  tier TEXT NOT NULL DEFAULT 'free' CHECK (tier IN ('free', 'pro', 'superpro')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending')),
  requested_tier TEXT CHECK (requested_tier IN ('pro', 'superpro')),
  requested_founder INTEGER NOT NULL DEFAULT 0 CHECK (requested_founder IN (0, 1)),
  is_founder INTEGER NOT NULL DEFAULT 0 CHECK (is_founder IN (0, 1)),
  expires_at TEXT,
  is_admin INTEGER NOT NULL DEFAULT 0 CHECK (is_admin IN (0, 1)),
  warnings INTEGER NOT NULL DEFAULT 0 CHECK (warnings >= 0),
  card_status TEXT NOT NULL DEFAULT 'active'
    CHECK (card_status IN ('active', 'warning', 'frozen', 'blocked')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS users_email_idx ON users(email);

CREATE TABLE IF NOT EXISTS user_sessions (
  token_hash TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS user_sessions_user_idx ON user_sessions(user_id);

CREATE TABLE IF NOT EXISTS public_cards (
  slug TEXT PRIMARY KEY NOT NULL,
  owner_id TEXT,
  tier TEXT NOT NULL DEFAULT 'free' CHECK (tier IN ('free', 'pro', 'superpro')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'frozen', 'blocked')),
  data TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS public_cards_owner_idx
  ON public_cards(owner_id) WHERE owner_id IS NOT NULL;

-- Each photo is its own row: D1 limits one SQL statement to 100 kB, so base64 photos
-- must not travel inside the card JSON.
CREATE TABLE IF NOT EXISTS card_images (
  slug TEXT NOT NULL,
  slot TEXT NOT NULL,
  data TEXT NOT NULL,
  PRIMARY KEY (slug, slot)
);

CREATE TABLE IF NOT EXISTS card_analytics (
  id TEXT PRIMARY KEY NOT NULL,
  slug TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('view', 'click')),
  button TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS card_analytics_slug_idx ON card_analytics(slug, created_at);

CREATE TABLE IF NOT EXISTS card_upgrades (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  email TEXT NOT NULL,
  tier TEXT NOT NULL CHECK (tier IN ('pro', 'superpro')),
  founder INTEGER NOT NULL DEFAULT 0 CHECK (founder IN (0, 1)),
  amount INTEGER NOT NULL DEFAULT 0 CHECK (amount >= 0),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS card_upgrades_status_idx ON card_upgrades(status, created_at);
