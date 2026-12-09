import { Language, Product, ProductLayout } from '../types';

/** Names of the measurements, in order, for each product page layout. */
export const MEASURE_LABELS: Record<ProductLayout, Array<Record<Language, string>>> = {
  suit: [
    { en: 'Hoodie length', ar: 'طول الهودي' },
    { en: 'Hoodie width', ar: 'عرض الهودي' },
    { en: 'Pants length', ar: 'طول البنطلون' },
    { en: 'Pants width', ar: 'عرض البنطلون' },
  ],
  standard: [
    { en: 'Length', ar: 'الطول' },
    { en: 'Chest width', ar: 'عرض الصدر' },
    { en: 'Sleeve length', ar: 'طول الكم' },
  ],
};

/** Used until the admin types real measurements for a product. */
const DEFAULT_SIZE_GUIDE: Record<ProductLayout, Record<string, number[]>> = {
  suit: {
    S: [62, 55, 98, 29],
    M: [64, 57, 100, 30],
    L: [66, 60, 104, 30],
    XL: [68, 63, 108, 30],
    XXL: [70, 66, 110, 31],
  },
  standard: {
    S: [66, 52, 60],
    M: [68, 55, 62],
    L: [70, 58, 63],
    XL: [72, 61, 64],
    XXL: [74, 64, 65],
  },
};

export const layoutOf = (p: Product): ProductLayout => (p.layout === 'suit' ? 'suit' : 'standard');

export function sizeGuideFor(p: Product): Record<string, number[]> {
  const layout = layoutOf(p);
  const wanted = MEASURE_LABELS[layout].length;
  const out: Record<string, number[]> = {};
  for (const size of p.sizes) {
    const own = p.sizeGuide?.[size];
    const base = DEFAULT_SIZE_GUIDE[layout][size] ?? DEFAULT_SIZE_GUIDE[layout].M;
    const values = own && own.length > 0 ? own : base;
    out[size] = Array.from({ length: wanted }, (_, i) => values[i] ?? base[i] ?? 0);
  }
  return out;
}

/** Photos for the product page: the colour's own photo first, then the gallery. */
export function galleryFor(p: Product, colorIdx: number): string[] {
  const list: string[] = [];
  const colorImage = p.colors?.[colorIdx]?.image;
  if (colorImage) list.push(colorImage);
  list.push(p.image);
  for (const img of p.gallery ?? []) list.push(img);
  return Array.from(new Set(list.filter(Boolean)));
}

export const isSoldOut = (p: Product) => typeof p.stock === 'number' && p.stock <= 0;

export const colorsOf = (p: Product) =>
  p.colors?.length ? p.colors : [{ name: p.colorName, hex: '#141416' }];

const RECENT_KEY = 'jorero-recently-viewed';

export function getRecentlyViewed(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function pushRecentlyViewed(id: string): void {
  try {
    const next = [id, ...getRecentlyViewed().filter((x) => x !== id)].slice(0, 12);
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage problems
  }
}

/** Digits only, ready for https://wa.me/<number> */
export const whatsappDigits = (value?: string) => (value || '').replace(/\D/g, '');
