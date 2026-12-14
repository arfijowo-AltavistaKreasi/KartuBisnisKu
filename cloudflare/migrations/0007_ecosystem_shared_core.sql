-- Shared core tables for the UMKM SaaS ecosystem.
-- KartuBisnisKu keeps its kbk_* application tables; DokumenKu and AsistenKu
-- will use dok_* and ask_* prefixes in their own repositories.
-- This migration only adds tables/columns and copies data. It never drops data.
-- full_name is already created by 0002 and repaired at runtime by schema.server.ts,
-- so it is not re-added here; this keeps the migration safe to run more than once.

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

-- Copy identity into full_name for accounts that only have name.
UPDATE users SET full_name = name WHERE (full_name IS NULL OR full_name = '') AND (name IS NOT NULL AND name <> '');

-- One business profile per existing user (idempotent).
INSERT INTO business_profiles (id, user_id, business_name, tagline, phone_wa, address, logo_url, signature_png_url, bank_info_json, created_at)
SELECT u.id, u.id, COALESCE(u.business, ''), '', '', '', '', '', '{}', COALESCE(u.created_at, '')
FROM users u
WHERE NOT EXISTS (SELECT 1 FROM business_profiles b WHERE b.user_id = u.id);

-- One KartuBisnisKu subscription per existing user (idempotent).
INSERT INTO user_subscriptions (id, user_id, app_code, tier, promo_code, expires_at, created_at)
SELECT u.id, u.id, 'KARTUBISNISKU',
  CASE u.tier WHEN 'superpro' THEN 'SUPER_PRO' WHEN 'pro' THEN 'PRO' ELSE 'FREE' END,
  '', u.expires_at, COALESCE(u.created_at, '')
FROM users u
WHERE NOT EXISTS (SELECT 1 FROM user_subscriptions s WHERE s.user_id = u.id AND s.app_code = 'KARTUBISNISKU');
