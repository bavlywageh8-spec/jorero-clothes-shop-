-- ============================================================================
-- jorero 05 - PRODUCT PAGE (layout, size guide, photos, SKU, tags)
-- ----------------------------------------------------------------------------
-- What it does: adds what the new product page needs: Suit/Standard layout, size measurements, extra photos, SKU and tags.
-- Run it after: 01-tables.sql
-- Safe to run more than once. Paste it in Supabase > SQL Editor and click Run.
-- ============================================================================

BEGIN;

ALTER TABLE products ADD COLUMN IF NOT EXISTS layout          TEXT NOT NULL DEFAULT 'standard';  -- 'suit' or 'standard'
ALTER TABLE products ADD COLUMN IF NOT EXISTS sku             TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS tags_json       JSONB;   -- ["Matching Set","Outfit Set"]
ALTER TABLE products ADD COLUMN IF NOT EXISTS gallery_json    JSONB;   -- extra photos
ALTER TABLE products ADD COLUMN IF NOT EXISTS size_guide_json JSONB;   -- {"M":[64,57,100,30],"L":[...]}

UPDATE products SET layout = 'standard' WHERE layout NOT IN ('suit', 'standard');
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_layout_valid;
ALTER TABLE products ADD  CONSTRAINT products_layout_valid CHECK (layout IN ('suit', 'standard'));

-- Photo paths: make old absolute paths work when the site is in a sub-folder (GitHub Pages)
UPDATE products SET image = '.' || image WHERE image LIKE '/src/%';

CREATE INDEX IF NOT EXISTS idx_products_category ON products (category);

COMMIT;

-- Handy queries:
--   Use the Suit page for a product:  UPDATE products SET layout = 'suit' WHERE id = 'PRODUCT_ID';
--   Back to the normal page:          UPDATE products SET layout = 'standard' WHERE id = 'PRODUCT_ID';
