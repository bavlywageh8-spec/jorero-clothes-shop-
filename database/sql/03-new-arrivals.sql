-- ============================================================================
-- jorero 03 - NEW ARRIVALS
-- ----------------------------------------------------------------------------
-- What it does: a product is New only when you mark it New (New button in the admin page). Products you add from the admin are marked New automatically.
-- Run it after: 01-tables.sql
-- Safe to run more than once. Paste it in Supabase > SQL Editor and click Run.
-- ============================================================================

BEGIN;

ALTER TABLE products ADD COLUMN IF NOT EXISTS is_new_arrival BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE products ALTER COLUMN is_new_arrival SET DEFAULT FALSE;

-- One time: clear the New flag on the sample products that shipped with the site.
-- Delete this statement if you already marked real products as New.
UPDATE products SET is_new_arrival = FALSE
WHERE id IN ('jrr-hoodie-obsidian', 'jrr-tee-sand', 'jrr-jacket-utility', 'jrr-hoodie-oatmeal');

CREATE INDEX IF NOT EXISTS idx_products_new_arrival ON products (is_new_arrival) WHERE is_new_arrival;

COMMIT;

-- Handy queries:
--   SELECT id, name_en FROM products WHERE is_new_arrival ORDER BY created_at DESC;
--   UPDATE products SET is_new_arrival = TRUE  WHERE id = 'PRODUCT_ID';
--   UPDATE products SET is_new_arrival = FALSE WHERE id = 'PRODUCT_ID';
