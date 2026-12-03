import { Heart, Minus, Plus, Star, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatEgp, UI_COPY } from '../data/catalog';
import { GarmentSize, Language, OrderReview, Product } from '../types';

interface ProductQuickViewModalProps {
  product: Product | null;
  lang: Language;
  isSaved: boolean;
  reviews: OrderReview[];
  onClose: () => void;
  onToggleWishlist: (id: string) => void;
  onAddToCart: (
    product: Product,
    size: GarmentSize,
    quantity: number,
    colorLabel?: string
  ) => void;
}

export function ProductQuickViewModal({
  product,
  lang,
  isSaved,
  reviews,
  onClose,
  onToggleWishlist,
  onAddToCart,
}: ProductQuickViewModalProps) {
  const [selectedSize, setSelectedSize] = useState<GarmentSize>('M');
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (product) {
      setSelectedSize(product.sizes.includes('M') ? 'M' : product.sizes[0] || 'M');
      setSelectedColorIdx(0);
      setQuantity(1);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const copy = UI_COPY[lang];
  const colorList = product.colors?.length
    ? product.colors
    : [{ name: product.colorName, hex: '#141416' }];

  const categoryLabels: Record<Product['category'], string> = {
    hoodies: copy.catalog.hoodies,
    tees: copy.catalog.tees,
    outerwear: copy.catalog.outerwear,
    pants: lang === 'ar' ? 'بناطيل' : 'Pants',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={product.name[lang]}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[820px] rounded-2xl overflow-hidden bg-white dark:bg-[#141418] border border-stone-200 dark:border-zinc-800 shadow-2xl my-auto"
      >
        {/* Top Split Content matching Screen Recording */}
        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Left: Product Image with top-left Close X button */}
          <div className="md:col-span-6 relative aspect-[4/4.3] md:aspect-auto md:min-h-[380px] bg-[#1C1C20]">
            <img
              src={product.image}
              alt={product.name[lang]}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close product view"
              className="absolute top-3 left-3 w-8 h-8 rounded-lg bg-zinc-900/80 hover:bg-black text-white border border-white/15 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              aria-label={isSaved ? copy.pdp.savedWishlist : copy.pdp.saveWishlist}
              className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <Heart
                className={`w-4 h-4 ${
                  isSaved ? 'fill-[#C8A887] text-[#C8A887]' : 'text-white'
                }`}
              />
            </button>
          </div>

          {/* Right: Category, Title, Description, Price, Size, Qty, Add to Cart */}
          <div className="md:col-span-6 p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#9A7148] dark:text-[#C8A887]">
                {categoryLabels[product.category]} · {product.material[lang]}
              </p>

              <h2 className="text-2xl sm:text-[26px] font-bold tracking-tight text-zinc-900 dark:text-zinc-50 leading-tight">
                {product.name[lang]}
              </h2>

              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {product.description[lang]}
              </p>

              <div className="pt-1 flex items-baseline gap-2.5 tabular-nums">
                <span className="text-2xl font-bold text-[#9A7148] dark:text-[#DFC3A6]">
                  {formatEgp(product.priceEgp, lang)}
                </span>
                {product.originalPriceEgp && (
                  <span className="text-sm text-zinc-400 dark:text-zinc-500 line-through">
                    {formatEgp(product.originalPriceEgp, lang)}
                  </span>
                )}
              </div>

              {/* Compact Size & Color Selectors */}
              <div className="pt-2 space-y-3">
                <div>
                  <span className="block text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">
                    {copy.pdp.selectSize}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {product.sizes.map((size) => {
                      const active = selectedSize === size;
                      return (
                        <button
                          key={size}
                          type="button"
                          onClick={() => setSelectedSize(size)}
                          className={`min-w-[38px] h-8 px-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                            active
                              ? 'border-[#C8A887] bg-[#C8A887]/20 text-zinc-900 dark:text-[#DFC3A6]'
                              : 'border-stone-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:border-zinc-400'
                          }`}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {colorList.length > 1 && (
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                      {copy.pdp.color}:
                    </span>
                    <div className="flex items-center gap-2">
                      {colorList.map((color, idx) => (
                        <button
                          key={color.hex}
                          type="button"
                          aria-label={color.name[lang]}
                          onClick={() => setSelectedColorIdx(idx)}
                          className={`w-5 h-5 rounded-full border-2 transition-transform cursor-pointer ${
                            selectedColorIdx === idx
                              ? 'border-[#C8A887] scale-110'
                              : 'border-stone-300 dark:border-zinc-700'
                          }`}
                          style={{ backgroundColor: color.hex }}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Quantity Stepper & Full-Width Add to Cart matching Recording */}
            <div className="space-y-3 pt-2">
              <div className="inline-flex items-center rounded-xl border border-stone-300 dark:border-zinc-700 h-10 px-1 bg-stone-50 dark:bg-[#0D0D10]">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-8 h-8 flex items-center justify-center text-zinc-600 dark:text-zinc-300 cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-9 text-center text-sm font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="w-8 h-8 flex items-center justify-center text-zinc-600 dark:text-zinc-300 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onAddToCart(
                    product,
                    selectedSize,
                    quantity,
                    colorList[selectedColorIdx]?.name[lang]
                  );
                  onClose();
                }}
                className="w-full h-11 rounded-xl bg-[#D1B08E] hover:bg-[#C8A887] text-zinc-950 font-semibold text-sm transition-colors cursor-pointer"
              >
                {copy.pdp.addToBag}
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Customer Reviews Section matching Recording */}
        <div className="border-t border-stone-200 dark:border-zinc-800 px-6 py-4 bg-stone-50/70 dark:bg-[#101013]">
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {lang === 'en' ? 'Customer reviews' : 'آراء العملاء'}
          </h3>

          {reviews.length === 0 ? (
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              {lang === 'en'
                ? 'No reviews yet, be the first to share your experience.'
                : 'لا توجد تقييمات بعد، كن أول من يشارك تجربته.'}
            </p>
          ) : (
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-36 overflow-y-auto">
              {reviews.slice(0, 4).map((rev) => (
                <div
                  key={rev.id}
                  className="p-3 rounded-xl bg-white dark:bg-[#16161A] border border-stone-200 dark:border-zinc-800 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {rev.reviewerName || (lang === 'en' ? 'Verified Customer' : 'عميل')}
                    </span>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3 h-3 ${
                            i < rev.stars
                              ? 'fill-[#C8A887] text-[#C8A887]'
                              : 'text-zinc-300 dark:text-zinc-700'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  {rev.reviewText && (
                    <p className="text-zinc-600 dark:text-zinc-300 line-clamp-2">
                      {rev.reviewText}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
