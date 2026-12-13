-- One row per paid-plan order (PRO / SUPER PRO), created before the buyer is sent
-- to WhatsApp. The admin dashboard marks it PAID when the plan is activated.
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
  created_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS orders_id_order_idx ON orders(id_order);
CREATE INDEX IF NOT EXISTS orders_email_idx ON orders(email, status);
