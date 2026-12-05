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
}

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
