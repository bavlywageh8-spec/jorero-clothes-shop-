import { ChevronRight, Eye, Heart, Search, ShoppingBag, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { formatEgp } from '../data/catalog';
import { colorsOf, isSoldOut } from '../lib/productExtras';
import { GarmentSize, Language, Product } from '../types';

export type ShopCollection = 'all' | 'new' | 'best';
type ShopTab = 'all' | 'men' | 'women' | 'jackets' | 't-shirts' | 'hoodies' | 'pants';
type PriceBand = '0-500' | '500-1000' | '1000+';
type SortKey = 'popularity' | 'best' | 'az' | 'za' | 'price-asc' | 'price-desc' | 'newest';

interface ShopSearchViewProps {
  lang: Language;
  products: Product[];
  initialSearch?: string;
  initialTab?: ShopTab;
  /** 'new' and 'best' show the New Arrivals / Best Sellers pages. */
  collection?: ShopCollection;
  wishlistIds: string[];
  onBackHome: () => void;
  onSelectProduct: (product: Product) => void;
  onToggleWishlist: (id: string) => void;
  onQuickAdd: (product: Product, size: GarmentSize) => void;
  onQuickView?: (product: Product) => void;
}

const COLUMN_CHOICES = [2, 3, 4, 5, 6] as const;

/** Little grid icon for the column switcher */
function ColumnsIcon({ count }: { count: number }) {
  return (
    <span className="flex gap-[2px]" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <span key={i} className="block w-[5px] h-4 rounded-[1px] bg-current" />
      ))}
    </span>
  );
}

export function ShopSearchView({
  lang,
  products,
  initialSearch = '',
  initialTab = 'all',
  collection = 'all',
  wishlistIds,
  onBackHome,
  onSelectProduct,
  onToggleWishlist,
  onQuickAdd,
  onQuickView,
}: ShopSearchViewProps) {
  const t = (en: string, ar: string) => (lang === 'en' ? en : ar);

  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [activeTab, setActiveTab] = useState<ShopTab>(initialTab);
  const [selectedPriceBands, setSelectedPriceBands] = useState<PriceBand[]>([]);
  const [selectedColorHex, setSelectedColorHex] = useState<string | null>(null);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>(collection === 'best' ? 'best' : 'popularity');
  const [columns, setColumns] = useState<number>(4);
  const [page, setPage] = useState(1);

  // Filter drawer (slides in from the side, like the reference store)
  const [drawerRendered, setDrawerRendered] = useState(false);
  const [drawerShown, setDrawerShown] = useState(false);
  const openDrawer = () => {
    setDrawerRendered(true);
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => setDrawerShown(true)));
  };
  const closeDrawer = () => {
    setDrawerShown(false);
    window.setTimeout(() => setDrawerRendered(false), 260);
  };
  useEffect(() => {
    if (!drawerRendered) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [drawerRendered]);

  const tabs: Array<{ id: ShopTab; label: string }> = [
    { id: 'all', label: t('All', 'الكل') },
    { id: 'men', label: t('Men', 'رجالي') },
    { id: 'women', label: t('Women', 'نسائي') },
    { id: 'jackets', label: t('Jackets', 'جواكيت') },
    { id: 't-shirts', label: t('T-Shirts', 'تيشيرتات') },
    { id: 'hoodies', label: t('Hoodies', 'هوديز') },
    { id: 'pants', label: t('Pants', 'بناطيل') },
  ];

  const colorFilters = [
    { label: 'Emerald', hex: '#5D7052' },
    { label: 'Black', hex: '#141416' },
    { label: 'Cream', hex: '#E6DEC8' },
    { label: 'Sand', hex: '#C8A887' },
    { label: 'Slate', hex: '#52525B' },
  ];

  const inCollection = useMemo(
    () =>
      products.filter((p) => {
        if (collection === 'new') return p.isNewArrival;
        if (collection === 'best') return Boolean(p.isBestSeller);
        return true;
      }),
    [products, collection]
  );

  const matchesTab = (p: Product, tab: ShopTab) => {
    if (tab === 'men') return p.audience === 'men' || p.audience === 'unisex';
    if (tab === 'women') return p.audience === 'women' || p.audience === 'unisex';
    if (tab === 'jackets') return p.category === 'outerwear';
    if (tab === 't-shirts') return p.category === 'tees';
    if (tab === 'hoodies') return p.category === 'hoodies';
    if (tab === 'pants') return p.category === 'pants';
    return true;
  };
  const countForTab = (tab: ShopTab) => inCollection.filter((p) => matchesTab(p, tab)).length;

  const togglePriceBand = (band: PriceBand) =>
    setSelectedPriceBands((prev) => (prev.includes(band) ? [] : [band]));

  const activeFilterCount =
    (activeTab !== 'all' ? 1 : 0) +
    selectedPriceBands.length +
    (selectedColorHex ? 1 : 0) +
    (inStockOnly ? 1 : 0);

  const clearFilters = () => {
    setActiveTab('all');
    setSelectedPriceBands([]);
    setSelectedColorHex(null);
    setInStockOnly(false);
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = inCollection.filter((p) => {
      if (!matchesTab(p, activeTab)) return false;
      if (inStockOnly && isSoldOut(p)) return false;
      if (selectedPriceBands.length > 0) {
        const ok = selectedPriceBands.some((band) => {
          if (band === '0-500') return p.priceEgp <= 500;
          if (band === '500-1000') return p.priceEgp > 500 && p.priceEgp <= 1000;
          return p.priceEgp > 1000;
        });
        if (!ok) return false;
      }
      if (selectedColorHex) {
        const has = p.colors?.some((c) => c.hex.toLowerCase() === selectedColorHex.toLowerCase());
        if (!has) return false;
      }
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

    const byReviews = (a: Product, b: Product) => (b.reviewsCount || 0) - (a.reviewsCount || 0);
    switch (sortBy) {
      case 'price-asc':
        return [...list].sort((a, b) => a.priceEgp - b.priceEgp);
      case 'price-desc':
        return [...list].sort((a, b) => b.priceEgp - a.priceEgp);
      case 'az':
        return [...list].sort((a, b) => a.name[lang].localeCompare(b.name[lang]));
      case 'za':
        return [...list].sort((a, b) => b.name[lang].localeCompare(a.name[lang]));
      case 'newest':
        return [...list].reverse();
      case 'best':
        return [...list].sort(
          (a, b) => Number(Boolean(b.isBestSeller)) - Number(Boolean(a.isBestSeller)) || byReviews(a, b)
        );
      default:
        return [...list].sort(byReviews);
    }
  }, [inCollection, activeTab, selectedPriceBands, selectedColorHex, inStockOnly, searchQuery, sortBy, lang]);

  const pageSize = Math.max(12, columns * 4);
  const pageCount = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  useEffect(
    () => setPage(1),
    [activeTab, selectedPriceBands, selectedColorHex, inStockOnly, searchQuery, sortBy, collection, columns]
  );
  const pageItems = filteredProducts.slice((page - 1) * pageSize, page * pageSize);

  const title =
    collection === 'new'
      ? t('New Arrivals', 'وصل حديثاً')
      : collection === 'best'
      ? t('Best Sellers', 'الأكثر مبيعاً')
      : t('Shop', 'تسوق');
  const subtitle =
    collection === 'all'
      ? t('Explore our latest collection', 'اكتشف أحدث تشكيلتنا')
      : t(`${filteredProducts.length} pieces`, `${filteredProducts.length} قطعة`);

  const gridCols: Record<number, string> = {
    2: 'md:grid-cols-2',
    3: 'md:grid-cols-3',
    4: 'md:grid-cols-3 lg:grid-cols-4',
    5: 'md:grid-cols-3 lg:grid-cols-5',
    6: 'md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6',
  };

  const sortOptions: Array<{ id: SortKey; label: string }> = [
    { id: 'popularity', label: t('Popularity', 'الأكثر شعبية') },
    { id: 'best', label: t('Best selling', 'الأكثر مبيعاً') },
    { id: 'az', label: t('Alphabetically, A-Z', 'أبجدياً، أ-ي') },
    { id: 'za', label: t('Alphabetically, Z-A', 'أبجدياً، ي-أ') },
    { id: 'price-asc', label: t('Price, low to high', 'السعر، الأقل أولاً') },
    { id: 'price-desc', label: t('Price, high to low', 'السعر، الأعلى أولاً') },
    { id: 'newest', label: t('Date, new to old', 'التاريخ، الأحدث أولاً') },
  ];

  const sectionTitle = 'text-sm font-bold text-zinc-900 dark:text-zinc-50 mb-3';

  return (
    <div className="max-w-[1500px] mx-auto px-4 sm:px-8 pt-4 pb-16">
      {/* Banner */}
      <div className="relative rounded-2xl overflow-hidden min-h-[150px] sm:min-h-[200px] bg-[#111114] border border-stone-200/80 dark:border-zinc-800/80 flex items-center">
        <img
          src="./src/assets/images/product_utility_jacket_1796321205983.jpg"
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute end-0 top-0 h-full w-2/3 object-cover opacity-55"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r rtl:bg-gradient-to-l from-[#09090B] via-[#09090B]/85 to-transparent" />
        <div className="relative z-10 px-8 sm:px-12 py-8">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">{title}</h1>
          <p className="mt-1.5 text-sm sm:text-base text-zinc-300">{subtitle}</p>
        </div>
      </div>

      {/* Breadcrumb & search */}
      <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <button type="button" onClick={onBackHome} className="hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer">
            {t('Home', 'الرئيسية')}
          </button>
          <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
          <span className="text-zinc-900 dark:text-zinc-100 font-medium">{title}</span>
        </div>
        <label className="relative w-full sm:w-80">
          <Search className="absolute start-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('Search items, jackets, hoodies...', 'ابحث عن قطع، جواكيت، هوديز...')}
            className="w-full h-11 ps-10 pe-4 rounded-xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8A887]"
          />
        </label>
      </div>

      {/* Toolbar: Filter on the left, columns in the middle, sort on the right */}
      <div className="mt-6 flex items-center justify-between gap-3 py-3">
        <button
          type="button"
          onClick={openDrawer}
          aria-haspopup="dialog"
          className="inline-flex items-center gap-2 h-10 pe-3 text-sm font-medium text-zinc-900 dark:text-zinc-100 hover:text-[#9A7148] dark:hover:text-[#C8A887] cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>{t('Filter', 'تصفية')}</span>
          {activeFilterCount > 0 && (
            <span className="min-w-5 h-5 px-1.5 rounded-full bg-[#C8A887] text-zinc-950 text-[11px] font-bold inline-flex items-center justify-center tabular-nums">
              {activeFilterCount}
            </span>
          )}
        </button>

        <div className="hidden md:flex items-center gap-2" role="group" aria-label="Columns">
          {COLUMN_CHOICES.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setColumns(n)}
              aria-label={`${n} columns`}
              aria-pressed={columns === n}
              className={`h-9 px-2.5 rounded-sm border flex items-center cursor-pointer ${
                columns === n
                  ? 'border-zinc-900 dark:border-zinc-200 text-zinc-900 dark:text-zinc-100'
                  : 'border-transparent text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'
              }`}
            >
              <ColumnsIcon count={n} />
            </button>
          ))}
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortKey)}
          aria-label={t('Sort by', 'ترتيب حسب')}
          className="h-11 min-w-[170px] rounded-md bg-white dark:bg-[#121215] border border-stone-300 dark:border-zinc-700 px-3 text-sm dark:[color-scheme:dark]"
        >
          {sortOptions.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      {/* Product grid (full width) */}
      <div className="mt-4">
        {pageItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 dark:border-zinc-700 py-16 text-center text-sm text-zinc-500">
            {collection === 'new'
              ? t('No new arrivals right now. Check back soon.', 'لا توجد وصولات جديدة الآن. عد قريباً.')
              : collection === 'best'
              ? t('Best sellers will appear here soon.', 'ستظهر الأكثر مبيعاً هنا قريباً.')
              : t('No products match your filters.', 'لا توجد منتجات مطابقة.')}
          </div>
        ) : (
          <div className={`grid grid-cols-2 ${gridCols[columns] || gridCols[4]} gap-x-4 gap-y-9`}>
            {pageItems.map((product) => {
              const soldOut = isSoldOut(product);
              const colors = colorsOf(product);
              const saved = wishlistIds.includes(product.id);
              const discount =
                product.discountPercent ??
                (product.originalPriceEgp && product.originalPriceEgp > product.priceEgp
                  ? Math.round((1 - product.priceEgp / product.originalPriceEgp) * 100)
                  : 0);
              const quickSize = (product.sizes.includes('M') ? 'M' : product.sizes[0]) as GarmentSize;
              return (
                <article key={product.id} className="group relative">
                  <div className="relative aspect-[3/4] rounded-md overflow-hidden bg-[#1C1C20] border border-stone-200 dark:border-zinc-800">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      aria-label={product.name[lang]}
                      className="absolute inset-0 cursor-pointer"
                    >
                      <img
                        src={product.image}
                        alt={product.name[lang]}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </button>

                    {discount > 0 && (
                      <span className="absolute top-2.5 end-2.5 px-2.5 py-1 rounded-sm bg-[#D1B08E] text-zinc-950 text-xs font-bold tabular-nums pointer-events-none">
                        -{discount}%
                      </span>
                    )}
                    {soldOut && (
                      <span className="absolute top-2.5 end-2.5 mt-8 px-2 py-0.5 rounded-sm bg-zinc-500/90 text-white text-[11px] font-semibold pointer-events-none">
                        {t('Sold out', 'نفدت الكمية')}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => onToggleWishlist(product.id)}
                      aria-label="Toggle wishlist"
                      className="absolute top-2.5 start-2.5 w-8 h-8 rounded-full bg-black/50 hover:bg-black/75 flex items-center justify-center cursor-pointer md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
                    >
                      <Heart className={`w-4 h-4 ${saved ? 'fill-[#C8A887] text-[#C8A887]' : 'text-white'}`} />
                    </button>

                    {/* On hover: Quick view + add to cart (desktop), like the reference store */}
                    <div className="hidden md:flex absolute inset-0 flex-col items-center justify-center gap-2.5 bg-black/35 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity pointer-events-none group-hover:pointer-events-auto">
                      {onQuickView && (
                        <button
                          type="button"
                          onClick={() => onQuickView(product)}
                          className="w-[72%] h-11 rounded-md bg-white text-zinc-900 text-sm font-semibold inline-flex items-center justify-center gap-2 shadow cursor-pointer hover:bg-zinc-100"
                        >
                          <Eye className="w-4 h-4" />
                          {t('Quick view', 'نظرة سريعة')}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onQuickAdd(product, quickSize)}
                        disabled={soldOut}
                        aria-label={`${t('Add to cart', 'أضف إلى السلة')}: ${product.name[lang]}`}
                        className="w-[72%] h-11 rounded-md bg-zinc-900 text-white inline-flex items-center justify-center shadow cursor-pointer hover:bg-black disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <ShoppingBag className="w-[18px] h-[18px]" />
                      </button>
                      <span className="absolute bottom-3 inset-x-0 text-center text-xs font-medium text-white/95 pointer-events-none">
                        {product.sizes.join(', ')}
                      </span>
                    </div>

                    {/* Phones have no hover, so the cart button stays visible */}
                    <button
                      type="button"
                      onClick={() => onQuickAdd(product, quickSize)}
                      disabled={soldOut}
                      aria-label={`${t('Add to cart', 'أضف إلى السلة')}: ${product.name[lang]}`}
                      className="md:hidden absolute bottom-2.5 end-2.5 w-10 h-10 rounded-full bg-zinc-900/90 text-white flex items-center justify-center shadow cursor-pointer disabled:opacity-40"
                    >
                      <ShoppingBag className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-3">
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-900 dark:text-zinc-100 line-clamp-2">
                      {product.name[lang]}
                    </h3>
                    <p className="mt-1 text-sm tabular-nums">
                      {product.originalPriceEgp && product.originalPriceEgp > product.priceEgp ? (
                        <span className="me-2 text-zinc-400 line-through">
                          {formatEgp(product.originalPriceEgp, lang)}
                        </span>
                      ) : null}
                      <span className="font-semibold text-[#9A7148] dark:text-[#DFC3A6]">
                        {formatEgp(product.priceEgp, lang)}
                      </span>
                    </p>
                    {colors.length > 1 && (
                      <div className="mt-2 flex items-center gap-1.5">
                        {colors.slice(0, 6).map((c) => (
                          <span
                            key={c.hex + c.name.en}
                            title={c.name[lang]}
                            className="w-4 h-4 rounded-full border border-stone-300 dark:border-zinc-600"
                            style={{ backgroundColor: c.hex }}
                          />
                        ))}
                        {colors.length > 6 && <span className="text-[11px] text-zinc-500">+{colors.length - 6}</span>}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {pageCount > 1 && (
          <nav aria-label="Pages" className="mt-10 flex items-center justify-center gap-4 text-sm">
            {Array.from({ length: pageCount }).map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setPage(i + 1);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                aria-current={page === i + 1 ? 'page' : undefined}
                className={`w-9 h-9 rounded-md tabular-nums cursor-pointer ${
                  page === i + 1
                    ? 'bg-zinc-900 dark:bg-[#C8A887] text-white dark:text-zinc-950 font-semibold'
                    : 'text-zinc-600 dark:text-zinc-300 hover:bg-stone-200/60 dark:hover:bg-zinc-800'
                }`}
              >
                {i + 1}
              </button>
            ))}
            {page < pageCount && (
              <button
                type="button"
                onClick={() => {
                  setPage((p) => p + 1);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="font-semibold text-[#9A7148] dark:text-[#C8A887] cursor-pointer"
              >
                {t('Next', 'التالي')}
              </button>
            )}
          </nav>
        )}
      </div>

      {/* Filter drawer */}
      {drawerRendered && (
        <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={t('Filter', 'تصفية')}>
          <div
            onClick={closeDrawer}
            className={`absolute inset-0 bg-black/55 transition-opacity duration-250 ${drawerShown ? 'opacity-100' : 'opacity-0'}`}
          />
          <aside
            className={`absolute inset-y-0 start-0 w-[330px] max-w-[88vw] bg-white dark:bg-[#0F0F12] border-e border-stone-200 dark:border-zinc-800 shadow-2xl flex flex-col transition-transform duration-250 ease-out ${
              drawerShown ? 'translate-x-0' : '-translate-x-full rtl:translate-x-full'
            }`}
          >
            <div className="flex items-center justify-between px-6 h-16 border-b border-stone-200 dark:border-zinc-800 shrink-0">
              <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-50">{t('Filter', 'تصفية')}</h2>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label={t('Close filter', 'إغلاق التصفية')}
                className="w-9 h-9 rounded-full hover:bg-stone-100 dark:hover:bg-zinc-800 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-7">
              <div>
                <h3 className={sectionTitle}>{t('Categories', 'التصنيفات')}</h3>
                <ul className="space-y-2.5 text-sm">
                  {tabs.map((tab) => (
                    <li key={tab.id}>
                      <button
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        aria-pressed={activeTab === tab.id}
                        className={`w-full flex items-center justify-between cursor-pointer ${
                          activeTab === tab.id
                            ? 'text-[#9A7148] dark:text-[#C8A887] font-semibold'
                            : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                        }`}
                      >
                        <span>{tab.label}</span>
                        <span className="tabular-nums text-xs">({tab.id === 'all' ? inCollection.length : countForTab(tab.id)})</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-6 border-t border-stone-200 dark:border-zinc-800">
                <h3 className={sectionTitle}>{t('Availability', 'التوفر')}</h3>
                <label className="flex items-center gap-2.5 text-sm text-zinc-600 dark:text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => setInStockOnly(e.target.checked)}
                    className="accent-[#C8A887] w-4 h-4"
                  />
                  <span>{t('In stock only', 'المتوفر فقط')}</span>
                </label>
              </div>

              <div className="pt-6 border-t border-stone-200 dark:border-zinc-800">
                <h3 className={sectionTitle}>{t('Price Range', 'نطاق السعر')}</h3>
                <div className="space-y-2.5 text-sm text-zinc-600 dark:text-zinc-400">
                  {(
                    [
                      { id: '0-500', label: '0 - 500 EGP' },
                      { id: '500-1000', label: '500 - 1000 EGP' },
                      { id: '1000+', label: '1000+ EGP' },
                    ] as Array<{ id: PriceBand; label: string }>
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
                      <span>{band.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="pt-6 border-t border-stone-200 dark:border-zinc-800">
                <h3 className={sectionTitle}>{t('Color', 'اللون')}</h3>
                <div className="flex items-center gap-3">
                  {colorFilters.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      aria-label={c.label}
                      aria-pressed={selectedColorHex === c.hex}
                      onClick={() => setSelectedColorHex((cur) => (cur === c.hex ? null : c.hex))}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                        selectedColorHex === c.hex ? 'border-[#C8A887] scale-110' : 'border-stone-300 dark:border-zinc-700'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-stone-200 dark:border-zinc-800 flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={clearFilters}
                disabled={activeFilterCount === 0}
                className="px-4 h-11 rounded-md border border-stone-300 dark:border-zinc-700 text-sm font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {t('Clear all', 'مسح الكل')}
              </button>
              <button
                type="button"
                onClick={closeDrawer}
                className="flex-1 h-11 rounded-md bg-zinc-900 dark:bg-[#D1B08E] text-white dark:text-zinc-950 text-sm font-semibold cursor-pointer"
              >
                {t(`View ${filteredProducts.length} products`, `عرض ${filteredProducts.length} منتج`)}
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
