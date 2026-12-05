-- ============================================================================
-- jorero migration: admin product editing, discounts and New Arrivals
-- Safe to run more than once (every statement is idempotent).
-- Run it in your PostgreSQL SQL editor (Cloud SQL, Supabase, Neon, ...).
-- ============================================================================

BEGIN;

-- 1. Columns the admin products table needs --------------------------------
ALTER TABLE products ADD COLUMN IF NOT EXISTS original_price_egp INTEGER;      -- normal price before a discount
ALTER TABLE products ADD COLUMN IF NOT EXISTS discount_percent   INTEGER;      -- 1-90, NULL = no discount
ALTER TABLE products ADD COLUMN IF NOT EXISTS stock              INTEGER NOT NULL DEFAULT 25;
ALTER TABLE products ADD COLUMN IF NOT EXISTS is_offer           BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE products ADD COLUMN IF NOT EXISTS is_new_arrival     BOOLEAN NOT NULL DEFAULT FALSE;

-- 2. New Arrivals: a product is "new" only when the admin marks it (New ✓) ---
--    New products default to NOT new in the database. The admin page marks a
--    product you add as New automatically.
ALTER TABLE products ALTER COLUMN is_new_arrival SET DEFAULT FALSE;

--    One time reset: clear the flag on products that were seeded as samples.
--    Remove the next line if you already flagged real new items you want to keep.
UPDATE products SET is_new_arrival = FALSE
WHERE id IN ('jrr-hoodie-obsidian', 'jrr-tee-sand', 'jrr-jacket-utility', 'jrr-hoodie-oatmeal');

-- 3. Data safety: keep prices, discounts and stock sensible --------------------
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_price_positive;
ALTER TABLE products ADD  CONSTRAINT products_price_positive CHECK (price_egp > 0);

ALTER TABLE products DROP CONSTRAINT IF EXISTS products_discount_range;
ALTER TABLE products ADD  CONSTRAINT products_discount_range
  CHECK (discount_percent IS NULL OR (discount_percent BETWEEN 1 AND 90));

ALTER TABLE products DROP CONSTRAINT IF EXISTS products_stock_not_negative;
ALTER TABLE products ADD  CONSTRAINT products_stock_not_negative CHECK (stock >= 0);

-- 4. Repair old rows: a discount must have a normal price above the selling price
UPDATE products
SET original_price_egp = NULL, discount_percent = NULL
WHERE (original_price_egp IS NOT NULL AND original_price_egp <= price_egp)
   OR (discount_percent IS NOT NULL AND original_price_egp IS NULL);

-- 5. Product photos: images uploaded from the admin page are stored as small
--    data URLs in products.image (TEXT, no size limit). Fix old absolute paths
--    so they also work when the site is served from a sub-folder.
UPDATE products SET image = '.' || image WHERE image LIKE '/src/%';

-- 6. Speed: the storefront filters by these columns ------------------------------
CREATE INDEX IF NOT EXISTS idx_products_new_arrival ON products (is_new_arrival) WHERE is_new_arrival;
CREATE INDEX IF NOT EXISTS idx_products_offer       ON products (is_offer)       WHERE is_offer;
CREATE INDEX IF NOT EXISTS idx_products_category    ON products (category);
CREATE INDEX IF NOT EXISTS idx_orders_customer      ON orders (customer_email);

-- 7. Make sure the store settings row exists (promo code + free shipping)
INSERT INTO store_settings (id, store_name, free_shipping_threshold_egp, promo_code, promo_discount_percent, promo_enabled, support_email)
VALUES (1, 'jorero', 1000, 'MOOD15', 15, TRUE, 'studio@jorero.com')
ON CONFLICT (id) DO NOTHING;

COMMIT;

-- ----------------------------------------------------------------------------
-- Handy queries (run when you need them)
-- ----------------------------------------------------------------------------
-- Show the New Arrivals currently on the storefront:
--   SELECT id, name_en FROM products WHERE is_new_arrival ORDER BY created_at DESC;
-- Mark one product as a New Arrival / remove it:
--   UPDATE products SET is_new_arrival = TRUE  WHERE id = 'PRODUCT_ID';
--   UPDATE products SET is_new_arrival = FALSE WHERE id = 'PRODUCT_ID';
-- Put a 20% discount on a product that sells for 1000 (normal price 1000):
--   UPDATE products SET original_price_egp = 1000, discount_percent = 20,
--          price_egp = ROUND(1000 * 0.80), is_offer = TRUE WHERE id = 'PRODUCT_ID';
-- Remove a discount:
--   UPDATE products SET price_egp = COALESCE(original_price_egp, price_egp),
--          original_price_egp = NULL, discount_percent = NULL, is_offer = FALSE WHERE id = 'PRODUCT_ID';
