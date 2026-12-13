-- ============================================================================
-- jorero 02 - PRICES, DISCOUNTS AND STOCK
-- ----------------------------------------------------------------------------
-- What it does: lets the admin page edit price, discount % and stock, and keeps the numbers sensible.
-- Run it after: 01-tables.sql
-- Safe to run more than once. Paste it in Supabase > SQL Editor and click Run.
-- ============================================================================

BEGIN;

ALTER TABLE products ADD COLUMN IF NOT EXISTS original_price_egp INTEGER;   -- normal price before a discount
ALTER TABLE products ADD COLUMN IF NOT EXISTS discount_percent   INTEGER;   -- 1-90, NULL = no discount
ALTER TABLE products ADD COLUMN IF NOT EXISTS stock              INTEGER NOT NULL DEFAULT 25;
ALTER TABLE products ADD COLUMN IF NOT EXISTS is_offer           BOOLEAN NOT NULL DEFAULT FALSE;

-- Repair old rows first, so the checks below can never fail:
-- a discount needs a normal price that is higher than the selling price
UPDATE products
SET original_price_egp = NULL, discount_percent = NULL
WHERE (original_price_egp IS NOT NULL AND original_price_egp <= price_egp)
   OR (discount_percent IS NOT NULL AND original_price_egp IS NULL)
   OR (discount_percent IS NOT NULL AND discount_percent NOT BETWEEN 1 AND 90);
UPDATE products SET stock = 0 WHERE stock < 0;

ALTER TABLE products DROP CONSTRAINT IF EXISTS products_price_positive;
ALTER TABLE products ADD  CONSTRAINT products_price_positive CHECK (price_egp > 0);

ALTER TABLE products DROP CONSTRAINT IF EXISTS products_discount_range;
ALTER TABLE products ADD  CONSTRAINT products_discount_range
  CHECK (discount_percent IS NULL OR (discount_percent BETWEEN 1 AND 90));

ALTER TABLE products DROP CONSTRAINT IF EXISTS products_stock_not_negative;
ALTER TABLE products ADD  CONSTRAINT products_stock_not_negative CHECK (stock >= 0);

CREATE INDEX IF NOT EXISTS idx_products_offer ON products (is_offer) WHERE is_offer;

COMMIT;

-- Handy queries (copy one when you need it):
--   20% discount on a product whose normal price is 1000:
--   UPDATE products SET original_price_egp = 1000, discount_percent = 20,
--          price_egp = ROUND(1000 * 0.80), is_offer = TRUE WHERE id = 'PRODUCT_ID';
--   Remove a discount:
--   UPDATE products SET price_egp = COALESCE(original_price_egp, price_egp),
--          original_price_egp = NULL, discount_percent = NULL, is_offer = FALSE WHERE id = 'PRODUCT_ID';
