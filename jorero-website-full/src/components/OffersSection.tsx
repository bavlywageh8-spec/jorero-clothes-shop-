import { ArrowUpRight, Eye, Heart } from 'lucide-react';
import { formatEgp } from '../data/catalog';
import { Language, Product } from '../types';

interface OffersSectionProps {
  lang: Language;
  products: Product[];
  wishlistIds: string[];
  onViewAllOffers: () => void;
  onSelectProduct: (product: Product) => void;
  onToggleWishlist: (id: string) => void;
}

export function OffersSection({
  lang,
  products,
  wishlistIds,
  onViewAllOffers,
  onSelectProduct,
  onToggleWishlist,
}: OffersSectionProps) {
  const offerProducts = products
    .filter((p) => p.isOffer || (p.discountPercent && p.discountPercent > 0))
    .slice(0, 4);

  return (
    <section
      id="offers"
      className="max-w-[1360px] mx-auto px-4 sm:px-8 pt-6 pb-16 space-y-6"
    >
      {/* Special Offers Banner matching attached design */}
      <div className="relative rounded-2xl overflow-hidden bg-[#0A0C0A] border border-zinc-800/90 grid grid-cols-1 lg:grid-cols-12 items-center min-h-[250px] sm:min-h-[280px]">
        {/* Subtle dark diagonal architectural light streaks */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute -right-24 -top-24 w-[520px] h-[520px] rounded-full bg-[#7FA832]/15 blur-3xl" />
          <div className="absolute right-[18%] -top-12 w-1.5 h-[140%] rotate-[28deg] bg-gradient-to-b from-transparent via-[#A4C654]/45 to-transparent" />
          <div className="absolute right-[34%] -top-12 w-px h-[140%] rotate-[28deg] bg-gradient-to-b from-transparent via-[#A4C654]/25 to-transparent" />
        </div>

        <div className="lg:col-span-6 p-7 sm:p-11 lg:p-12 space-y-4 relative z-10">
          <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-white">
            {lang === 'en' ? 'Special Offers' : 'عروض خاصة'}
          </h2>
          <p className="text-sm sm:text-base text-zinc-300 max-w-md leading-relaxed">
            {lang === 'en'
              ? "Don't miss our amazing discounts"
              : 'لا تفوّت خصوماتنا المميزة على أحدث القطع'}
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onViewAllOffers}
              className="inline-flex items-center gap-2 px-6 h-11 rounded-xl bg-[#D1B08E] hover:bg-[#C8A887] text-zinc-950 font-semibold text-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A887]"
            >
              <span>{lang === 'en' ? 'View All Offers' : 'عرض كل العروض'}</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right: UP TO 50% OFF graphic with suspended studio tags */}
        <div className="lg:col-span-6 relative h-full min-h-[210px] sm:min-h-[260px] flex items-center justify-center p-6 sm:p-10 z-10 overflow-hidden">
          {/* Decorative hanging tag silhouettes */}
          <svg
            aria-hidden="true"
            viewBox="0 0 420 240"
            className="absolute inset-0 w-full h-full pointer-events-none opacity-85"
          >
            {/* Hanging strings */}
            <line x1="92" y1="0" x2="92" y2="54" stroke="#A4C654" strokeOpacity="0.35" strokeWidth="1" />
            <line x1="342" y1="0" x2="342" y2="66" stroke="#A4C654" strokeOpacity="0.35" strokeWidth="1" />
            {/* Left lime mini tag */}
            <g transform="translate(68, 54) rotate(-14)">
              <rect x="0" y="0" width="42" height="58" rx="8" fill="#89B43B" fillOpacity="0.9" />
              <circle cx="21" cy="11" r="3" fill="#0A0C0A" />
              <text x="21" y="39" textAnchor="middle" fill="#0A0C0A" fontSize="14" fontWeight="800">%</text>
            </g>
            {/* Right dark glass mini tag */}
            <g transform="translate(320, 66) rotate(12)">
              <rect x="0" y="0" width="46" height="64" rx="8" fill="#172013" stroke="#A4C654" strokeOpacity="0.45" />
              <circle cx="23" cy="12" r="3" fill="#A4C654" />
              <text x="23" y="42" textAnchor="middle" fill="#A4C654" fontSize="14" fontWeight="800">50</text>
            </g>
          </svg>

          {/* Main octagon badge */}
          <div className="relative px-10 py-6 rounded-3xl bg-[#0D130C]/90 border border-[#A4C654]/30 shadow-[0_0_50px_rgba(164,198,84,0.18)] text-center select-none backdrop-blur-sm">
            <p className="text-xs sm:text-sm font-bold tracking-[0.26em] text-[#B7DC5B]">
              {lang === 'en' ? 'UP TO' : 'خصم حتى'}
            </p>
            <p className="text-5xl sm:text-7xl font-extrabold tracking-tight text-white tabular-nums leading-none my-1">
              50%
            </p>
            <p className="text-lg sm:text-2xl font-bold tracking-[0.22em] text-[#B7DC5B]">
              {lang === 'en' ? 'OFF' : 'لفترة محدودة'}
            </p>
          </div>
        </div>
      </div>

      {/* Discounted Pieces Row directly under banner matching screenshot */}
      {offerProducts.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {offerProducts.map((product) => {
            const discountPct =
            product.discountPercent ??
            (product.originalPriceEgp && product.originalPriceEgp > product.priceEgp
              ? Math.round((1 - product.priceEgp / product.originalPriceEgp) * 100)
              : 0);
            const isSaved = wishlistIds.includes(product.id);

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
                      className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </button>

                  {/* Gold discount pill top-right matching screenshot */}
                  {discountPct > 0 && (
<span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-[#D1B08E] text-zinc-950 text-xs font-bold tabular-nums shadow-sm">
-{discountPct}%
</span>
)}

                  <button
                    type="button"
                    onClick={() => onToggleWishlist(product.id)}
                    aria-label="Toggle wishlist"
                    className="absolute top-3 left-3 w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 border border-white/15 text-white flex items-center justify-center cursor-pointer"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        isSaved ? 'fill-[#C8A887] text-[#C8A887]' : 'text-white'
                      }`}
                    />
                  </button>

                  {/* Quick View Bar on Hover / Focus / Touch */}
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

                <div className="p-4">
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="w-full min-w-0 text-left cursor-pointer"
                  >
                    <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 hover:text-[#9A7148] dark:hover:text-[#C8A887] truncate">
                      {product.name[lang]}
                    </p>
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
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
