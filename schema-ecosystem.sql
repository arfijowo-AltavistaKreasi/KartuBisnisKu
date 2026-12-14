-- Blueprint schema for the UMKM SaaS ecosystem on Cloudflare D1.
-- Shared core tables are used by all apps. Application tables use prefixes:
--   kbk_ = KartuBisnisKu (this file keeps the legacy KBK table names too)
--   dok_ = DokumenKu (reserved)
--   ask_ = AsistenKu (reserved)
-- Run with CREATE TABLE IF NOT EXISTS / ALTER TABLE only. Never DROP TABLE.

-- =========================
-- Shared core
-- =========================
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY NOT NULL,
  email TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  full_name TEXT NOT NULL DEFAULT '',
  business TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  tier TEXT NOT NULL DEFAULT 'free',
  status TEXT NOT NULL DEFAULT 'active',
  requested_tier TEXT,
  requested_founder INTEGER NOT NULL DEFAULT 0,
  is_founder INTEGER NOT NULL DEFAULT 0,
  expires_at TEXT,
  is_admin INTEGER NOT NULL DEFAULT 0,
  warnings INTEGER NOT NULL DEFAULT 0,
  card_status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_idx ON users(email);

CREATE TABLE IF NOT EXISTS business_profiles (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  business_name TEXT NOT NULL DEFAULT '',
  tagline TEXT NOT NULL DEFAULT '',
  phone_wa TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  logo_url TEXT NOT NULL DEFAULT '',
  signature_png_url TEXT NOT NULL DEFAULT '',
  bank_info_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS business_profiles_user_idx ON business_profiles(user_id);

CREATE TABLE IF NOT EXISTS user_subscriptions (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  app_code TEXT NOT NULL CHECK (app_code IN ('ALL_BUNDLE', 'KARTUBISNISKU', 'DOKUMENKU', 'ASISTENKU')),
  tier TEXT NOT NULL DEFAULT 'FREE' CHECK (tier IN ('FREE', 'PRO', 'SUPER_PRO')),
  promo_code TEXT NOT NULL DEFAULT '',
  expires_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS user_subscriptions_user_app_idx ON user_subscriptions(user_id, app_code);

CREATE TABLE IF NOT EXISTS ai_usage_logs (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  app_code TEXT NOT NULL,
  feature_name TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ai_usage_logs_user_idx ON ai_usage_logs(user_id, created_at);

-- =========================
-- KartuBisnisKu application tables
-- =========================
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
  tier TEXT NOT NULL DEFAULT 'free',
  status TEXT NOT NULL DEFAULT 'active',
  data TEXT NOT NULL DEFAULT '{}',
  expires_at TEXT,
  is_founder INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS card_images (
  slug TEXT NOT NULL,
  slot TEXT NOT NULL,
  data TEXT NOT NULL,
  PRIMARY KEY (slug, slot)
);

CREATE TABLE IF NOT EXISTS card_analytics (
  id TEXT PRIMARY KEY NOT NULL,
  slug TEXT NOT NULL,
  kind TEXT NOT NULL,
  button TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS card_analytics_slug_idx ON card_analytics(slug, created_at);

CREATE TABLE IF NOT EXISTS card_upgrades (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  email TEXT NOT NULL,
  card_slug TEXT,
  tier TEXT NOT NULL,
  founder INTEGER NOT NULL DEFAULT 0,
  amount INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS card_upgrades_status_idx ON card_upgrades(status, created_at);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY NOT NULL,
  id_order TEXT NOT NULL,
  user_id TEXT,
  nama TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL,
  paket TEXT NOT NULL,
  kode_promo TEXT NOT NULL DEFAULT '',
  nominal INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'PENDING',
  card_url TEXT,
  card_slug TEXT,
  created_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS orders_id_order_idx ON orders(id_order);
CREATE INDEX IF NOT EXISTS orders_email_idx ON orders(email, status);

CREATE TABLE IF NOT EXISTS ai_copy_usage (
  key TEXT NOT NULL,
  day TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (key, day)
);

CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  business TEXT NOT NULL,
  card_link TEXT NOT NULL DEFAULT '',
  tier TEXT NOT NULL DEFAULT 'free',
  joined_month TEXT NOT NULL DEFAULT '01',
  joined_year INTEGER NOT NULL DEFAULT 2026,
  expires_at TEXT,
  warnings INTEGER NOT NULL DEFAULT 0,
  card_status TEXT NOT NULL DEFAULT 'active',
  is_founder INTEGER NOT NULL DEFAULT 0,
  last_updated_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS admin_users_email_unique_idx ON admin_users(email);

CREATE TABLE IF NOT EXISTS admin_orders (
  id TEXT PRIMARY KEY NOT NULL,
  user_email TEXT NOT NULL,
  package TEXT NOT NULL,
  amount INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  email_status TEXT NOT NULL DEFAULT 'belum_kirim',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_cards (
  id TEXT PRIMARY KEY NOT NULL,
  user_email TEXT NOT NULL,
  card_link TEXT NOT NULL DEFAULT '',
  card_data TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_vouchers (
  id TEXT PRIMARY KEY NOT NULL,
  code TEXT NOT NULL UNIQUE,
  discount_amount INTEGER NOT NULL,
  used_count INTEGER NOT NULL DEFAULT 0,
  max_use INTEGER NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_reports (
  id TEXT PRIMARY KEY NOT NULL,
  reporter TEXT NOT NULL,
  reported_card TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_tickets (
  id TEXT PRIMARY KEY NOT NULL,
  user_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_broadcasts (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_blocked_emails (
  email TEXT PRIMARY KEY NOT NULL,
  reason TEXT NOT NULL,
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_logs (
  id TEXT PRIMARY KEY NOT NULL,
  actor_email TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  reason TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS admin_logs_created_at_idx ON admin_logs(created_at);
CREATE INDEX IF NOT EXISTS admin_logs_actor_idx ON admin_logs(actor_email);
