-- ============================================================================
-- jorero 04 - BEST SELLING
-- ----------------------------------------------------------------------------
-- What it does: the Best Seller flag, a live sales view, and a function that marks your top sellers automatically.
-- Run it after: 01-tables.sql
-- Safe to run more than once. Paste it in Supabase > SQL Editor and click Run.
-- ============================================================================

BEGIN;

ALTER TABLE products ADD COLUMN IF NOT EXISTS is_best_seller BOOLEAN NOT NULL DEFAULT FALSE;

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
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON FUNCTION refresh_best_sellers(INT, INT) FROM anon;
    REVOKE ALL ON best_selling_products FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON FUNCTION refresh_best_sellers(INT, INT) FROM authenticated;
    REVOKE ALL ON best_selling_products FROM authenticated;
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS idx_products_best_seller ON products (is_best_seller) WHERE is_best_seller;
CREATE INDEX IF NOT EXISTS idx_order_items_product ON order_items (product_id);

COMMIT;

-- Handy queries:
--   See what sells best:                      SELECT * FROM best_selling_products LIMIT 20;
--   Mark the top 8 of the last 90 days:       SELECT refresh_best_sellers(8, 90);
--   Mark one product / remove it:
--     UPDATE products SET is_best_seller = TRUE  WHERE id = 'PRODUCT_ID';
--     UPDATE products SET is_best_seller = FALSE WHERE id = 'PRODUCT_ID';
--   Refresh every night (Supabase pg_cron):
--     SELECT cron.schedule('refresh-best-sellers', '0 3 * * *', $$SELECT refresh_best_sellers(8, 90)$$);
