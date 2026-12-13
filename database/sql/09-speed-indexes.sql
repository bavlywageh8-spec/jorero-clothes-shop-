-- ============================================================================
-- jorero 09 - SPEED (indexes)
-- ----------------------------------------------------------------------------
-- What it does: makes orders, chat and reviews load fast as your shop grows.
-- Run it after: 01-tables.sql
-- Safe to run more than once. Paste it in Supabase > SQL Editor and click Run.
-- ============================================================================

BEGIN;

CREATE INDEX IF NOT EXISTS idx_orders_customer         ON orders (customer_email);
CREATE INDEX IF NOT EXISTS idx_order_items_order       ON order_items (order_id);
CREATE INDEX IF NOT EXISTS idx_support_messages_thread ON support_messages (thread_id);
CREATE INDEX IF NOT EXISTS idx_order_reviews_order     ON order_reviews (order_id);

COMMIT;
