import { Eye, Heart, Package } from 'lucide-react';
import { useState } from 'react';
import { formatEgp, UI_COPY } from '../data/catalog';
import { Language, Product } from '../types';

interface NewArrivalsSectionProps {
  lang: Language;
  products: Product[];
  wishlistIds: string[];
  onToggleWishlist: (id: string) => void;
  onSelectProduct: (product: Product) => void;
}

export function NewArrivalsSection({
  lang,
  products,
  wishlistIds,
  onToggleWishlist,
  onSelectProduct,
}: NewArrivalsSectionProps) {
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const copy = UI_COPY[lang];

  const newItems = products.filter((p) => p.isNewArrival);
  if (newItems.length === 0) return null;

  const categoryLabels: Record<Product['category'], string> = {
    hoodies: copy.catalog.hoodies,
    tees: copy.catalog.tees,
    outerwear: copy.catalog.outerwear,
    pants: lang === 'ar' ? 'بناطيل' : 'Pants',
  };

  return (
    <section className="max-w-[1360px] mx-auto px-4 sm:px-8 pt-10 pb-2">
      <div className="mb-5">
        <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#9A7148] dark:text-[#C8A887]">
          {lang === 'en' ? 'Just Landed' : 'وصل للتو'}
        </p>
        <h2 className="mt-1 text-2xl sm:text-[28px] font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          {copy.catalog.newArrivals}
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {newItems.map((product) => {
          const isSaved = wishlistIds.includes(product.id);
          const hasImageError = imgErrors[product.id];

          return (
            <article
              key={product.id}
              className="group flex flex-col rounded-2xl bg-white dark:bg-[#121215] border border-stone-200/90 dark:border-zinc-800/80 overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="relative aspect-[3/4] w-full bg-[#1C1C20] overflow-hidden">
                <button
                  type="button"
                  onClick={() => onSelectProduct(product)}
                  className="w-full h-full block cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C8A887]"
                  aria-label={product.name[lang]}
                >
                  {!hasImageError ? (
                    <img
                      src={product.image}
                      alt={product.name[lang]}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setImgErrors((prev) => ({ ...prev, [product.id]: true }))
                      }
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-b from-zinc-800 to-zinc-900 text-zinc-400 p-4 text-center">
                      <Package className="w-8 h-8 opacity-60" />
                      <span className="text-xs font-medium">{product.name[lang]}</span>
                    </div>
                  )}
                </button>

                <span className="absolute top-3 left-3 z-10 px-2.5 py-0.5 rounded-full bg-[#C8A887] text-zinc-950 text-[11px] font-bold">
                  {lang === 'en' ? 'New' : 'جديد'}
                </span>

                <button
                  type="button"
                  onClick={() => onToggleWishlist(product.id)}
                  aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
                  className="absolute top-3 right-3 z-10 w-10 h-10 rounded-full bg-black/55 hover:bg-black/80 border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Heart
                    className={`w-[18px] h-[18px] ${
                      isSaved ? 'fill-[#C8A887] text-[#C8A887]' : 'text-white'
                    }`}
                    strokeWidth={1.75}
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

              <div className="p-4 flex flex-col flex-1 justify-between gap-3">
                <div>
                  <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                    <span>{categoryLabels[product.category]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{product.material[lang]}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="mt-1.5 text-left w-full text-base font-semibold text-zinc-900 dark:text-zinc-100 hover:text-[#9A7148] dark:hover:text-[#C8A887] transition-colors cursor-pointer line-clamp-1"
                  >
                    {product.name[lang]}
                  </button>
                </div>

                <div className="flex items-baseline justify-between gap-2 pt-1 border-t border-stone-100 dark:border-zinc-800/70">
                  <span className="text-[15px] font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                    {formatEgp(product.priceEgp, lang)}
                  </span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    {product.colorName[lang]}
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
