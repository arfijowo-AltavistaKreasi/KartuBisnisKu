-- Daily counter of "Racik Bio & Promo AI" requests, per account or per visitor IP.
CREATE TABLE IF NOT EXISTS ai_copy_usage (
  key TEXT NOT NULL,
  day TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0 CHECK (count >= 0),
  updated_at TEXT NOT NULL,
  PRIMARY KEY (key, day)
);
