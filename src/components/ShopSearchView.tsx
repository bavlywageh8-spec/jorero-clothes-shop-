import { ChevronRight, Eye, Heart, Search, ShoppingBag, Star } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatEgp } from '../data/catalog';
import { GarmentSize, Language, Product } from '../types';

interface ShopSearchViewProps {
  lang: Language;
  products: Product[];
  initialSearch?: string;
  initialTab?: 'all' | 'men' | 'women' | 'jackets' | 't-shirts' | 'hoodies' | 'pants';
  wishlistIds: string[];
  onBackHome: () => void;
  onSelectProduct: (product: Product) => void;
  onToggleWishlist: (id: string) => void;
  onQuickAdd: (product: Product, size: GarmentSize) => void;
}

type ShopTab = 'all' | 'men' | 'women' | 'jackets' | 't-shirts' | 'hoodies' | 'pants';
type PriceBand = '0-500' | '500-1000' | '1000+';

export function ShopSearchView({
  lang,
  products,
  initialSearch = '',
  initialTab = 'all',
  wishlistIds,
  onBackHome,
  onSelectProduct,
  onToggleWishlist,
  onQuickAdd,
}: ShopSearchViewProps) {
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [activeTab, setActiveTab] = useState<ShopTab>(initialTab);
  const [selectedPriceBands, setSelectedPriceBands] = useState<PriceBand[]>([]);
  const [selectedColorHex, setSelectedColorHex] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'popularity' | 'price-asc' | 'price-desc'>('popularity');

  const tabs: Array<{ id: ShopTab; label: string }> = [
    { id: 'all', label: lang === 'en' ? 'All' : 'الكل' },
    { id: 'men', label: lang === 'en' ? 'Men' : 'رجالي' },
    { id: 'women', label: lang === 'en' ? 'Women' : 'نسائي' },
    { id: 'jackets', label: lang === 'en' ? 'Jackets' : 'جواكيت' },
    { id: 't-shirts', label: lang === 'en' ? 'T-Shirts' : 'تيشيرتات' },
    { id: 'hoodies', label: lang === 'en' ? 'Hoodies' : 'هوديز' },
    { id: 'pants', label: lang === 'en' ? 'Pants' : 'بناطيل' },
  ];

  const colorFilters = [
    { label: 'Emerald', hex: '#5D7052' },
    { label: 'Black', hex: '#141416' },
    { label: 'Cream', hex: '#E6DEC8' },
    { label: 'Sand', hex: '#C8A887' },
    { label: 'Slate', hex: '#52525B' },
  ];

  const countForTab = (tab: ShopTab) =>
    products.filter((p) => {
      if (tab === 'all') return true;
      if (tab === 'men') return p.audience === 'men' || p.audience === 'unisex';
      if (tab === 'women') return p.audience === 'women' || p.audience === 'unisex';
      if (tab === 'jackets') return p.category === 'outerwear';
      if (tab === 't-shirts') return p.category === 'tees';
      if (tab === 'hoodies') return p.category === 'hoodies';
      if (tab === 'pants') return p.category === 'pants';
      return true;
    }).length;

  const togglePriceBand = (band: PriceBand) => {
    setSelectedPriceBands((prev) => (prev.includes(band) ? [] : [band]));
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      // Tab filter
      if (activeTab === 'men' && p.audience !== 'men' && p.audience !== 'unisex') return false;
      if (activeTab === 'women' && p.audience !== 'women' && p.audience !== 'unisex') return false;
      if (activeTab === 'jackets' && p.category !== 'outerwear') return false;
      if (activeTab === 't-shirts' && p.category !== 'tees') return false;
      if (activeTab === 'hoodies' && p.category !== 'hoodies') return false;
      if (activeTab === 'pants' && p.category !== 'pants') return false;

      // Price filter
      if (selectedPriceBands.length > 0) {
        const matchesBand = selectedPriceBands.some((band) => {
          if (band === '0-500') return p.priceEgp <= 500;
          if (band === '500-1000') return p.priceEgp > 500 && p.priceEgp <= 1000;
          return p.priceEgp > 1000;
        });
        if (!matchesBand) return false;
      }

      // Color filter
      if (selectedColorHex) {
        const hasColor = p.colors?.some(
          (c) => c.hex.toLowerCase() === selectedColorHex.toLowerCase()
        );
        if (!hasColor) return false;
      }

      // Search query
      if (q) {
        const match =
          p.name.en.toLowerCase().includes(q) ||
          p.name.ar.toLowerCase().includes(q) ||
          p.material.en.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.colorName.en.toLowerCase().includes(q);
        if (!match) return false;
      }

      return true;
    });

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.priceEgp - b.priceEgp);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.priceEgp - a.priceEgp);
    return [...list].sort((a, b) => (b.reviewsCount || 0) - (a.reviewsCount || 0));
  }, [products, activeTab, selectedPriceBands, selectedColorHex, searchQuery, sortBy]);

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-8 pt-4 pb-16">
      {/* Dark Editorial Shop Banner matching Image 9 */}
      <div className="relative rounded-2xl overflow-hidden min-h-[170px] sm:min-h-[200px] bg-[#111114] border border-stone-200/80 dark:border-zinc-800/80 flex items-center">
        <img
          src="./src/assets/images/product_utility_jacket_1796321205983.jpg"
          alt="jorero collection"
          referrerPolicy="no-referrer"
          className="absolute right-0 top-0 h-full w-2/3 object-cover opacity-55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#09090B] via-[#09090B]/85 to-transparent"
        />
        <div className="relative z-10 px-8 sm:px-12 py-8">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            {lang === 'en' ? 'Shop' : 'تسوق'}
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-zinc-300">
            {lang === 'en' ? 'Explore our latest collection' : 'اكتشف أحدث تشكيلتنا'}
          </p>
        </div>
      </div>

      {/* Breadcrumb & Search Bar */}
      <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <button
            type="button"
            onClick={onBackHome}
            className="hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
          >
            {lang === 'en' ? 'Home' : 'الرئيسية'}
          </button>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-zinc-900 dark:text-zinc-100 font-medium">
            {lang === 'en' ? 'Shop' : 'تسوق'}
          </span>
        </div>

        <div className="flex items-center h-10 px-3.5 rounded-xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800 w-full sm:w-80">
          <Search className="w-4 h-4 text-zinc-400 mr-2.5 shrink-0" />
          <input
            type="text"
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              lang === 'en' ? 'Search items, jackets, hoodies...' : 'ابحث عن قطعة أو لون...'
            }
            className="flex-1 bg-transparent text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Category Filter Strip + Sort matching Image 9 */}
      <div className="mt-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-stone-200 dark:border-zinc-800">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#C8A887] border-[#C8A887] text-zinc-950 font-semibold'
                    : 'border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#121215] text-zinc-700 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-600'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <select
          aria-label="Sort products"
          value={sortBy}
          onChange={(e) =>
            setSortBy(e.target.value as 'popularity' | 'price-asc' | 'price-desc')
          }
          className="h-9 px-3.5 rounded-xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800 text-xs font-medium text-zinc-800 dark:text-zinc-200 self-end lg:self-auto cursor-pointer"
        >
          <option value="popularity">
            {lang === 'en' ? 'Sort by: Popularity' : 'الترتيب: الأكثر رواجاً'}
          </option>
          <option value="price-asc">
            {lang === 'en' ? 'Price: Low to High' : 'السعر: الأقل للأعلى'}
          </option>
          <option value="price-desc">
            {lang === 'en' ? 'Price: High to Low' : 'السعر: الأعلى للأقل'}
          </option>
        </select>
      </div>

      {/* Left Sidebar Filters + Right 3-Column Product Grid matching Image 9 */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside className="lg:col-span-3 rounded-2xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800/80 p-5 space-y-6">
          {/* Categories */}
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50 mb-3">
              {lang === 'en' ? 'Categories' : 'الفئات'}
            </h2>
            <ul className="space-y-2">
              {tabs.slice(1).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <li key={tab.id}>
                    <button
                      type="button"
                      onClick={() => setActiveTab(active ? 'all' : tab.id)}
                      className={`w-full flex items-center justify-between text-xs py-1 transition-colors cursor-pointer ${
                        active
                          ? 'text-[#9A7148] dark:text-[#C8A887] font-semibold'
                          : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span className="tabular-nums">({countForTab(tab.id)})</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Price Range */}
          <div className="pt-4 border-t border-stone-200 dark:border-zinc-800">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50 mb-3">
              {lang === 'en' ? 'Price Range' : 'نطاق السعر'}
            </h2>
            <div className="space-y-2.5 text-xs text-zinc-600 dark:text-zinc-300">
              {(
                [
                  { id: '0-500', label: '0 - 500 EGP' },
                  { id: '500-1000', label: '500 - 1000 EGP' },
                  { id: '1000+', label: '1000+ EGP' },
                ] as const
              ).map((band) => (
                <label key={band.id} className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="radio"
                    name="shop-price-band"
                    checked={selectedPriceBands.includes(band.id)}
                    onChange={() => togglePriceBand(band.id)}
                    onClick={() => {
                      if (selectedPriceBands.includes(band.id)) setSelectedPriceBands([]);
                    }}
                    className="accent-[#C8A887]"
                  />
                  <span className="tabular-nums">{band.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Color Swatches */}
          <div className="pt-4 border-t border-stone-200 dark:border-zinc-800">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                {lang === 'en' ? 'Color' : 'اللون'}
              </h2>
              {selectedColorHex && (
                <button
                  type="button"
                  onClick={() => setSelectedColorHex(null)}
                  className="text-[11px] text-[#9A7148] dark:text-[#C8A887] hover:underline cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
            <div className="flex items-center gap-2.5">
              {colorFilters.map((c) => {
                const active = selectedColorHex === c.hex;
                return (
                  <button
                    key={c.hex}
                    type="button"
                    aria-label={c.label}
                    onClick={() => setSelectedColorHex(active ? null : c.hex)}
                    className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                      active
                        ? 'border-[#C8A887] scale-110'
                        : 'border-stone-300 dark:border-zinc-700'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                );
              })}
            </div>
          </div>
        </aside>

        {/* 3-Column Product Grid */}
        <div className="lg:col-span-9">
          {filteredProducts.length === 0 ? (
            <div className="py-16 px-6 rounded-2xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800 text-center space-y-3">
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                {lang === 'en'
                  ? 'No garments match these filters.'
                  : 'لا توجد منتجات تطابق هذه الفلاتر.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('all');
                  setSelectedPriceBands([]);
                  setSelectedColorHex(null);
                  setSearchQuery('');
                }}
                className="px-4 py-2 rounded-xl bg-[#C8A887] text-zinc-950 text-xs font-semibold cursor-pointer"
              >
                {lang === 'en' ? 'Clear Filters' : 'إعادة تعيين'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredProducts.map((product) => {
                const isSaved = wishlistIds.includes(product.id);
                return (
                  <article
                    key={product.id}
                    className="group rounded-2xl bg-white dark:bg-[#121215] border border-stone-200/90 dark:border-zinc-800/80 overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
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

                      {product.discountPercent ? (
                        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#D1B08E] text-zinc-950 text-xs font-bold tabular-nums">
                          -{product.discountPercent}%
                        </span>
                      ) : null}
                      {typeof product.stock === 'number' && product.stock <= 0 && (
                        <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full bg-black/75 text-white text-[11px] font-semibold">
                          {lang === 'en' ? 'Out of stock' : 'نفدت الكمية'}
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => onToggleWishlist(product.id)}
                        aria-label="Toggle wishlist"
                        className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 border border-white/15 text-white flex items-center justify-center cursor-pointer"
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

                    <div className="p-4 flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 hover:text-[#9A7148] dark:hover:text-[#C8A887] truncate block text-left cursor-pointer"
                        >
                          {product.name[lang]}
                        </button>
                        <p className="mt-1 text-sm font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                          {formatEgp(product.priceEgp, lang)}
                          {product.originalPriceEgp && product.originalPriceEgp > product.priceEgp ? (
                            <span className="ms-2 text-xs font-normal text-zinc-400 line-through">
                              {formatEgp(product.originalPriceEgp, lang)}
                            </span>
                          ) : null}
                        </p>
                        <div className="mt-1.5 flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-[#C8A887] text-[#C8A887]" />
                          <span className="font-medium text-zinc-700 dark:text-zinc-300">
                            {product.rating.toFixed(1)}
                          </span>
                          <span>({product.reviewsCount})</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onQuickAdd(product, 'M')}
                        disabled={typeof product.stock === 'number' && product.stock <= 0}
                        aria-label={`Quick add ${product.name[lang]}`}
                        className="w-10 h-10 rounded-xl disabled:opacity-40 disabled:cursor-not-allowed border border-stone-200 dark:border-zinc-700 hover:border-[#C8A887] hover:bg-[#C8A887]/15 flex items-center justify-center text-zinc-700 dark:text-zinc-200 shrink-0 cursor-pointer transition-colors"
                      >
                        <ShoppingBag className="w-4 h-4" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
