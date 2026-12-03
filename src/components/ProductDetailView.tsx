import {
  ChevronRight,
  Heart,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
} from 'lucide-react';
import { useState } from 'react';
import { formatEgp, UI_COPY } from '../data/catalog';
import { GarmentSize, Language, Product } from '../types';

interface ProductDetailViewProps {
  product: Product;
  lang: Language;
  isSaved: boolean;
  onBackHome: () => void;
  onBackToShop: () => void;
  onToggleWishlist: (id: string) => void;
  onAddToCart: (
    product: Product,
    size: GarmentSize,
    quantity: number,
    colorLabel?: string
  ) => void;
}

export function ProductDetailView({
  product,
  lang,
  isSaved,
  onBackHome,
  onBackToShop,
  onToggleWishlist,
  onAddToCart,
}: ProductDetailViewProps) {
  const [selectedSize, setSelectedSize] = useState<GarmentSize>('M');
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [activeThumbIdx, setActiveThumbIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [detailTab, setDetailTab] = useState<'description' | 'reviews' | 'shipping'>(
    'description'
  );

  const copy = UI_COPY[lang];
  const colorList = product.colors?.length
    ? product.colors
    : [{ name: product.colorName, hex: '#141416' }];

  const thumbnails = [
    { label: 'Front', className: 'object-cover object-center' },
    { label: 'Fit', className: 'object-cover object-top scale-105' },
    { label: 'Collar', className: 'object-cover object-[50%_20%] scale-125' },
    { label: 'Texture', className: 'object-cover object-center scale-150' },
  ];

  const sampleReviews = [
    {
      author: 'Karim M.',
      rating: 5,
      date: 'Nov 24, 2026',
      text: 'Heavyweight fabric with structured drape. Stitching and zipper quality feel solid.',
    },
    {
      author: 'Salma A.',
      rating: 5,
      date: 'Nov 19, 2026',
      text: 'True to size and arrived in Cairo within two days in clean packaging.',
    },
  ];

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-8 pt-6 pb-16">
      {/* Breadcrumb matching Image 8 */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
        <button
          type="button"
          onClick={onBackHome}
          className="hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
        >
          {lang === 'en' ? 'Home' : 'الرئيسية'}
        </button>
        <ChevronRight className="w-3.5 h-3.5" />
        <button
          type="button"
          onClick={onBackToShop}
          className="hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
        >
          {lang === 'en' ? 'Shop' : 'تسوق'}
        </button>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-zinc-900 dark:text-zinc-100 font-medium truncate">
          {product.name[lang]}
        </span>
      </nav>

      {/* Main Split Product Layout matching Image 8 */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left: Thumbnail Strip + Large Main Studio Visual */}
        <div className="lg:col-span-6 flex flex-col-reverse sm:flex-row gap-4">
          <div className="flex sm:flex-col gap-3 overflow-x-auto sm:overflow-visible">
            {thumbnails.map((thumb, idx) => (
              <button
                key={thumb.label}
                type="button"
                onClick={() => setActiveThumbIdx(idx)}
                className={`w-16 h-20 sm:w-20 sm:h-24 rounded-xl overflow-hidden bg-[#1C1C20] border-2 shrink-0 transition-colors cursor-pointer ${
                  activeThumbIdx === idx
                    ? 'border-[#C8A887]'
                    : 'border-stone-200 dark:border-zinc-800 opacity-75 hover:opacity-100'
                }`}
              >
                <img
                  src={product.image}
                  alt={`${product.name[lang]} ${thumb.label}`}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full ${thumb.className}`}
                />
              </button>
            ))}
          </div>

          <div className="relative flex-1 aspect-[3/4] rounded-2xl overflow-hidden bg-[#1C1C20] border border-stone-200 dark:border-zinc-800">
            <img
              src={product.image}
              alt={product.name[lang]}
              referrerPolicy="no-referrer"
              className={`w-full h-full transition-transform duration-300 ${thumbnails[activeThumbIdx].className}`}
            />
            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              aria-label="Toggle wishlist"
              className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/55 hover:bg-black/80 border border-white/15 text-white flex items-center justify-center cursor-pointer"
            >
              <Heart
                className={`w-5 h-5 ${isSaved ? 'fill-[#C8A887] text-[#C8A887]' : 'text-white'}`}
              />
            </button>
          </div>
        </div>

        {/* Right: Contiguous Purchase Module matching Image 8 */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              {product.name[lang]}
            </h1>

            <div className="mt-2.5 flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-300 tabular-nums">
              <Star className="w-4 h-4 fill-[#C8A887] text-[#C8A887]" />
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                {product.rating.toFixed(1)}
              </span>
              <span className="text-zinc-500 dark:text-zinc-400">
                ({product.reviewsCount} {lang === 'en' ? 'Reviews' : 'تقييم'})
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3 tabular-nums">
              <span className="text-2xl sm:text-3xl font-bold text-[#9A7148] dark:text-[#DFC3A6]">
                {formatEgp(product.priceEgp, lang)}
              </span>
              {product.originalPriceEgp && (
                <span className="text-base text-zinc-400 dark:text-zinc-500 line-through">
                  {formatEgp(product.originalPriceEgp, lang)}
                </span>
              )}
              {product.discountPercent && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#C8A887] text-zinc-950 text-xs font-bold">
                  {product.discountPercent}% OFF
                </span>
              )}
            </div>

            <p className="mt-4 text-sm sm:text-base leading-relaxed text-zinc-600 dark:text-zinc-300">
              {product.description[lang]}
            </p>
          </div>

          {/* Size Selector */}
          <div>
            <span className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-2.5">
              {copy.pdp.selectSize}:
            </span>
            <div className="flex flex-wrap gap-2.5">
              {product.sizes.map((size) => {
                const active = selectedSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`min-w-[48px] h-11 px-3 rounded-full text-sm font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'border-[#C8A887] bg-[#C8A887]/15 text-zinc-900 dark:text-[#DFC3A6]'
                        : 'border-stone-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:border-zinc-400'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color Selector */}
          <div>
            <span className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-2.5">
              {copy.pdp.color}:{' '}
              <span className="font-normal text-zinc-500 dark:text-zinc-400">
                {colorList[selectedColorIdx]?.name[lang]}
              </span>
            </span>
            <div className="flex items-center gap-3">
              {colorList.map((color, idx) => (
                <button
                  key={color.hex}
                  type="button"
                  aria-label={color.name[lang]}
                  onClick={() => setSelectedColorIdx(idx)}
                  className={`w-8 h-8 rounded-full border-2 transition-transform cursor-pointer ${
                    selectedColorIdx === idx
                      ? 'border-[#C8A887] scale-110'
                      : 'border-stone-300 dark:border-zinc-700'
                  }`}
                  style={{ backgroundColor: color.hex }}
                />
              ))}
            </div>
          </div>

          {/* Quantity & Add to Cart Row */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <div className="flex items-center rounded-xl border border-stone-300 dark:border-zinc-700 h-12 px-1.5">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-9 h-9 flex items-center justify-center text-zinc-600 dark:text-zinc-300 cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-8 text-center text-sm font-semibold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="w-9 h-9 flex items-center justify-center text-zinc-600 dark:text-zinc-300 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() =>
                  onAddToCart(
                    product,
                    selectedSize,
                    quantity,
                    colorList[selectedColorIdx]?.name[lang]
                  )
                }
                className="flex-1 h-12 rounded-xl bg-[#D1B08E] hover:bg-[#C8A887] text-zinc-950 font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>{copy.pdp.addToBag}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              className="w-full h-11 rounded-xl border border-stone-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800/70 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Heart className={`w-4 h-4 ${isSaved ? 'fill-[#C8A887] text-[#C8A887]' : ''}`} />
              <span>{isSaved ? copy.pdp.savedWishlist : copy.pdp.saveWishlist}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3-Column Trust Strip matching Image 8 */}
      <div className="mt-10 pt-8 border-t border-stone-200 dark:border-zinc-800 grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-full border border-stone-200 dark:border-zinc-800 flex items-center justify-center text-zinc-700 dark:text-zinc-200 shrink-0">
            <Truck className="w-4 h-4" />
          </div>
          <div>
            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {copy.trust.shippingTitle}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">{copy.trust.shippingSub}</p>
          </div>
        </div>

        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-full border border-stone-200 dark:border-zinc-800 flex items-center justify-center text-zinc-700 dark:text-zinc-200 shrink-0">
            <RotateCcw className="w-4 h-4" />
          </div>
          <div>
            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {copy.trust.returnsTitle}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">{copy.trust.returnsSub}</p>
          </div>
        </div>

        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-full border border-stone-200 dark:border-zinc-800 flex items-center justify-center text-zinc-700 dark:text-zinc-200 shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {copy.trust.paymentTitle}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">{copy.trust.paymentSub}</p>
          </div>
        </div>
      </div>

      {/* Bottom Tabs: Description | Reviews | Shipping Info */}
      <div className="mt-10 border-t border-stone-200 dark:border-zinc-800 pt-6">
        <div className="flex items-center gap-6 border-b border-stone-200 dark:border-zinc-800">
          {(
            [
              { id: 'description', label: lang === 'en' ? 'Description' : 'الوصف' },
              {
                id: 'reviews',
                label:
                  lang === 'en'
                    ? `Reviews (${product.reviewsCount})`
                    : `التقييمات (${product.reviewsCount})`,
              },
              { id: 'shipping', label: lang === 'en' ? 'Shipping Info' : 'معلومات الشحن' },
            ] as const
          ).map((t) => {
            const active = detailTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setDetailTab(t.id)}
                className={`pb-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#C8A887] text-zinc-900 dark:text-zinc-50'
                    : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="py-5 text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed max-w-2xl">
          {detailTab === 'description' && (
            <div className="space-y-2">
              <p>{product.description[lang]}</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {product.material[lang]} · {product.fitNote[lang]}
              </p>
            </div>
          )}
          {detailTab === 'reviews' && (
            <div className="space-y-4">
              {sampleReviews.map((rev) => (
                <div
                  key={rev.author}
                  className="p-4 rounded-xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800"
                >
                  <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {rev.author}
                    </span>
                    <span>{rev.date}</span>
                  </div>
                  <p className="mt-1.5 text-sm text-zinc-700 dark:text-zinc-300">{rev.text}</p>
                </div>
              ))}
            </div>
          )}
          {detailTab === 'shipping' && (
            <p>
              {lang === 'en'
                ? 'Orders ship within 24 hours across Cairo, Giza, Alexandria, and all Egyptian governorates. Free shipping applies automatically on orders over 1,000 EGP, with 14-day hassle-free returns.'
                : 'يتم شحن الطلبات خلال ٢٤ ساعة لجميع محافظات مصر. الشحن مجاني للطلبات فوق ١٠٠٠ جنيه مع إمكانية الاسترجاع خلال ١٤ يوم.'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
