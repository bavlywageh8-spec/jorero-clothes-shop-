-- ============================================================================
-- jorero E-Commerce Database Schema (PostgreSQL)
-- Tables: New Arrivals / Products, Users, Customers, Admin Accounts,
--         Orders, Order Items, Support Chat Threads & Messages,
--         Order Reviews, and Store Settings.
-- ============================================================================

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

-- New Arrivals & Store Catalog
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  audience TEXT NOT NULL DEFAULT 'unisex',
  name_en TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  material_en TEXT NOT NULL,
  material_ar TEXT NOT NULL,
  description_en TEXT NOT NULL,
  description_ar TEXT NOT NULL,
  fit_note_en TEXT NOT NULL,
  fit_note_ar TEXT NOT NULL,
  price_egp INTEGER NOT NULL,
  original_price_egp INTEGER,
  discount_percent INTEGER,
  rating REAL NOT NULL DEFAULT 4.8,
  reviews_count INTEGER NOT NULL DEFAULT 0,
  stock INTEGER NOT NULL DEFAULT 25,
  is_new_arrival BOOLEAN NOT NULL DEFAULT FALSE,
  is_offer BOOLEAN NOT NULL DEFAULT FALSE,
  image TEXT NOT NULL,
  sizes_json JSONB NOT NULL,
  color_name_en TEXT NOT NULL,
  color_name_ar TEXT NOT NULL,
  colors_json JSONB NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Customer Orders & Line Items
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

-- Live Support Chat & Admin Messages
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

-- Order Reviews (Stars required, Name & Review text optional)
CREATE TABLE IF NOT EXISTS order_reviews (
  id SERIAL PRIMARY KEY,
  order_id TEXT NOT NULL,
  stars INTEGER NOT NULL CHECK (stars >= 1 AND stars <= 5),
  reviewer_name TEXT,
  review_text TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Store Promo & Shipping Configuration
CREATE TABLE IF NOT EXISTS store_settings (
  id INTEGER PRIMARY KEY,
  store_name TEXT NOT NULL DEFAULT 'jorero',
  free_shipping_threshold_egp INTEGER NOT NULL DEFAULT 1000,
  promo_code TEXT NOT NULL DEFAULT 'MOOD15',
  promo_discount_percent INTEGER NOT NULL DEFAULT 15,
  promo_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  support_email TEXT NOT NULL DEFAULT 'studio@jorero.com'
);
