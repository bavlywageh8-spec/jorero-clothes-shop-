-- ============================================================================
-- jorero  -  ONE FILE WITH ALL THE SQL  (PostgreSQL)
-- ----------------------------------------------------------------------------
-- How to use: open the SQL editor of your database (Supabase, Neon, Cloud SQL...),
-- paste this whole file and click Run.
--   * New, empty database  -> creates every table.
--   * Existing database    -> adds only what is missing. Nothing is deleted.
-- It is safe to run more than once.
--
-- What is inside
--   1. All tables                (users, customers, admins, products, orders, chat, reviews, settings)
--   2. Upgrades for old databases (new product + settings columns)
--   3. New Arrivals rule          (a product is "new" only when you mark it New in the admin)
--   4. Best selling               (flag + sales view + auto-refresh function)
--   5. Product page / Outfit builder / Discounts (layout, size guide, photos, roles)
--   6. Safety checks and speed indexes
--   7. Default store settings
--   8. Supabase security          (Row Level Security ON, no public access to your tables)
--   9. Handy queries
-- ============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- 1. TABLES
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  uid TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'customer',
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_accounts (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,                      -- hoodies | tees | outerwear | pants
  audience TEXT NOT NULL DEFAULT 'unisex',
  name_en TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  material_en TEXT NOT NULL,
  material_ar TEXT NOT NULL,
  description_en TEXT NOT NULL,
  description_ar TEXT NOT NULL,
  fit_note_en TEXT NOT NULL,
  fit_note_ar TEXT NOT NULL,
  price_egp INTEGER NOT NULL,                  -- the price customers pay
  original_price_egp INTEGER,                  -- normal price before a discount
  discount_percent INTEGER,                    -- 1-90, NULL = no discount
  rating REAL NOT NULL DEFAULT 4.8,
  reviews_count INTEGER NOT NULL DEFAULT 0,
  stock INTEGER NOT NULL DEFAULT 25,
  is_new_arrival BOOLEAN NOT NULL DEFAULT FALSE,
  is_offer BOOLEAN NOT NULL DEFAULT FALSE,
  is_best_seller BOOLEAN NOT NULL DEFAULT FALSE,
  layout TEXT NOT NULL DEFAULT 'standard',     -- 'suit' or 'standard' product page
  outfit_role TEXT,                            -- 'top' | 'bottom' | NULL (Build your fit)
  sku TEXT,
  tags_json JSONB,                             -- ["Matching Set","Outfit Set"]
  gallery_json JSONB,                          -- extra photos
  size_guide_json JSONB,                       -- {"M":[64,57,100,30], "L":[...]}
  image TEXT NOT NULL,
  sizes_json JSONB NOT NULL,
  color_name_en TEXT NOT NULL,
  color_name_ar TEXT NOT NULL,
  colors_json JSONB NOT NULL,                  -- [{"name":{"en":"Black","ar":"أسود"},"hex":"#111111","image":"..."}]
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  user_uid TEXT,
  customer_email TEXT,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  payment_method TEXT NOT NULL DEFAULT 'cod',
  status_step INTEGER NOT NULL DEFAULT 1,
  total_egp INTEGER NOT NULL,
  created_at_label TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id TEXT,
  product_name TEXT NOT NULL,
  size TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  price_egp INTEGER NOT NULL,
  image TEXT
);

CREATE TABLE IF NOT EXISTS support_threads (
  id TEXT PRIMARY KEY,
  sender_name TEXT NOT NULL,
  sender_email TEXT NOT NULL DEFAULT '',
  subject TEXT NOT NULL DEFAULT 'Live Support Chat',
  thread_token_hash TEXT NOT NULL DEFAULT '',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at_label TEXT NOT NULL,
  updated_at_label TEXT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS support_messages (
  id TEXT PRIMARY KEY,
  thread_id TEXT NOT NULL REFERENCES support_threads(id) ON DELETE CASCADE,
  sender TEXT NOT NULL,
  sender_name TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at_label TEXT NOT NULL,
  client_msg_id TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_reviews (
  id SERIAL PRIMARY KEY,
  order_id TEXT NOT NULL,
  stars INTEGER NOT NULL CHECK (stars >= 1 AND stars <= 5),
  reviewer_name TEXT,
  review_text TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS store_settings (
  id INTEGER PRIMARY KEY,
  store_name TEXT NOT NULL DEFAULT 'jorero',
  free_shipping_threshold_egp INTEGER NOT NULL DEFAULT 1000,
  promo_code TEXT NOT NULL DEFAULT 'MOOD15',
  promo_discount_percent INTEGER NOT NULL DEFAULT 15,
  promo_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  support_email TEXT NOT NULL DEFAULT 'studio@jorero.com',
  whatsapp_number TEXT,                                  -- digits with country code, e.g. 201001234567
  outfit_builder_enabled BOOLEAN NOT NULL DEFAULT TRUE   -- "Build your fit" on the home page
);

-- ---------------------------------------------------------------------------
-- 2. UPGRADES FOR DATABASES CREATED BEFORE THESE FEATURES (no effect on new ones)
-- ---------------------------------------------------------------------------
ALTER TABLE products ADD COLUMN IF NOT EXISTS original_price_egp INTEGER;
ALTER TABLE products ADD COLUMN IF NOT EXISTS discount_percent   INTEGER;
ALTER TABLE products ADD COLUMN IF NOT EXISTS stock              INTEGER NOT NULL DEFAULT 25;
ALTER TABLE products ADD COLUMN IF NOT EXISTS is_offer           BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE products ADD COLUMN IF NOT EXISTS is_new_arrival     BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE products ADD COLUMN IF NOT EXISTS is_best_seller     BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE products ADD COLUMN IF NOT EXISTS layout             TEXT    NOT NULL DEFAULT 'standard';
ALTER TABLE products ADD COLUMN IF NOT EXISTS outfit_role        TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS sku                TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS tags_json          JSONB;
ALTER TABLE products ADD COLUMN IF NOT EXISTS gallery_json       JSONB;
ALTER TABLE products ADD COLUMN IF NOT EXISTS size_guide_json    JSONB;

ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS whatsapp_number        TEXT;
ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS outfit_builder_enabled BOOLEAN NOT NULL DEFAULT TRUE;

-- ---------------------------------------------------------------------------
-- 3. NEW ARRIVALS: a product is "new" only when you mark it New in the admin page.
--    (Products you add from the admin page are marked New automatically.)
-- ---------------------------------------------------------------------------
ALTER TABLE products ALTER COLUMN is_new_arrival SET DEFAULT FALSE;

-- One time: clear the New flag on the sample products that shipped with the site.
-- Delete this statement if you already marked real products as New.
UPDATE products SET is_new_arrival = FALSE
WHERE id IN ('jrr-hoodie-obsidian', 'jrr-tee-sand', 'jrr-jacket-utility', 'jrr-hoodie-oatmeal');

-- ---------------------------------------------------------------------------
-- 4. BEST SELLING
-- ---------------------------------------------------------------------------
-- 4a. Live sales numbers per product (nothing is stored, it is always up to date)
--     security_invoker = the view follows the table security rules (Supabase advice)
CREATE OR REPLACE VIEW best_selling_products WITH (security_invoker = true) AS
SELECT
  p.id                                   AS product_id,
  p.name_en                              AS name,
  p.category,
  COALESCE(SUM(oi.quantity), 0)::INT     AS units_sold,
  COALESCE(SUM(oi.quantity * oi.price_egp), 0)::BIGINT AS revenue_egp,
  MAX(o.created_at)                      AS last_sold_at,
  p.is_best_seller
FROM public.products p
LEFT JOIN public.order_items oi ON oi.product_id = p.id
LEFT JOIN public.orders      o  ON o.id = oi.order_id
GROUP BY p.id, p.name_en, p.category, p.is_best_seller
ORDER BY units_sold DESC, revenue_egp DESC;

-- 4b. Turns the Best Seller flag on for the top sellers and off for the rest.
--     top_n      = how many products to mark (default 8)
--     since_days = only count orders from the last N days (default 90)
CREATE OR REPLACE FUNCTION refresh_best_sellers(top_n INT DEFAULT 8, since_days INT DEFAULT 90)
RETURNS INT
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  marked INT;
BEGIN
  UPDATE public.products SET is_best_seller = FALSE WHERE is_best_seller;

  WITH ranked AS (
    SELECT oi.product_id, SUM(oi.quantity) AS units
    FROM public.order_items oi
    JOIN public.orders o ON o.id = oi.order_id
    WHERE oi.product_id IS NOT NULL
      AND o.created_at >= NOW() - make_interval(days => since_days)
    GROUP BY oi.product_id
    HAVING SUM(oi.quantity) > 0
    ORDER BY units DESC
    LIMIT top_n
  )
  UPDATE public.products p SET is_best_seller = TRUE
  FROM ranked r WHERE r.product_id = p.id;

  GET DIAGNOSTICS marked = ROW_COUNT;
  RETURN marked;
END;
$$;

-- Only you (in the SQL editor) and the jorero server may run it. Nobody on the internet.
REVOKE ALL ON FUNCTION refresh_best_sellers(INT, INT) FROM PUBLIC;

CREATE INDEX IF NOT EXISTS idx_products_best_seller ON products (is_best_seller) WHERE is_best_seller;

-- ---------------------------------------------------------------------------
-- 5. PRODUCT PAGE, OUTFIT BUILDER, DISCOUNTS
-- ---------------------------------------------------------------------------
-- Repair old rows first, so the safety checks below can never fail:
-- a discount needs a normal price that is higher than the selling price
UPDATE products
SET original_price_egp = NULL, discount_percent = NULL
WHERE (original_price_egp IS NOT NULL AND original_price_egp <= price_egp)
   OR (discount_percent IS NOT NULL AND original_price_egp IS NULL)
   OR (discount_percent IS NOT NULL AND discount_percent NOT BETWEEN 1 AND 90);
UPDATE products SET stock = 0 WHERE stock < 0;
UPDATE products SET layout = 'standard' WHERE layout NOT IN ('suit', 'standard');
UPDATE products SET outfit_role = NULL WHERE outfit_role IS NOT NULL AND outfit_role NOT IN ('top', 'bottom');

-- Allowed values
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_layout_valid;
ALTER TABLE products ADD  CONSTRAINT products_layout_valid CHECK (layout IN ('suit', 'standard'));

ALTER TABLE products DROP CONSTRAINT IF EXISTS products_outfit_role_valid;
ALTER TABLE products ADD  CONSTRAINT products_outfit_role_valid CHECK (outfit_role IS NULL OR outfit_role IN ('top', 'bottom'));

-- Prices, discounts and stock must make sense
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_price_positive;
ALTER TABLE products ADD  CONSTRAINT products_price_positive CHECK (price_egp > 0);

ALTER TABLE products DROP CONSTRAINT IF EXISTS products_discount_range;
ALTER TABLE products ADD  CONSTRAINT products_discount_range
  CHECK (discount_percent IS NULL OR (discount_percent BETWEEN 1 AND 90));

ALTER TABLE products DROP CONSTRAINT IF EXISTS products_stock_not_negative;
ALTER TABLE products ADD  CONSTRAINT products_stock_not_negative CHECK (stock >= 0);

-- Photo paths: make old absolute paths work when the site is in a sub-folder (GitHub Pages)
UPDATE products SET image = '.' || image WHERE image LIKE '/src/%';

-- ---------------------------------------------------------------------------
-- 6. SPEED
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_products_new_arrival ON products (is_new_arrival) WHERE is_new_arrival;
CREATE INDEX IF NOT EXISTS idx_products_offer       ON products (is_offer)       WHERE is_offer;
CREATE INDEX IF NOT EXISTS idx_products_category    ON products (category);
CREATE INDEX IF NOT EXISTS idx_products_outfit_role ON products (outfit_role)    WHERE outfit_role IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_orders_customer      ON orders (customer_email);
CREATE INDEX IF NOT EXISTS idx_order_items_product  ON order_items (product_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order    ON order_items (order_id);
CREATE INDEX IF NOT EXISTS idx_support_messages_thread ON support_messages (thread_id);
CREATE INDEX IF NOT EXISTS idx_order_reviews_order  ON order_reviews (order_id);

-- ---------------------------------------------------------------------------
-- 7. DEFAULT STORE SETTINGS (only added if missing)
-- ---------------------------------------------------------------------------
INSERT INTO store_settings (id, store_name, free_shipping_threshold_egp, promo_code,
                            promo_discount_percent, promo_enabled, support_email, outfit_builder_enabled)
VALUES (1, 'jorero', 1000, 'MOOD15', 15, TRUE, 'studio@jorero.com', TRUE)
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 8. SUPABASE SECURITY  (important: your tables contain customers and password hashes)
-- ---------------------------------------------------------------------------
-- Row Level Security ON and NO policies = nobody can read or change these tables through
-- Supabase's public Data API. Only the jorero server (the Edge Function "api"), which
-- connects with the database owner login, can use them.
ALTER TABLE users            ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers        ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_accounts   ENABLE ROW LEVEL SECURITY;
ALTER TABLE products         ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders           ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items      ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_threads  ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_reviews    ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_settings   ENABLE ROW LEVEL SECURITY;

-- Belt and braces: the public Supabase roles get no access at all.
-- (The block does nothing on databases that are not Supabase.)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON ALL TABLES    IN SCHEMA public FROM anon;
    REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;
    REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON ALL TABLES    IN SCHEMA public FROM authenticated;
    REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM authenticated;
    REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM authenticated;
  END IF;
END
$$;

COMMIT;

-- ============================================================================
-- 9. HANDY QUERIES  (not run automatically, copy the one you need)
-- ============================================================================
-- See what sells best:
--   SELECT * FROM best_selling_products LIMIT 20;
-- Mark the top 8 sellers of the last 90 days as Best Sellers (returns how many were marked):
--   SELECT refresh_best_sellers(8, 90);
-- Mark one product as Best Seller / remove it:
--   UPDATE products SET is_best_seller = TRUE  WHERE id = 'PRODUCT_ID';
--   UPDATE products SET is_best_seller = FALSE WHERE id = 'PRODUCT_ID';
--
-- New Arrivals on the storefront right now:
--   SELECT id, name_en FROM products WHERE is_new_arrival ORDER BY created_at DESC;
--   UPDATE products SET is_new_arrival = TRUE  WHERE id = 'PRODUCT_ID';
--   UPDATE products SET is_new_arrival = FALSE WHERE id = 'PRODUCT_ID';
--
-- Use the "Suit" product page for a product (colour first, 4 measurements):
--   UPDATE products SET layout = 'suit' WHERE id = 'PRODUCT_ID';
--
-- Build your fit: all pants are bottoms, all other items are tops:
--   UPDATE products SET outfit_role = 'bottom' WHERE category = 'pants';
--   UPDATE products SET outfit_role = 'top'    WHERE category IN ('tees', 'hoodies', 'outerwear');
--
-- 20% discount on a product whose normal price is 1000:
--   UPDATE products SET original_price_egp = 1000, discount_percent = 20,
--          price_egp = ROUND(1000 * 0.80), is_offer = TRUE WHERE id = 'PRODUCT_ID';
-- Remove a discount:
--   UPDATE products SET price_egp = COALESCE(original_price_egp, price_egp),
--          original_price_egp = NULL, discount_percent = NULL, is_offer = FALSE WHERE id = 'PRODUCT_ID';
--
-- Show the WhatsApp button in the support chat (digits only, country code first):
--   UPDATE store_settings SET whatsapp_number = '201001234567' WHERE id = 1;
-- Hide it:
--   UPDATE store_settings SET whatsapp_number = NULL WHERE id = 1;
--
-- Optional: refresh best sellers automatically every night (Supabase / pg_cron):
--   SELECT cron.schedule('refresh-best-sellers', '0 3 * * *', $$SELECT refresh_best_sellers(8, 90)$$);
