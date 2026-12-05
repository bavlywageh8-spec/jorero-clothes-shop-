import { ArrowUpRight, Check, Eye, Heart } from 'lucide-react';
import { formatEgp } from '../data/catalog';
import { GarmentSize, Language, Product } from '../types';

interface OffersViewProps {
  lang: Language;
  products: Product[];
  wishlistIds: string[];
  promoCode: string;
  promoApplied: boolean;
  onApplyPromo: () => void;
  onSelectProduct: (product: Product) => void;
  onToggleWishlist: (id: string) => void;
  onQuickAdd: (product: Product, size: GarmentSize) => void;
}

export function OffersView({
  lang,
  products,
  wishlistIds,
  promoCode,
  promoApplied,
  onApplyPromo,
  onSelectProduct,
  onToggleWishlist,
  onQuickAdd,
}: OffersViewProps) {
  const offerProducts = products.filter((p) => p.isOffer || p.discountPercent);

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-8 pt-6 pb-16 space-y-10">
      {/* Special Offers Banner matching design */}
      <div className="relative rounded-2xl overflow-hidden bg-[#0A0C0A] border border-zinc-800 grid grid-cols-1 lg:grid-cols-12 items-center min-h-[280px]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute -right-24 -top-24 w-[520px] h-[520px] rounded-full bg-[#7FA832]/15 blur-3xl" />
          <div className="absolute right-[18%] -top-12 w-1.5 h-[140%] rotate-[28deg] bg-gradient-to-b from-transparent via-[#A4C654]/45 to-transparent" />
          <div className="absolute right-[34%] -top-12 w-px h-[140%] rotate-[28deg] bg-gradient-to-b from-transparent via-[#A4C654]/25 to-transparent" />
        </div>

        <div className="lg:col-span-7 p-8 sm:p-12 lg:p-14 space-y-4 z-10">
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white">
            {lang === 'en' ? 'Special Offers' : 'عروض خاصة'}
          </h1>
          <p className="text-sm sm:text-base text-zinc-300 max-w-md">
            {lang === 'en'
              ? "Don't miss our amazing discounts on studio essentials and seasonal outerwear."
              : 'لا تفوّت خصوماتنا المميزة على أساسيات الاستوديو والجواكيت الموسمية.'}
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onApplyPromo}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#D1B08E] hover:bg-[#C8A887] text-zinc-950 font-semibold text-sm transition-colors cursor-pointer"
            >
              {promoApplied ? <Check className="w-4 h-4" /> : null}
              <span>
                {promoApplied
                  ? `${promoCode} Active`
                  : lang === 'en'
                  ? `Apply Code ${promoCode}`
                  : `تفعيل كود ${promoCode}`}
              </span>
              {!promoApplied && <ArrowUpRight className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative h-full min-h-[210px] flex items-center justify-center p-8 z-10">
          <div className="px-10 py-6 rounded-3xl bg-[#0D130C]/90 border border-[#A4C654]/30 shadow-[0_0_50px_rgba(164,198,84,0.18)] text-center select-none">
            <p className="text-xs font-bold tracking-[0.25em] text-[#B7DC5B]">UP TO</p>
            <p className="text-6xl sm:text-7xl font-extrabold tracking-tight text-white tabular-nums leading-none my-1">
              50%
            </p>
            <p className="text-xl font-bold tracking-[0.2em] text-[#B7DC5B]">OFF</p>
          </div>
        </div>
      </div>

      {/* Discounted Collection Grid matching Image 7 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {offerProducts.map((product) => {
          const isSaved = wishlistIds.includes(product.id);
          const discountPct =
            product.discountPercent ??
            (product.originalPriceEgp && product.originalPriceEgp > product.priceEgp
              ? Math.round((1 - product.priceEgp / product.originalPriceEgp) * 100)
              : 0);

          return (
            <article
              key={product.id}
              className="group rounded-2xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800/80 overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="relative aspect-[3/4] bg-[#1C1C20] overflow-hidden">
                <button
                  type="button"
                  onClick={() => onSelectProduct(product)}
                  className="w-full h-full block cursor-pointer"
                >
                  <img
                    src={product.image}
                    alt={product.name[lang]}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </button>

                {/* Discount Tag matching Image 7 */}
                {discountPct > 0 && (
<span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-[#C8A887] text-zinc-950 text-xs font-bold tabular-nums">
-{discountPct}%
</span>
)}

                <button
                  type="button"
                  onClick={() => onToggleWishlist(product.id)}
                  aria-label="Toggle wishlist"
                  className="absolute top-3 left-3 w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 border border-white/15 text-white flex items-center justify-center cursor-pointer"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      isSaved ? 'fill-[#C8A887] text-[#C8A887]' : 'text-white'
                    }`}
                  />
                </button>

                <div className="absolute inset-x-3 bottom-3 z-10 opacity-100 translate-y-0 md:opacity-0 md:translate-y-1 [@media(hover:none)]:opacity-100 [@media(hover:none)]:translate-y-0 md:group-hover:opacity-100 md:group-hover:translate-y-0 md:group-active:opacity-100 md:group-focus-within:opacity-100 md:group-focus-within:translate-y-0 transition-all duration-150">
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="w-full h-10 rounded-xl bg-black/80 hover:bg-black/95 backdrop-blur-md border border-white/15 px-3 flex items-center justify-center gap-2 text-xs font-semibold text-white hover:text-[#C8A887] transition-colors cursor-pointer"
                  >
                    <Eye className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                    <span>{lang === 'en' ? 'Quick View' : 'عرض سريع'}</span>
                  </button>
                </div>
              </div>

              <div className="p-4 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 hover:text-[#9A7148] dark:hover:text-[#C8A887] truncate block cursor-pointer"
                  >
                    {product.name[lang]}
                  </button>
                  <div className="mt-1 flex items-baseline gap-2 tabular-nums">
                    <span className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                      {formatEgp(product.priceEgp, lang)}
                    </span>
                    {product.originalPriceEgp && (
                      <span className="text-xs text-zinc-400 line-through">
                        {formatEgp(product.originalPriceEgp, lang)}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onQuickAdd(product, 'M')}
                  className="px-3 h-8 rounded-lg bg-zinc-900 dark:bg-zinc-800 text-white text-xs font-semibold hover:bg-[#C8A887] hover:text-zinc-950 transition-colors cursor-pointer shrink-0"
                >
                  {lang === 'en' ? 'Add' : 'أضف'}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
