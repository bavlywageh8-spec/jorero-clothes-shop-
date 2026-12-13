-- ============================================================================
-- jorero 07 - WHATSAPP INSIDE THE SUPPORT CHAT
-- ----------------------------------------------------------------------------
-- What it does: stores your WhatsApp number so the support chat can show a WhatsApp button.
-- Run it after: 01-tables.sql
-- Safe to run more than once. Paste it in Supabase > SQL Editor and click Run.
-- ============================================================================

BEGIN;

ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS whatsapp_number TEXT;   -- digits with country code, e.g. 201001234567

COMMIT;

-- You can also set it from the admin page (Settings), or here:
--   UPDATE store_settings SET whatsapp_number = '201001234567' WHERE id = 1;
-- Hide the button:
--   UPDATE store_settings SET whatsapp_number = NULL WHERE id = 1;
