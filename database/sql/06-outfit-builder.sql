-- ============================================================================
-- jorero 06 - BUILD YOUR FIT (outfit builder)
-- ----------------------------------------------------------------------------
-- What it does: lets you choose which products are Tops and which are Bottoms, and turn the section on or off.
-- Run it after: 01-tables.sql
-- Safe to run more than once. Paste it in Supabase > SQL Editor and click Run.
-- ============================================================================

BEGIN;

ALTER TABLE products       ADD COLUMN IF NOT EXISTS outfit_role TEXT;                         -- 'top' | 'bottom' | NULL
ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS outfit_builder_enabled BOOLEAN NOT NULL DEFAULT TRUE;

UPDATE products SET outfit_role = NULL WHERE outfit_role IS NOT NULL AND outfit_role NOT IN ('top', 'bottom');
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_outfit_role_valid;
ALTER TABLE products ADD  CONSTRAINT products_outfit_role_valid CHECK (outfit_role IS NULL OR outfit_role IN ('top', 'bottom'));

CREATE INDEX IF NOT EXISTS idx_products_outfit_role ON products (outfit_role) WHERE outfit_role IS NOT NULL;

COMMIT;

-- Handy queries:
--   All pants are bottoms, everything else is a top:
--   UPDATE products SET outfit_role = 'bottom' WHERE category = 'pants';
--   UPDATE products SET outfit_role = 'top'    WHERE category IN ('tees', 'hoodies', 'outerwear');
--   Hide the section:  UPDATE store_settings SET outfit_builder_enabled = FALSE WHERE id = 1;
