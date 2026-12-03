import {
  CustomerProfile,
  GarmentSize,
  OrderRecord,
  OrderReview,
  Product,
} from '../types';

const ORDERS_KEY = 'jorero-local-orders';
const REVIEWS_KEY = 'jorero-local-reviews';

const SAMPLE_DEMO_ORDER: OrderRecord = {
  id: '#JOR12345',
  customerName: 'Guest Customer',
  phone: '+20 100 000 0000',
  address: 'Alexandria, Egypt',
  paymentMethod: 'cod',
  statusStep: 4,
  createdAt: '2026-12-01',
  totalEgp: 1490,
  items: [
    {
      name: 'Obsidian Heavyweight Hoodie',
      size: 'M',
      quantity: 1,
      priceEgp: 1490,
      image: './src/assets/images/product_obsidian_hoodie_1796321206646.jpg',
    },
  ],
};

export function isJsonResponse(res: Response): boolean {
  const ct = res.headers.get('content-type') || '';
  return ct.includes('application/json');
}

export function getLocalOrders(): OrderRecord[] {
  try {
    const raw = window.localStorage.getItem(ORDERS_KEY);
    if (!raw) return [SAMPLE_DEMO_ORDER];
    const parsed = JSON.parse(raw) as OrderRecord[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [SAMPLE_DEMO_ORDER];
  } catch {
    return [SAMPLE_DEMO_ORDER];
  }
}

export function saveLocalOrder(
  input: {
    customerName: string;
    email?: string;
    phone: string;
    address: string;
    paymentMethod: 'cod' | 'card';
    promoApplied: boolean;
    promoDiscountPercent: number;
    freeShippingThresholdEgp: number;
    firstOrderFreeShipping?: boolean;
    items: Array<{ productId: string; size: GarmentSize; quantity: number }>;
  },
  products: Product[]
): OrderRecord {
  const orderItems = input.items.map((entry) => {
    const prod = products.find((p) => p.id === entry.productId);
    return {
      name: prod?.name.en || entry.productId,
      size: entry.size,
      quantity: entry.quantity,
      priceEgp: prod?.priceEgp || 0,
      image: prod?.image || './src/assets/images/product_obsidian_hoodie_1796321206646.jpg',
    };
  });
  const subtotal = orderItems.reduce((sum, i) => sum + i.priceEgp * i.quantity, 0);
  const discount = input.promoApplied
    ? Math.round((subtotal * input.promoDiscountPercent) / 100)
    : 0;
  const afterDiscount = subtotal - discount;
  const shipping =
    input.firstOrderFreeShipping ||
    afterDiscount >= input.freeShippingThresholdEgp ||
    afterDiscount === 0
      ? 0
      : 75;

  const order: OrderRecord = {
    id: `#JOR${Math.floor(10000 + Math.random() * 89999)}`,
    customerName: input.customerName,
    customerEmail: input.email,
    phone: input.phone,
    address: input.address,
    paymentMethod: input.paymentMethod,
    statusStep: 1,
    createdAt: new Date().toISOString().slice(0, 10),
    totalEgp: afterDiscount + shipping,
    items: orderItems,
  };

  try {
    const existing = getLocalOrders().filter((o) => o.id !== order.id);
    window.localStorage.setItem(ORDERS_KEY, JSON.stringify([order, ...existing]));
  } catch {
    // Ignore storage quota issues
  }
  return order;
}

export function lookupLocalOrder(orderId: string): OrderRecord | null {
  const normalized = orderId.trim().toUpperCase().replace(/^#/, '');
  const list = getLocalOrders();
  return (
    list.find((o) => o.id.toUpperCase().replace(/^#/, '') === normalized) || null
  );
}

export function getLocalReviews(): OrderReview[] {
  try {
    const raw = window.localStorage.getItem(REVIEWS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as OrderReview[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalReview(review: {
  orderId: string;
  stars: number;
  reviewerName?: string;
  reviewText?: string;
}): OrderReview {
  const created: OrderReview = {
    id: Date.now(),
    orderId: review.orderId,
    stars: review.stars,
    reviewerName: review.reviewerName ?? null,
    reviewText: review.reviewText ?? null,
    createdAt: new Date().toISOString(),
  };
  try {
    const existing = getLocalReviews();
    window.localStorage.setItem(REVIEWS_KEY, JSON.stringify([created, ...existing]));
  } catch {
    // Ignore storage issues
  }
  return created;
}

export function buildStaticSocialProfile(
  uid: string,
  displayName: string | null,
  email: string | null
): { token: string; customer: CustomerProfile } {
  const safeEmail = email || `${uid}@jorero.studio`;
  return {
    token: `static-${uid}`,
    customer: {
      id: uid,
      name: displayName || safeEmail.split('@')[0] || 'jorero Member',
      email: safeEmail,
      phone: '',
      address: '',
      createdAt: new Date().toISOString().slice(0, 10),
    },
  };
}
