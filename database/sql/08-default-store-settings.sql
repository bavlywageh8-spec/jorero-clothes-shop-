-- ============================================================================
-- jorero 08 - DEFAULT STORE SETTINGS
-- ----------------------------------------------------------------------------
-- What it does: adds the first settings row (store name, free shipping amount, discount code) if it is missing.
-- Run it after: 01-tables.sql
-- Safe to run more than once. Paste it in Supabase > SQL Editor and click Run.
-- ============================================================================

BEGIN;

INSERT INTO store_settings (id, store_name, free_shipping_threshold_egp, promo_code,
                            promo_discount_percent, promo_enabled, support_email)
VALUES (1, 'jorero', 1000, 'MOOD15', 15, TRUE, 'studio@jorero.com')
ON CONFLICT (id) DO NOTHING;

COMMIT;
