import crypto from 'crypto';
import { asc, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  adminAccounts,
  customers,
  orderItems,
  orderReviews,
  orders,
  products,
  storeSettingsTable,
  supportMessages,
  supportThreads,
} from './schema.ts';

export type GarmentSize = 'S' | 'M' | 'L' | 'XL' | 'XXL';

export interface ProductDto {
  id: string;
  slug: string;
  category: 'hoodies' | 'tees' | 'outerwear' | 'pants';
  audience: 'men' | 'women' | 'unisex';
  name: { en: string; ar: string };
  material: { en: string; ar: string };
  description: { en: string; ar: string };
  fitNote: { en: string; ar: string };
  priceEgp: number;
  originalPriceEgp?: number;
  discountPercent?: number;
  rating: number;
  reviewsCount: number;
  stock: number;
  isNewArrival: boolean;
  isOffer: boolean;
  isBestSeller?: boolean;
  layout?: 'suit' | 'standard';
  outfitRole?: 'top' | 'bottom' | null;
  sku?: string;
  tags?: string[];
  gallery?: string[];
  sizeGuide?: Record<string, number[]>;
  image: string;
  sizes: GarmentSize[];
  colorName: { en: string; ar: string };
  colors: Array<{ name: { en: string; ar: string }; hex: string; image?: string }>;
}

export interface OrderDto {
  id: string;
  customerEmail?: string;
  customerName: string;
  phone: string;
  address: string;
  paymentMethod: 'cod' | 'card';
  createdAt: string;
  statusStep: 1 | 2 | 3 | 4;
  totalEgp: number;
  items: Array<{
    name: string;
    size: GarmentSize;
    quantity: number;
    priceEgp: number;
    image?: string;
  }>;
}

export interface SupportChatMessageDto {
  id: string;
  sender: 'customer' | 'admin';
  senderName: string;
  body: string;
  createdAt: string;
  clientMsgId?: string;
}

export interface SupportThreadDto {
  id: string;
  senderName: string;
  senderEmail: string;
  subject: string;
  createdAt: string;
  updatedAt: string;
  read: boolean;
  messages: SupportChatMessageDto[];
}

export interface OrderReviewDto {
  id: number;
  orderId: string;
  stars: number;
  reviewerName: string | null;
  reviewText: string | null;
  createdAt: string;
}

export interface StoreSettingsDto {
  storeName: string;
  freeShippingThresholdEgp: number;
  promoCode: string;
  promoDiscountPercent: number;
  promoEnabled: boolean;
  supportEmail: string;
  whatsappNumber?: string;
  outfitBuilderEnabled?: boolean;
}

const INITIAL_PRODUCTS: ProductDto[] = [
  {
    id: 'jrr-hoodie-obsidian',
    slug: 'obsidian-heavyweight-hoodie',
    category: 'hoodies',
    audience: 'unisex',
    name: { en: 'Oversize Hoodie', ar: 'هودي أوبسيديان واسع' },
    material: { en: '480 GSM Organic Cotton', ar: 'قطن عضوي ٤٨٠ جرام' },
    description: {
      en: 'Cut in a relaxed boxy silhouette from dense double-brushed fleece with reinforced ribbing and tonal metal aglets.',
      ar: 'قصة مريحة وعصرية من القطن الثقيل الممشط مع أطراف محبوكة متينة وتفاصيل معدنية داكنة.',
    },
    fitNote: {
      en: 'Relaxed dropped shoulder fit. Take your true size.',
      ar: 'قصة واسعة قليلاً عند الكتف. اختر مقاسك المعتاد.',
    },
    priceEgp: 749,
    originalPriceEgp: 1099,
    discountPercent: 30,
    rating: 4.7,
    reviewsCount: 76,
    stock: 64,
    isNewArrival: false,
    isOffer: true,
    image: '/src/assets/images/product_obsidian_hoodie_1796321206646.jpg',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colorName: { en: 'Obsidian Black', ar: 'أسود أوبسيديان' },
    colors: [
      { name: { en: 'Obsidian Black', ar: 'أسود' }, hex: '#141416' },
      { name: { en: 'Charcoal', ar: 'رمادي داكن' }, hex: '#4B4E54' },
      { name: { en: 'Warm Sand', ar: 'رملي' }, hex: '#C8A887' },
    ],
  },
  {
    id: 'jrr-tee-sand',
    slug: 'sand-boxy-essential-tee',
    category: 'tees',
    audience: 'men',
    name: { en: 'Classic Tee', ar: 'تيشيرت كلاسيكي رملي' },
    material: { en: '280 GSM Combed Jersey', ar: 'قطن جيرسيه ٢٨٠ جرام' },
    description: {
      en: 'Structured heavyweight jersey with a high-set ribbed collar and clean drape designed for standalone or layered wear.',
      ar: 'نسيج قطني متماسك بياقة عالية مريحة وانسيابية نظيفة مثالية للارتداء المنفرد أو تحت الجاكيت.',
    },
    fitNote: {
      en: 'Boxy tailored drape. True to size.',
      ar: 'قصة مستقيمة مريحة. مناسب للمقاس المعتاد.',
    },
    priceEgp: 299,
    originalPriceEgp: 599,
    discountPercent: 50,
    rating: 4.8,
    reviewsCount: 124,
    stock: 92,
    isNewArrival: false,
    isOffer: true,
    image: '/src/assets/images/product_sand_tee_1796321206518.jpg',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colorName: { en: 'Beige', ar: 'بيج رملي' },
    colors: [
      { name: { en: 'Beige', ar: 'بيج' }, hex: '#C8A887' },
      { name: { en: 'Obsidian Black', ar: 'أسود' }, hex: '#141416' },
      { name: { en: 'Sage Olive', ar: 'زيتوني' }, hex: '#5D7052' },
    ],
  },
  {
    id: 'jrr-jacket-utility',
    slug: 'atelier-technical-jacket',
    category: 'outerwear',
    audience: 'men',
    name: { en: 'Premium Jacket', ar: 'جاكيت بريميوم' },
    material: { en: 'Water-Repellent Twill', ar: 'نسيج تويل مقاوم للماء' },
    description: {
      en: 'A premium jacket with modern design, structured tailoring, concealed chest pocket, and articulated cuffs, perfect for any occasion.',
      ar: 'جاكيت عصري بتصميم متقن وجيب صدري مخفي وأكمام مفصلة للحماية والأناقة في كل مناسبة.',
    },
    fitNote: {
      en: 'Tailored layering cut. Fits smoothly over hoodies.',
      ar: 'مصمم للارتداء فوق الهودي أو التيشيرت بسلاسة.',
    },
    priceEgp: 899,
    originalPriceEgp: 1200,
    discountPercent: 25,
    rating: 4.9,
    reviewsCount: 98,
    stock: 38,
    isNewArrival: false,
    isOffer: true,
    image: '/src/assets/images/product_utility_jacket_1796321205983.jpg',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colorName: { en: 'Black', ar: 'أسود' },
    colors: [
      { name: { en: 'Black', ar: 'أسود' }, hex: '#141416' },
      { name: { en: 'Slate Gray', ar: 'رمادي' }, hex: '#52525B' },
      { name: { en: 'Sandstone', ar: 'رملي' }, hex: '#A8947C' },
    ],
  },
  {
    id: 'jrr-hoodie-oatmeal',
    slug: 'oatmeal-fleece-hoodie',
    category: 'hoodies',
    audience: 'women',
    name: { en: 'Oatmeal Fleece Hoodie', ar: 'هودي صوف شوفاني' },
    material: { en: 'Brushed Heavy Fleece', ar: 'فليس ثقيل ناعم' },
    description: {
      en: 'Plush micro-sheared fleece in a warm oatmeal tone with double-lined structured hood and clean kangaroo pocket.',
      ar: 'صوف قطني فائق النعومة بلون الشوفان الدافئ مع غطاء رأس مبطن وجيب أمامي أنيق.',
    },
    fitNote: {
      en: 'Relaxed studio fit. Pre-shrunk finish.',
      ar: 'قصة مريحة مع معالجة ضد الانكماش.',
    },
    priceEgp: 1120,
    originalPriceEgp: 1599,
    discountPercent: 30,
    rating: 4.8,
    reviewsCount: 64,
    stock: 54,
    isNewArrival: false,
    isOffer: true,
    image: '/src/assets/images/product_oatmeal_hoodie_1796321207617.jpg',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colorName: { en: 'Oatmeal Cream', ar: 'كريمي شوفاني' },
    colors: [
      { name: { en: 'Oatmeal Cream', ar: 'كريمي' }, hex: '#E6DEC8' },
      { name: { en: 'Obsidian Black', ar: 'أسود' }, hex: '#141416' },
      { name: { en: 'Olive Moss', ar: 'زيتوني' }, hex: '#637357' },
    ],
  },
];

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = (async () => {
      try {
        const existingSettings = await db.select().from(storeSettingsTable).limit(1);
        if (existingSettings.length === 0) {
          await db
            .insert(storeSettingsTable)
            .values({
              id: 1,
              storeName: 'jorero',
              freeShippingThresholdEgp: 1000,
              promoCode: 'MOOD15',
              promoDiscountPercent: 15,
              promoEnabled: true,
              supportEmail: 'studio@jorero.com',
            })
            .onConflictDoNothing();
        }

        const existingProducts = await db.select({ id: products.id }).from(products).limit(1);
        if (existingProducts.length === 0) {
          for (const p of INITIAL_PRODUCTS) {
            await db
              .insert(products)
              .values({
                id: p.id,
                slug: p.slug,
                category: p.category,
                audience: p.audience,
                nameEn: p.name.en,
                nameAr: p.name.ar,
                materialEn: p.material.en,
                materialAr: p.material.ar,
                descriptionEn: p.description.en,
                descriptionAr: p.description.ar,
                fitNoteEn: p.fitNote.en,
                fitNoteAr: p.fitNote.ar,
                priceEgp: p.priceEgp,
                originalPriceEgp: p.originalPriceEgp ?? null,
                discountPercent: p.discountPercent ?? null,
                rating: p.rating,
                reviewsCount: p.reviewsCount,
                stock: p.stock,
                isNewArrival: p.isNewArrival,
                isOffer: p.isOffer,
                image: p.image,
                sizesJson: p.sizes,
                colorNameEn: p.colorName.en,
                colorNameAr: p.colorName.ar,
                colorsJson: p.colors,
              })
              .onConflictDoNothing();
          }
        }

        const existingOrders = await db.select({ id: orders.id }).from(orders).limit(1);
        if (existingOrders.length === 0) {
          const seedOrders = [
            {
              id: '#JOR12345',
              customerName: 'Nadia Hassan',
              phone: '+20 102 310 8841',
              address: '8 Hassan Sabry St, Zamalek, Cairo',
              paymentMethod: 'card',
              statusStep: 4,
              totalEgp: 1198,
              createdAtLabel: 'Nov 15, 2026',
              items: [
                {
                  productId: 'jrr-jacket-utility',
                  productName: 'Premium Jacket',
                  size: 'M',
                  quantity: 1,
                  priceEgp: 899,
                  image: '/src/assets/images/product_utility_jacket_1796321205983.jpg',
                },
                {
                  productId: 'jrr-tee-sand',
                  productName: 'Classic Tee',
                  size: 'L',
                  quantity: 1,
                  priceEgp: 299,
                  image: '/src/assets/images/product_sand_tee_1796321206518.jpg',
                },
              ],
            },
            {
              id: '#JOR12344',
              customerName: 'Omar El-Sayed',
              phone: '+20 111 490 2201',
              address: '24 El-Thawra St, Heliopolis, Cairo',
              paymentMethod: 'cod',
              statusStep: 3,
              totalEgp: 899,
              createdAtLabel: 'Dec 03, 2026',
              items: [
                {
                  productId: 'jrr-jacket-utility',
                  productName: 'Premium Jacket',
                  size: 'L',
                  quantity: 1,
                  priceEgp: 899,
                  image: '/src/assets/images/product_utility_jacket_1796321205983.jpg',
                },
              ],
            },
            {
              id: '#JOR12343',
              customerName: 'Youssef Adel',
              phone: '+20 100 842 1903',
              address: '12 Road 9, Maadi, Cairo',
              paymentMethod: 'cod',
              statusStep: 4,
              totalEgp: 749,
              createdAtLabel: 'Dec 02, 2026',
              items: [
                {
                  productId: 'jrr-hoodie-obsidian',
                  productName: 'Oversize Hoodie',
                  size: 'S',
                  quantity: 1,
                  priceEgp: 749,
                  image: '/src/assets/images/product_obsidian_hoodie_1796321206646.jpg',
                },
              ],
            },
          ];

          for (const ord of seedOrders) {
            await db
              .insert(orders)
              .values({
                id: ord.id,
                customerName: ord.customerName,
                phone: ord.phone,
                address: ord.address,
                paymentMethod: ord.paymentMethod,
                statusStep: ord.statusStep,
                totalEgp: ord.totalEgp,
                createdAtLabel: ord.createdAtLabel,
              })
              .onConflictDoNothing();

            for (const item of ord.items) {
              await db.insert(orderItems).values({
                orderId: ord.id,
                productId: item.productId,
                productName: item.productName,
                size: item.size,
                quantity: item.quantity,
                priceEgp: item.priceEgp,
                image: item.image,
              });
            }
          }
        }

        const existingThreads = await db
          .select({ id: supportThreads.id })
          .from(supportThreads)
          .limit(1);
        if (existingThreads.length === 0) {
          await db
            .insert(supportThreads)
            .values([
              {
                id: 'msg-1',
                senderName: 'Salma Tarek',
                senderEmail: 'salma.tarek@example.com',
                subject: 'Restock inquiry — Atelier Jacket XL',
                threadTokenHash: '',
                isRead: false,
                createdAtLabel: '2h ago',
                updatedAtLabel: '2h ago',
              },
              {
                id: 'msg-2',
                senderName: 'Karim Mansour',
                senderEmail: 'karim.m@example.com',
                subject: 'Order #JOR12344 delivery window',
                threadTokenHash: '',
                isRead: true,
                createdAtLabel: '5h ago',
                updatedAtLabel: '5h ago',
              },
            ])
            .onConflictDoNothing();

          await db
            .insert(supportMessages)
            .values([
              {
                id: 'm-101',
                threadId: 'msg-1',
                sender: 'customer',
                senderName: 'Salma Tarek',
                body: 'Hello jorero team, when will size XL in Matte Onyx be restocked for Cairo delivery?',
                createdAtLabel: '2h ago',
              },
              {
                id: 'm-102',
                threadId: 'msg-2',
                sender: 'customer',
                senderName: 'Karim Mansour',
                body: 'Could the courier call 30 minutes prior to arriving in Zamalek today?',
                createdAtLabel: '5h ago',
              },
            ])
            .onConflictDoNothing();
        }
      } catch (err) {
        seedPromise = null;
        console.error('Database initialization error:', err);
        throw new Error('Database initialization failed.', { cause: err });
      }
    })();
  }
  return seedPromise;
}

/** full = also include the extra photos and per-colour photos (product page only). */
function mapProductRow(row: typeof products.$inferSelect, full = false): ProductDto {
  return {
    id: row.id,
    slug: row.slug,
    category: row.category as ProductDto['category'],
    audience: row.audience as ProductDto['audience'],
    name: { en: row.nameEn, ar: row.nameAr },
    material: { en: row.materialEn, ar: row.materialAr },
    description: { en: row.descriptionEn, ar: row.descriptionAr },
    fitNote: { en: row.fitNoteEn, ar: row.fitNoteAr },
    priceEgp: row.priceEgp,
    ...(row.originalPriceEgp ? { originalPriceEgp: row.originalPriceEgp } : {}),
    ...(row.discountPercent ? { discountPercent: row.discountPercent } : {}),
    rating: row.rating,
    reviewsCount: row.reviewsCount,
    stock: row.stock,
    isNewArrival: row.isNewArrival,
    isOffer: row.isOffer,
    isBestSeller: row.isBestSeller,
    layout: row.layout === 'suit' ? 'suit' : 'standard',
    outfitRole: row.outfitRole === 'top' || row.outfitRole === 'bottom' ? row.outfitRole : null,
    ...(row.sku ? { sku: row.sku } : {}),
    ...(row.tagsJson && row.tagsJson.length ? { tags: row.tagsJson } : {}),
    ...(row.sizeGuideJson ? { sizeGuide: row.sizeGuideJson } : {}),
    ...(full && row.galleryJson && row.galleryJson.length ? { gallery: row.galleryJson } : {}),
    image: row.image,
    sizes: row.sizesJson as GarmentSize[],
    colorName: { en: row.colorNameEn, ar: row.colorNameAr },
    // Colour photos can be large, so the product list leaves them out.
    colors: full ? row.colorsJson : row.colorsJson.map(({ image: _image, ...rest }) => rest),
  };
}

export async function listProducts(): Promise<ProductDto[]> {
  try {
    await ensureSeeded();
    const rows = await db.select().from(products).orderBy(desc(products.createdAt));
    return rows.map((row) => mapProductRow(row));
  } catch (error) {
    console.error('listProducts failed:', error);
    return INITIAL_PRODUCTS;
  }
}

export async function createProductRecord(input: ProductDto): Promise<ProductDto> {
  try {
    await ensureSeeded();
    const [inserted] = await db
      .insert(products)
      .values({
        id: input.id,
        slug: input.slug,
        category: input.category,
        audience: input.audience,
        nameEn: input.name.en,
        nameAr: input.name.ar,
        materialEn: input.material.en,
        materialAr: input.material.ar,
        descriptionEn: input.description.en,
        descriptionAr: input.description.ar,
        fitNoteEn: input.fitNote.en,
        fitNoteAr: input.fitNote.ar,
        priceEgp: input.priceEgp,
        originalPriceEgp: input.originalPriceEgp ?? null,
        discountPercent: input.discountPercent ?? null,
        rating: input.rating,
        reviewsCount: input.reviewsCount,
        stock: input.stock,
        isNewArrival: input.isNewArrival,
        isOffer: input.isOffer,
        isBestSeller: input.isBestSeller ?? false,
        layout: input.layout ?? 'standard',
        outfitRole: input.outfitRole ?? null,
        sku: input.sku ?? null,
        image: input.image,
        sizesJson: input.sizes,
        colorNameEn: input.colorName.en,
        colorNameAr: input.colorName.ar,
        colorsJson: input.colors,
      })
      .returning();
    return mapProductRow(inserted, true);
  } catch (error) {
    console.error('createProductRecord failed:', error);
    throw new Error('Failed to save product.', { cause: error });
  }
}

export interface ProductUpdates {
  layout?: 'suit' | 'standard';
  outfitRole?: 'top' | 'bottom' | null;
  isBestSeller?: boolean;
  sku?: string | null;
  tagsJson?: string[] | null;
  galleryJson?: string[] | null;
  sizeGuideJson?: Record<string, number[]> | null;
  colorsJson?: Array<{ name: { en: string; ar: string }; hex: string; image?: string }>;
  priceEgp?: number;
  originalPriceEgp?: number | null;
  discountPercent?: number | null;
  stock?: number;
  isOffer?: boolean;
  isNewArrival?: boolean;
  image?: string;
}

export async function getProductRecord(id: string): Promise<ProductDto | null> {
  try {
    await ensureSeeded();
    const [row] = await db.select().from(products).where(eq(products.id, id)).limit(1);
    return row ? mapProductRow(row, true) : null;
  } catch (error) {
    console.error('getProductRecord failed:', error);
    throw new Error('Failed to load product.', { cause: error });
  }
}

export async function updateProductRecord(
  id: string,
  updates: ProductUpdates
): Promise<ProductDto | null> {
  try {
    await ensureSeeded();
    if (Object.keys(updates).length === 0) return getProductRecord(id);
    const [updated] = await db
      .update(products)
      .set(updates)
      .where(eq(products.id, id))
      .returning();
    return updated ? mapProductRow(updated) : null;
  } catch (error) {
    console.error('updateProductRecord failed:', error);
    throw new Error('Failed to update product.', { cause: error });
  }
}

export async function deleteProductRecord(id: string): Promise<boolean> {
  try {
    await ensureSeeded();
    const deleted = await db.delete(products).where(eq(products.id, id)).returning({ id: products.id });
    return deleted.length > 0;
  } catch (error) {
    console.error('deleteProductRecord failed:', error);
    throw new Error('Failed to delete product.', { cause: error });
  }
}

export async function getStoreSettings(): Promise<StoreSettingsDto> {
  try {
    await ensureSeeded();
    const [row] = await db.select().from(storeSettingsTable).where(eq(storeSettingsTable.id, 1));
    if (!row) {
      return {
        storeName: 'jorero',
        freeShippingThresholdEgp: 1000,
        promoCode: 'MOOD15',
        promoDiscountPercent: 15,
        promoEnabled: true,
        supportEmail: 'studio@jorero.com',
        outfitBuilderEnabled: true,
      };
    }
    return {
      storeName: row.storeName,
      freeShippingThresholdEgp: row.freeShippingThresholdEgp,
      promoCode: row.promoCode,
      promoDiscountPercent: row.promoDiscountPercent,
      promoEnabled: row.promoEnabled,
      supportEmail: row.supportEmail,
      ...(row.whatsappNumber ? { whatsappNumber: row.whatsappNumber } : {}),
      outfitBuilderEnabled: row.outfitBuilderEnabled,
    };
  } catch (error) {
    console.error('getStoreSettings failed:', error);
    return {
      storeName: 'jorero',
      freeShippingThresholdEgp: 1000,
      promoCode: 'MOOD15',
      promoDiscountPercent: 15,
      promoEnabled: true,
      supportEmail: 'studio@jorero.com',
      outfitBuilderEnabled: true,
    };
  }
}

export async function updateStoreSettings(
  updates: Partial<StoreSettingsDto>
): Promise<StoreSettingsDto> {
  try {
    await ensureSeeded();
    const [row] = await db
      .update(storeSettingsTable)
      .set(updates)
      .where(eq(storeSettingsTable.id, 1))
      .returning();
    return {
      storeName: row.storeName,
      freeShippingThresholdEgp: row.freeShippingThresholdEgp,
      promoCode: row.promoCode,
      promoDiscountPercent: row.promoDiscountPercent,
      promoEnabled: row.promoEnabled,
      supportEmail: row.supportEmail,
      ...(row.whatsappNumber ? { whatsappNumber: row.whatsappNumber } : {}),
      outfitBuilderEnabled: row.outfitBuilderEnabled,
    };
  } catch (error) {
    console.error('updateStoreSettings failed:', error);
    throw new Error('Failed to update store settings.', { cause: error });
  }
}

export async function listOrders(customerEmail?: string): Promise<OrderDto[]> {
  try {
    await ensureSeeded();
    const orderRows = customerEmail
      ? await db
          .select()
          .from(orders)
          .where(eq(orders.customerEmail, customerEmail.toLowerCase()))
          .orderBy(desc(orders.createdAt))
      : await db.select().from(orders).orderBy(desc(orders.createdAt));

    const itemRows = await db.select().from(orderItems).orderBy(asc(orderItems.id));
    const itemsByOrder = new Map<string, OrderDto['items']>();
    for (const item of itemRows) {
      const list = itemsByOrder.get(item.orderId) || [];
      list.push({
        name: item.productName,
        size: item.size as GarmentSize,
        quantity: item.quantity,
        priceEgp: item.priceEgp,
        image: item.image ?? undefined,
      });
      itemsByOrder.set(item.orderId, list);
    }

    return orderRows.map((o) => ({
      id: o.id,
      ...(o.customerEmail ? { customerEmail: o.customerEmail } : {}),
      customerName: o.customerName,
      phone: o.phone,
      address: o.address,
      paymentMethod: o.paymentMethod === 'card' ? 'card' : 'cod',
      createdAt: o.createdAtLabel,
      statusStep: o.statusStep as 1 | 2 | 3 | 4,
      totalEgp: o.totalEgp,
      items: itemsByOrder.get(o.id) || [],
    }));
  } catch (error) {
    console.error('listOrders failed:', error);
    throw new Error('Failed to load orders.', { cause: error });
  }
}

export async function findOrderById(orderId: string): Promise<OrderDto | null> {
  try {
    await ensureSeeded();
    const raw = orderId.trim().toUpperCase();
    const normalized = raw.startsWith('#') ? raw : `#${raw}`;
    const [row] = await db.select().from(orders).where(eq(orders.id, normalized)).limit(1);
    if (!row) return null;
    const itemRows = await db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, row.id))
      .orderBy(asc(orderItems.id));
    return {
      id: row.id,
      ...(row.customerEmail ? { customerEmail: row.customerEmail } : {}),
      customerName: row.customerName,
      phone: row.phone,
      address: row.address,
      paymentMethod: row.paymentMethod === 'card' ? 'card' : 'cod',
      createdAt: row.createdAtLabel,
      statusStep: row.statusStep as 1 | 2 | 3 | 4,
      totalEgp: row.totalEgp,
      items: itemRows.map((item) => ({
        name: item.productName,
        size: item.size as GarmentSize,
        quantity: item.quantity,
        priceEgp: item.priceEgp,
        image: item.image ?? undefined,
      })),
    };
  } catch (error) {
    console.error('findOrderById failed:', error);
    throw new Error('Failed to look up order.', { cause: error });
  }
}

export async function createOrderRecord(input: {
  userUid?: string;
  customerEmail?: string;
  customerName: string;
  phone: string;
  address: string;
  paymentMethod: 'cod' | 'card';
  totalEgp: number;
  createdAtLabel: string;
  items: Array<{
    productId: string;
    name: string;
    size: GarmentSize;
    quantity: number;
    priceEgp: number;
    image?: string;
  }>;
}): Promise<OrderDto> {
  try {
    await ensureSeeded();
    const existing = await db.select({ id: orders.id }).from(orders);
    const orderNum = 12346 + existing.length;
    const orderId = `#JOR${orderNum}`;

    await db.insert(orders).values({
      id: orderId,
      userUid: input.userUid ?? null,
      customerEmail: input.customerEmail ? input.customerEmail.toLowerCase() : null,
      customerName: input.customerName,
      phone: input.phone,
      address: input.address,
      paymentMethod: input.paymentMethod,
      statusStep: 1,
      totalEgp: input.totalEgp,
      createdAtLabel: input.createdAtLabel,
    });

    for (const item of input.items) {
      await db.insert(orderItems).values({
        orderId,
        productId: item.productId,
        productName: item.name,
        size: item.size,
        quantity: item.quantity,
        priceEgp: item.priceEgp,
        image: item.image ?? null,
      });
    }

    return {
      id: orderId,
      ...(input.customerEmail ? { customerEmail: input.customerEmail } : {}),
      customerName: input.customerName,
      phone: input.phone,
      address: input.address,
      paymentMethod: input.paymentMethod,
      createdAt: input.createdAtLabel,
      statusStep: 1,
      totalEgp: input.totalEgp,
      items: input.items.map((i) => ({
        name: i.name,
        size: i.size,
        quantity: i.quantity,
        priceEgp: i.priceEgp,
        image: i.image,
      })),
    };
  } catch (error) {
    console.error('createOrderRecord failed:', error);
    throw new Error('Failed to create order.', { cause: error });
  }
}

export async function updateOrderStatusStep(
  orderId: string,
  statusStep: 1 | 2 | 3 | 4
): Promise<OrderDto | null> {
  try {
    await ensureSeeded();
    const [updated] = await db
      .update(orders)
      .set({ statusStep })
      .where(eq(orders.id, orderId))
      .returning();
    if (!updated) return null;
    return findOrderById(updated.id);
  } catch (error) {
    console.error('updateOrderStatusStep failed:', error);
    throw new Error('Failed to update order status.', { cause: error });
  }
}

export async function listSupportThreads(): Promise<SupportThreadDto[]> {
  try {
    await ensureSeeded();
    const threadRows = await db
      .select()
      .from(supportThreads)
      .orderBy(desc(supportThreads.updatedAt));
    const msgRows = await db
      .select()
      .from(supportMessages)
      .orderBy(asc(supportMessages.createdAt));

    const msgsByThread = new Map<string, SupportChatMessageDto[]>();
    for (const m of msgRows) {
      const list = msgsByThread.get(m.threadId) || [];
      list.push({
        id: m.id,
        sender: m.sender === 'admin' ? 'admin' : 'customer',
        senderName: m.senderName,
        body: m.body,
        createdAt: m.createdAtLabel,
        ...(m.clientMsgId ? { clientMsgId: m.clientMsgId } : {}),
      });
      msgsByThread.set(m.threadId, list);
    }

    return threadRows.map((t) => ({
      id: t.id,
      senderName: t.senderName,
      senderEmail: t.senderEmail,
      subject: t.subject,
      createdAt: t.createdAtLabel,
      updatedAt: t.updatedAtLabel,
      read: t.isRead,
      messages: msgsByThread.get(t.id) || [],
    }));
  } catch (error) {
    console.error('listSupportThreads failed:', error);
    throw new Error('Failed to load support messages.', { cause: error });
  }
}

export async function getSupportThreadWithSecret(
  threadId: string
): Promise<{ thread: SupportThreadDto; tokenHash: string } | null> {
  try {
    await ensureSeeded();
    const [row] = await db
      .select()
      .from(supportThreads)
      .where(eq(supportThreads.id, threadId))
      .limit(1);
    if (!row) return null;
    const msgRows = await db
      .select()
      .from(supportMessages)
      .where(eq(supportMessages.threadId, threadId))
      .orderBy(asc(supportMessages.createdAt));
    return {
      tokenHash: row.threadTokenHash,
      thread: {
        id: row.id,
        senderName: row.senderName,
        senderEmail: row.senderEmail,
        subject: row.subject,
        createdAt: row.createdAtLabel,
        updatedAt: row.updatedAtLabel,
        read: row.isRead,
        messages: msgRows.map((m) => ({
          id: m.id,
          sender: m.sender === 'admin' ? 'admin' : 'customer',
          senderName: m.senderName,
          body: m.body,
          createdAt: m.createdAtLabel,
          ...(m.clientMsgId ? { clientMsgId: m.clientMsgId } : {}),
        })),
      },
    };
  } catch (error) {
    console.error('getSupportThreadWithSecret failed:', error);
    throw new Error('Failed to load support thread.', { cause: error });
  }
}

export function hashThreadToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function createSupportThreadRecord(input: {
  id: string;
  senderName: string;
  senderEmail: string;
  subject: string;
  threadToken: string;
  nowLabel: string;
  firstMsgId: string;
  body: string;
  clientMsgId?: string;
}): Promise<SupportThreadDto> {
  try {
    await ensureSeeded();
    await db.insert(supportThreads).values({
      id: input.id,
      senderName: input.senderName,
      senderEmail: input.senderEmail,
      subject: input.subject,
      threadTokenHash: hashThreadToken(input.threadToken),
      isRead: false,
      createdAtLabel: input.nowLabel,
      updatedAtLabel: input.nowLabel,
      updatedAt: new Date(),
    });

    await db.insert(supportMessages).values({
      id: input.firstMsgId,
      threadId: input.id,
      sender: 'customer',
      senderName: input.senderName,
      body: input.body,
      createdAtLabel: input.nowLabel,
      clientMsgId: input.clientMsgId ?? null,
    });

    return {
      id: input.id,
      senderName: input.senderName,
      senderEmail: input.senderEmail,
      subject: input.subject,
      createdAt: input.nowLabel,
      updatedAt: input.nowLabel,
      read: false,
      messages: [
        {
          id: input.firstMsgId,
          sender: 'customer',
          senderName: input.senderName,
          body: input.body,
          createdAt: input.nowLabel,
          ...(input.clientMsgId ? { clientMsgId: input.clientMsgId } : {}),
        },
      ],
    };
  } catch (error) {
    console.error('createSupportThreadRecord failed:', error);
    throw new Error('Failed to create support chat.', { cause: error });
  }
}

export async function appendSupportMessageRecord(input: {
  threadId: string;
  sender: 'customer' | 'admin';
  senderName: string;
  body: string;
  nowLabel: string;
  clientMsgId?: string;
}): Promise<{ thread: SupportThreadDto; message: SupportChatMessageDto } | null> {
  try {
    await ensureSeeded();
    const existingData = await getSupportThreadWithSecret(input.threadId);
    if (!existingData) return null;

    if (input.clientMsgId) {
      const duplicate = existingData.thread.messages.find(
        (m) => m.clientMsgId === input.clientMsgId
      );
      if (duplicate) {
        return { thread: existingData.thread, message: duplicate };
      }
    }

    const msgId = `m-${crypto.randomUUID().slice(0, 8)}`;
    await db.insert(supportMessages).values({
      id: msgId,
      threadId: input.threadId,
      sender: input.sender,
      senderName: input.senderName,
      body: input.body,
      createdAtLabel: input.nowLabel,
      clientMsgId: input.clientMsgId ?? null,
    });

    await db
      .update(supportThreads)
      .set({
        updatedAtLabel: input.nowLabel,
        updatedAt: new Date(),
        isRead: input.sender === 'admin',
      })
      .where(eq(supportThreads.id, input.threadId));

    const refreshed = await getSupportThreadWithSecret(input.threadId);
    const createdMsg: SupportChatMessageDto = {
      id: msgId,
      sender: input.sender,
      senderName: input.senderName,
      body: input.body,
      createdAt: input.nowLabel,
      ...(input.clientMsgId ? { clientMsgId: input.clientMsgId } : {}),
    };
    return refreshed ? { thread: refreshed.thread, message: createdMsg } : null;
  } catch (error) {
    console.error('appendSupportMessageRecord failed:', error);
    throw new Error('Failed to save support message.', { cause: error });
  }
}

export async function markSupportThreadRead(
  threadId: string,
  read: boolean
): Promise<SupportThreadDto | null> {
  try {
    await ensureSeeded();
    const [updated] = await db
      .update(supportThreads)
      .set({ isRead: read })
      .where(eq(supportThreads.id, threadId))
      .returning({ id: supportThreads.id });
    if (!updated) return null;
    const result = await getSupportThreadWithSecret(threadId);
    return result?.thread ?? null;
  } catch (error) {
    console.error('markSupportThreadRead failed:', error);
    throw new Error('Failed to update message status.', { cause: error });
  }
}

export async function createOrderReviewRecord(input: {
  orderId: string;
  stars: number;
  reviewerName?: string;
  reviewText?: string;
}): Promise<OrderReviewDto> {
  try {
    await ensureSeeded();
    const [inserted] = await db
      .insert(orderReviews)
      .values({
        orderId: input.orderId,
        stars: input.stars,
        reviewerName: input.reviewerName ? input.reviewerName : null,
        reviewText: input.reviewText ? input.reviewText : null,
      })
      .returning();

    return {
      id: inserted.id,
      orderId: inserted.orderId,
      stars: inserted.stars,
      reviewerName: inserted.reviewerName,
      reviewText: inserted.reviewText,
      createdAt: inserted.createdAt.toISOString(),
    };
  } catch (error) {
    console.error('createOrderReviewRecord failed:', error);
    throw new Error('Failed to save review.', { cause: error });
  }
}

export async function listOrderReviews(): Promise<OrderReviewDto[]> {
  try {
    await ensureSeeded();
    const rows = await db
      .select()
      .from(orderReviews)
      .orderBy(desc(orderReviews.createdAt))
      .limit(20);
    return rows.map((r) => ({
      id: r.id,
      orderId: r.orderId,
      stars: r.stars,
      reviewerName: r.reviewerName,
      reviewText: r.reviewText,
      createdAt: r.createdAt.toISOString(),
    }));
  } catch (error) {
    console.error('listOrderReviews failed:', error);
    return [];
  }
}

export async function findCustomerByEmail(email: string) {
  try {
    await ensureSeeded();
    const [row] = await db
      .select()
      .from(customers)
      .where(eq(customers.email, email.toLowerCase()))
      .limit(1);
    return row ?? null;
  } catch (error) {
    console.error('findCustomerByEmail failed:', error);
    throw new Error('Failed to query account.', { cause: error });
  }
}

export async function createCustomerRecord(input: {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  passwordHash: string;
  createdAt: string;
}) {
  try {
    await ensureSeeded();
    const [row] = await db.insert(customers).values(input).returning();
    return row;
  } catch (error) {
    console.error('createCustomerRecord failed:', error);
    throw new Error('Failed to create customer account.', { cause: error });
  }
}

export async function updateCustomerProfileRecord(
  email: string,
  updates: { name?: string; phone?: string; address?: string }
) {
  try {
    await ensureSeeded();
    const [row] = await db
      .update(customers)
      .set(updates)
      .where(eq(customers.email, email.toLowerCase()))
      .returning();
    return row ?? null;
  } catch (error) {
    console.error('updateCustomerProfileRecord failed:', error);
    throw new Error('Failed to update profile.', { cause: error });
  }
}

export async function countCustomers(): Promise<number> {
  try {
    await ensureSeeded();
    const rows = await db.select({ id: customers.id }).from(customers);
    return rows.length;
  } catch (error) {
    console.error('countCustomers failed:', error);
    return 0;
  }
}

export async function getClaimedAdmin() {
  try {
    await ensureSeeded();
    const [row] = await db.select().from(adminAccounts).limit(1);
    return row ?? null;
  } catch (error) {
    console.error('getClaimedAdmin failed:', error);
    throw new Error('Failed to check admin setup.', { cause: error });
  }
}

export async function createAdminRecord(email: string, passwordHash: string) {
  try {
    await ensureSeeded();
    const [row] = await db
      .insert(adminAccounts)
      .values({ email: email.toLowerCase(), passwordHash, role: 'admin' })
      .returning();
    return row;
  } catch (error) {
    console.error('createAdminRecord failed:', error);
    throw new Error('Failed to save administrator account.', { cause: error });
  }
}
