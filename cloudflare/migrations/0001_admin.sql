CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  business TEXT NOT NULL,
  card_link TEXT NOT NULL DEFAULT '',
  tier TEXT NOT NULL DEFAULT 'free'
    CHECK (tier IN ('free', 'pro', 'superpro', 'founder')),
  joined_month TEXT NOT NULL CHECK (joined_month BETWEEN '01' AND '12'),
  joined_year INTEGER NOT NULL,
  expires_at TEXT,
  warnings INTEGER NOT NULL DEFAULT 0 CHECK (warnings >= 0),
  card_status TEXT NOT NULL DEFAULT 'active'
    CHECK (card_status IN ('active', 'warning', 'frozen', 'blocked')),
  is_founder INTEGER NOT NULL DEFAULT 0 CHECK (is_founder IN (0, 1)),
  last_updated_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS admin_users_email_unique_idx ON admin_users(email);
CREATE INDEX IF NOT EXISTS admin_users_expires_at_idx ON admin_users(expires_at);
CREATE INDEX IF NOT EXISTS admin_users_status_idx ON admin_users(card_status);

CREATE TABLE IF NOT EXISTS admin_orders (
  id TEXT PRIMARY KEY NOT NULL,
  user_email TEXT NOT NULL,
  package TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount >= 0),
  status TEXT NOT NULL CHECK (status IN ('pending', 'paid', 'refunded', 'free')),
  email_status TEXT NOT NULL DEFAULT 'belum_kirim',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS admin_orders_created_at_idx ON admin_orders(created_at);
CREATE INDEX IF NOT EXISTS admin_orders_email_idx ON admin_orders(user_email);
CREATE INDEX IF NOT EXISTS admin_orders_status_idx ON admin_orders(status);

CREATE TABLE IF NOT EXISTS admin_cards (
  id TEXT PRIMARY KEY NOT NULL,
  user_email TEXT NOT NULL,
  card_link TEXT NOT NULL DEFAULT '',
  card_data TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'frozen', 'blocked')),
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS admin_cards_email_idx ON admin_cards(user_email);

CREATE TABLE IF NOT EXISTS admin_vouchers (
  id TEXT PRIMARY KEY NOT NULL,
  code TEXT NOT NULL UNIQUE,
  discount_amount INTEGER NOT NULL CHECK (discount_amount > 0),
  used_count INTEGER NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  max_use INTEGER NOT NULL CHECK (max_use > 0),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_reports (
  id TEXT PRIMARY KEY NOT NULL,
  reporter TEXT NOT NULL,
  reported_card TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'acted', 'rejected')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_tickets (
  id TEXT PRIMARY KEY NOT NULL,
  user_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'in_progress', 'closed')),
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
