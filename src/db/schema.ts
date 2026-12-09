import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  name: text('name').notNull().default(''),
  phone: text('phone').notNull().default(''),
  address: text('address').notNull().default(''),
  role: text('role').notNull().default('customer'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const customers = pgTable('customers', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  phone: text('phone').notNull().default(''),
  address: text('address').notNull().default(''),
  passwordHash: text('password_hash').notNull(),
  createdAt: text('created_at').notNull(),
});

export const adminAccounts = pgTable('admin_accounts', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: text('role').notNull().default('admin'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const products = pgTable('products', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  category: text('category').notNull(),
  audience: text('audience').notNull().default('unisex'),
  nameEn: text('name_en').notNull(),
  nameAr: text('name_ar').notNull(),
  materialEn: text('material_en').notNull(),
  materialAr: text('material_ar').notNull(),
  descriptionEn: text('description_en').notNull(),
  descriptionAr: text('description_ar').notNull(),
  fitNoteEn: text('fit_note_en').notNull(),
  fitNoteAr: text('fit_note_ar').notNull(),
  priceEgp: integer('price_egp').notNull(),
  originalPriceEgp: integer('original_price_egp'),
  discountPercent: integer('discount_percent'),
  rating: real('rating').notNull().default(4.8),
  reviewsCount: integer('reviews_count').notNull().default(0),
  stock: integer('stock').notNull().default(25),
  isNewArrival: boolean('is_new_arrival').notNull().default(false),
  isOffer: boolean('is_offer').notNull().default(false),
  image: text('image').notNull(),
  // Added for the product page redesign (see database/jorero-all.sql)
  layout: text('layout').notNull().default('standard'),
  outfitRole: text('outfit_role'),
  isBestSeller: boolean('is_best_seller').notNull().default(false),
  sku: text('sku'),
  tagsJson: jsonb('tags_json').$type<string[]>(),
  galleryJson: jsonb('gallery_json').$type<string[]>(),
  sizeGuideJson: jsonb('size_guide_json').$type<Record<string, number[]>>(),
  sizesJson: jsonb('sizes_json').$type<string[]>().notNull(),
  colorNameEn: text('color_name_en').notNull(),
  colorNameAr: text('color_name_ar').notNull(),
  colorsJson: jsonb('colors_json')
    .$type<Array<{ name: { en: string; ar: string }; hex: string; image?: string }>>()
    .notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const orders = pgTable('orders', {
  id: text('id').primaryKey(),
  userUid: text('user_uid'),
  customerEmail: text('customer_email'),
  customerName: text('customer_name').notNull(),
  phone: text('phone').notNull(),
  address: text('address').notNull(),
  paymentMethod: text('payment_method').notNull().default('cod'),
  statusStep: integer('status_step').notNull().default(1),
  totalEgp: integer('total_egp').notNull(),
  createdAtLabel: text('created_at_label').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: text('order_id')
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' }),
  productId: text('product_id'),
  productName: text('product_name').notNull(),
  size: text('size').notNull(),
  quantity: integer('quantity').notNull(),
  priceEgp: integer('price_egp').notNull(),
  image: text('image'),
});

export const supportThreads = pgTable('support_threads', {
  id: text('id').primaryKey(),
  senderName: text('sender_name').notNull(),
  senderEmail: text('sender_email').notNull().default(''),
  subject: text('subject').notNull().default('Live Support Chat'),
  threadTokenHash: text('thread_token_hash').notNull().default(''),
  isRead: boolean('is_read').notNull().default(false),
  createdAtLabel: text('created_at_label').notNull(),
  updatedAtLabel: text('updated_at_label').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const supportMessages = pgTable('support_messages', {
  id: text('id').primaryKey(),
  threadId: text('thread_id')
    .notNull()
    .references(() => supportThreads.id, { onDelete: 'cascade' }),
  sender: text('sender').notNull(),
  senderName: text('sender_name').notNull(),
  body: text('body').notNull(),
  createdAtLabel: text('created_at_label').notNull(),
  clientMsgId: text('client_msg_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const orderReviews = pgTable('order_reviews', {
  id: serial('id').primaryKey(),
  orderId: text('order_id').notNull(),
  stars: integer('stars').notNull(),
  reviewerName: text('reviewer_name'),
  reviewText: text('review_text'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const storeSettingsTable = pgTable('store_settings', {
  id: integer('id').primaryKey(),
  storeName: text('store_name').notNull().default('jorero'),
  freeShippingThresholdEgp: integer('free_shipping_threshold_egp').notNull().default(1000),
  promoCode: text('promo_code').notNull().default('MOOD15'),
  promoDiscountPercent: integer('promo_discount_percent').notNull().default(15),
  promoEnabled: boolean('promo_enabled').notNull().default(true),
  supportEmail: text('support_email').notNull().default('studio@jorero.com'),
  whatsappNumber: text('whatsapp_number'),
  outfitBuilderEnabled: boolean('outfit_builder_enabled').notNull().default(true),
});

export const ordersRelations = relations(orders, ({ many }) => ({
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
}));

export const supportThreadsRelations = relations(supportThreads, ({ many }) => ({
  messages: many(supportMessages),
}));

export const supportMessagesRelations = relations(supportMessages, ({ one }) => ({
  thread: one(supportThreads, {
    fields: [supportMessages.threadId],
    references: [supportThreads.id],
  }),
}));
