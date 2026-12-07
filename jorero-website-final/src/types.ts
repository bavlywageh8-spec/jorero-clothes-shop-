export type Language = 'en' | 'ar';

export type ThemeMode = 'dark' | 'light';

export type CategoryFilter =
  | 'all'
  | 'men'
  | 'women'
  | 'jackets'
  | 't-shirts'
  | 'hoodies'
  | 'pants'
  | 'tees'
  | 'outerwear'
  | 'offers';

export type AccountTab = 'profile' | 'orders' | 'track' | 'wishlist' | 'addresses';

export type GarmentSize = 'S' | 'M' | 'L' | 'XL' | 'XXL';

export type AppView =
  | 'store'
  | 'shop'
  | 'offers'
  | 'product'
  | 'cart'
  | 'checkout'
  | 'account'
  | 'order-track'
  | 'order-review'
  | 'review-thanks'
  | 'admin-login'
  | 'admin-dashboard';

export interface ProductColorOption {
  name: Record<Language, string>;
  hex: string;
  /** Optional photo shown on the product page when this colour is picked */
  image?: string;
}

/** 'suit' = two-piece set page (colour first, 4 measurements). 'standard' = single garment page. */
export type ProductLayout = 'suit' | 'standard';
export type OutfitRole = 'top' | 'bottom';

export interface Product {
  id: string;
  slug: string;
  category: 'hoodies' | 'tees' | 'outerwear' | 'pants';
  audience: 'men' | 'women' | 'unisex';
  name: Record<Language, string>;
  material: Record<Language, string>;
  description: Record<Language, string>;
  fitNote: Record<Language, string>;
  priceEgp: number;
  originalPriceEgp?: number;
  discountPercent?: number;
  rating: number;
  reviewsCount: number;
  stock?: number;
  isNewArrival: boolean;
  isOffer: boolean;
  /** Set from the admin page. Best Sellers show only products with this on. */
  isBestSeller?: boolean;
  /** Which product page layout to use (admin controls it). Default 'standard'. */
  layout?: ProductLayout;
  /** Lets the product appear in the "Build your fit" section: a top or a bottom. */
  outfitRole?: OutfitRole | null;
  sku?: string;
  tags?: string[];
  /** Extra photos (the main photo is always first). Loaded with the product details. */
  gallery?: string[];
  /** Measurements in cm per size, in the order of the layout's labels. */
  sizeGuide?: Record<string, number[]>;
  image: string;
  sizes: GarmentSize[];
  colorName: Record<Language, string>;
  colors: ProductColorOption[];
}

export interface CartItem {
  productId: string;
  size: GarmentSize;
  colorHex?: string;
  colorLabel?: string;
  quantity: number;
}

export interface OrderRecord {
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

export interface CustomerProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  createdAt: string;
}

export interface AdminMessage {
  id: string;
  senderName: string;
  senderEmail: string;
  subject: string;
  body: string;
  createdAt: string;
  read: boolean;
}

export interface SupportChatMessage {
  id: string;
  sender: 'customer' | 'admin';
  senderName: string;
  body: string;
  createdAt: string;
}

export interface SupportThread {
  id: string;
  senderName: string;
  senderEmail: string;
  subject: string;
  createdAt: string;
  updatedAt: string;
  read: boolean;
  messages: SupportChatMessage[];
}

export interface StoreSettings {
  storeName: string;
  freeShippingThresholdEgp: number;
  promoCode: string;
  promoDiscountPercent: number;
  promoEnabled: boolean;
  supportEmail: string;
  /** International format without +, e.g. 201001234567. Shown inside the support chat. */
  whatsappNumber?: string;
  /** Turns the "Build your fit" section on the home page on or off. */
  outfitBuilderEnabled?: boolean;
}

export interface OrderReview {
  id: number;
  orderId: string;
  stars: number;
  reviewerName: string | null;
  reviewText: string | null;
  createdAt: string;
}

export interface HeroSlide {
  id: string;
  headline: Record<Language, string>;
  subtitle: Record<Language, string>;
  ctaLabel: Record<Language, string>;
  image: string;
  targetFilter: CategoryFilter;
  imageFocusClass?: string;
}
