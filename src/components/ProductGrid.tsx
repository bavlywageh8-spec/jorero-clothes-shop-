import { ArrowLeft, ArrowRight, Eye, Heart, Package, ShoppingBag } from 'lucide-react';
import { useState } from 'react';
import { formatEgp, UI_COPY } from '../data/catalog';
import { CategoryFilter, GarmentSize, Language, Product } from '../types';

interface ProductGridProps {
  lang: Language;
  products: Product[];
  activeCategory: CategoryFilter;
  sortBy: 'featured' | 'price-asc' | 'price-desc';
  searchQuery: string;
  wishlistIds: string[];
  onCategoryChange: (cat: CategoryFilter) => void;
  onSortChange: (sort: 'featured' | 'price-asc' | 'price-desc') => void;
  onResetFilters: () => void;
  onToggleWishlist: (id: string) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product, size: GarmentSize) => void;
}

export function ProductGrid({
  lang,
  products,
  activeCategory,
  sortBy,
  searchQuery,
  wishlistIds,
  onCategoryChange,
  onSortChange,
  onResetFilters,
  onToggleWishlist,
  onSelectProduct,
  onQuickAdd,
}: ProductGridProps) {
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const copy = UI_COPY[lang];
  const isRtl = lang === 'ar';

  const categories: Array<{ id: CategoryFilter; label: string }> = [
    { id: 'all', label: copy.catalog.all },
    { id: 'hoodies', label: copy.catalog.hoodies },
    { id: 'tees', label: copy.catalog.tees },
    { id: 'outerwear', label: copy.catalog.outerwear },
    { id: 'offers', label: copy.catalog.offers },
  ];

  const categoryLabels: Record<Product['category'], string> = {
    hoodies: copy.catalog.hoodies,
    tees: copy.catalog.tees,
    outerwear: copy.catalog.outerwear,
    pants: lang === 'ar' ? 'بناطيل' : 'Pants',
  };

  return (
    <section id="shop" className="max-w-[1360px] mx-auto px-4 sm:px-8 pt-12 sm:pt-14 pb-10">
      {/* Header Row matching screenshot */}
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-2xl sm:text-[28px] font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          {copy.catalog.categoryTitle}
        </h2>
        <button
          type="button"
          onClick={onResetFilters}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9A7148] hover:text-[#7B5734] dark:text-[#C8A887] dark:hover:text-[#DFC3A6] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A887] rounded-sm"
        >
          <span>{copy.catalog.viewAll}</span>
          {isRtl ? (
            <ArrowLeft className="w-4 h-4" />
          ) : (
            <ArrowRight className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Category Filter Tabs & Sort */}
      <div
        id="categories"
        className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 dark:border-zinc-800/80 pb-4"
      >
        <div
          role="tablist"
          aria-label="Product categories"
          className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0"
        >
          {categories.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onCategoryChange(cat.id)}
                className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A887] ${
                  active
                    ? 'bg-zinc-900 text-white dark:bg-[#C8A887] dark:text-zinc-950'
                    : 'text-zinc-600 hover:text-zinc-900 hover:bg-stone-200/70 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800/70'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 self-end sm:self-auto">
          {searchQuery.trim() !== '' && (
            <span className="text-xs text-zinc-500 dark:text-zinc-400 truncate max-w-[160px]">
              &ldquo;{searchQuery}&rdquo;
            </span>
          )}
          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) =>
              onSortChange(e.target.value as 'featured' | 'price-asc' | 'price-desc')
            }
            className="h-9 px-3 rounded-lg text-xs sm:text-sm bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A887] cursor-pointer"
          >
            <option value="featured">{copy.catalog.sortFeatured}</option>
            <option value="price-asc">{copy.catalog.sortLowHigh}</option>
            <option value="price-desc">{copy.catalog.sortHighLow}</option>
          </select>
        </div>
      </div>

      {/* Product Grid */}
      {products.length === 0 ? (
        <div className="mt-10 py-16 px-6 rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#121215] text-center">
          <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400">
            {copy.catalog.emptySearch}
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-4 px-5 py-2.5 rounded-lg bg-zinc-900 dark:bg-[#C8A887] text-white dark:text-zinc-950 text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
          >
            {copy.catalog.resetFilters}
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((product) => {
            const isSaved = wishlistIds.includes(product.id);
            const hasImageError = imgErrors[product.id];

            return (
              <article
                key={product.id}
                className="group flex flex-col rounded-2xl bg-white dark:bg-[#121215] border border-stone-200/90 dark:border-zinc-800/80 overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
              >
                {/* Studio Product Media Container */}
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

                  {/* Top-right Wishlist Heart Button matching screenshot */}
                  <button
                    type="button"
                    onClick={() => onToggleWishlist(product.id)}
                    aria-label={
                      isSaved
                        ? `Remove ${product.name[lang]} from wishlist`
                        : `Save ${product.name[lang]} to wishlist`
                    }
                    className="absolute top-3 right-3 z-10 w-10 h-10 rounded-full bg-black/55 hover:bg-black/80 border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A887]"
                  >
                    <Heart
                      className={`w-[18px] h-[18px] transition-colors ${
                        isSaved ? 'fill-[#C8A887] text-[#C8A887]' : 'text-white'
                      }`}
                      strokeWidth={1.75}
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

                {/* Clean Unboxed Card Metadata */}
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

                  <div className="flex items-end justify-between gap-3 pt-3 border-t border-stone-100 dark:border-zinc-800/70">
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2 tabular-nums">
                        <span className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100">
                          {formatEgp(product.priceEgp, lang)}
                        </span>
                        {product.originalPriceEgp && (
                          <span className="text-xs text-zinc-400 dark:text-zinc-500 line-through">
                            {formatEgp(product.originalPriceEgp, lang)}
                          </span>
                        )}
                      </div>
                      <span className="mt-0.5 block text-xs text-zinc-500 dark:text-zinc-400">
                        {product.colorName[lang]}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onQuickAdd(product, (product.sizes.includes('M') ? 'M' : product.sizes[0]) as GarmentSize)
                      }
                      disabled={typeof product.stock === 'number' && product.stock <= 0}
                      aria-label={`${lang === 'en' ? 'Add to cart' : 'أضف إلى السلة'}: ${product.name[lang]}`}
                      className="w-10 h-10 shrink-0 rounded-xl border border-stone-300 dark:border-zinc-700 flex items-center justify-center text-zinc-800 dark:text-zinc-200 hover:border-[#C8A887] hover:text-[#9A7148] dark:hover:text-[#C8A887] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <ShoppingBag className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
