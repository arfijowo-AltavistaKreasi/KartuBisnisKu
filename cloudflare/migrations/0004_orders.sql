-- Payment orders created when a user confirms a paid plan on /buat.
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY NOT NULL,
  id_order TEXT,
  user_id TEXT,
  card_id TEXT,
  slug TEXT,
  nama TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  paket TEXT NOT NULL,
  kode_promo TEXT NOT NULL DEFAULT '',
  nominal INTEGER NOT NULL DEFAULT 0 CHECK (nominal >= 0),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'paid', 'refunded', 'free')),
  email_status TEXT NOT NULL DEFAULT 'belum_kirim',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS orders_created_at_idx ON orders(created_at);
CREATE INDEX IF NOT EXISTS orders_email_idx ON orders(email);
CREATE INDEX IF NOT EXISTS orders_status_idx ON orders(status);
CREATE INDEX IF NOT EXISTS orders_id_order_idx ON orders(id_order);
