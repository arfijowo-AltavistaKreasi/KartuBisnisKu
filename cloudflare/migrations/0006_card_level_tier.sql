-- Stage B: tier and payment per card.
ALTER TABLE public_cards ADD COLUMN expires_at TEXT;
ALTER TABLE public_cards ADD COLUMN is_founder INTEGER NOT NULL DEFAULT 0;
ALTER TABLE card_upgrades ADD COLUMN card_slug TEXT;
ALTER TABLE orders ADD COLUMN card_slug TEXT;