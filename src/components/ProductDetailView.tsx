import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { formatEgp, UI_COPY } from '../data/catalog';
import {
  colorsOf,
  galleryFor,
  getRecentlyViewed,
  isSoldOut,
  layoutOf,
  pushRecentlyViewed,
} from '../lib/productExtras';
import { GarmentSize, Language, OrderReview, Product } from '../types';
import { ProductCarousel } from './ProductCarousel';
import { SizeGuide } from './SizeGuide';

interface ProductDetailViewProps {
  product: Product;
  products: Product[];
  lang: Language;
  isSaved: boolean;
  reviews?: OrderReview[];
  onBackHome: () => void;
  onBackToShop: () => void;
  onToggleWishlist: (id: string) => void;
  onAddToCart: (product: Product, size: GarmentSize, quantity: number, colorLabel?: string) => void;
  onSelectProduct: (product: Product) => void;
  onQuickView?: (product: Product) => void;
  onOpenSupport?: () => void;
}

type InfoTab = 'description' | 'additional' | 'reviews';

export function ProductDetailView({
  product: listProduct,
  products,
  lang,
  isSaved,
  reviews = [],
  onBackHome,
  onBackToShop,
  onToggleWishlist,
  onAddToCart,
  onSelectProduct,
  onQuickView,
  onOpenSupport,
}: ProductDetailViewProps) {
  const t = (en: string, ar: string) => (lang === 'en' ? en : ar);
  const copy = UI_COPY[lang];

  // The product list does not carry every photo. Load the full details when a server exists.
  const [fullProduct, setFullProduct] = useState<Product | null>(null);
  useEffect(() => {
    setFullProduct(null);
    pushRecentlyViewed(listProduct.id);
    let alive = true;
    fetch(`/api/products/${encodeURIComponent(listProduct.id)}`)
      .then(async (res) => {
        if (!res.ok || !(res.headers.get('content-type') || '').includes('application/json')) return;
        const data = await res.json();
        if (alive && data?.product) setFullProduct({ ...listProduct, ...data.product });
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [listProduct.id]);
  const product = fullProduct && fullProduct.id === listProduct.id ? fullProduct : listProduct;

  const layout = layoutOf(product);
  const colors = colorsOf(product);
  const soldOut = isSoldOut(product);

  const [size, setSize] = useState<string>(
    product.sizes.includes('M') ? 'M' : product.sizes[0] || 'M'
  );
  const [colorIdx, setColorIdx] = useState(0);
  const [imgIdx, setImgIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [tab, setTab] = useState<InfoTab>('description');
  const [openAcc, setOpenAcc] = useState<InfoTab | null>(null);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [lightbox, setLightbox] = useState(false);
  const [stickyVisible, setStickyVisible] = useState(false);
  const addRowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSize(product.sizes.includes('M') ? 'M' : product.sizes[0] || 'M');
    setColorIdx(0);
    setImgIdx(0);
    setQuantity(1);
    setTab('description');
    setOpenAcc(null);
    window.scrollTo({ top: 0 });
  }, [listProduct.id]);

  const gallery = useMemo(() => galleryFor(product, colorIdx), [product, colorIdx]);
  const mainImage = gallery[Math.min(imgIdx, gallery.length - 1)] || product.image;
  useEffect(() => setImgIdx(0), [colorIdx]);

  // Show the sticky bar once the main "Add to cart" row has scrolled away.
  useEffect(() => {
    const el = addRowRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      ([entry]) => setStickyVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0),
      { threshold: 0 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [product.id, soldOut]);

  const discount =
    product.discountPercent ??
    (product.originalPriceEgp && product.originalPriceEgp > product.priceEgp
      ? Math.round((1 - product.priceEgp / product.originalPriceEgp) * 100)
      : 0);

  const related = useMemo(() => {
    const others = products.filter((p) => p.id !== product.id);
    const same = others.filter((p) => p.category === product.category);
    return [...same, ...others.filter((p) => p.category !== product.category)].slice(0, 8);
  }, [products, product.id, product.category]);

  const recent = useMemo(
    () =>
      getRecentlyViewed()
        .filter((id) => id !== product.id)
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p))
        .slice(0, 8),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [products, product.id]
  );

  const categoryNames: Record<Product['category'], Record<Language, string>> = {
    hoodies: { en: 'Hoodies', ar: 'هوديز' },
    tees: { en: 'T-Shirts', ar: 'تيشيرتات' },
    outerwear: { en: 'Jackets', ar: 'جاكيتات' },
    pants: { en: 'Pants', ar: 'بناطيل' },
  };
  const categoryList = [
    categoryNames[product.category][lang],
    product.isNewArrival ? t('New Arrivals', 'وصل حديثاً') : null,
    product.isBestSeller ? t('Best Sellers', 'الأكثر مبيعاً') : null,
    product.isOffer ? t('Offers', 'العروض') : null,
  ].filter(Boolean) as string[];

  const addToCart = () =>
    onAddToCart(product, size as GarmentSize, quantity, colors[colorIdx]?.name[lang]);

  const goImage = (dir: 1 | -1) =>
    setImgIdx((i) => (i + dir + gallery.length) % gallery.length);

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setZoom({
      x: Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100)),
      y: Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100)),
    });
  };

  /* ---------- reusable blocks ---------- */

  const sizeBlock = (
    <div>
      <span className="block text-xs font-extrabold uppercase tracking-wider text-zinc-900 dark:text-zinc-100 mb-2.5">
        {copy.pdp.selectSize}: <span className="font-semibold">{size}</span>
      </span>
      <div className="flex flex-wrap gap-2.5">
        {product.sizes.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSize(s)}
            aria-pressed={size === s}
            className={`min-w-[44px] h-11 px-3 rounded-full text-sm font-semibold border transition-colors cursor-pointer ${
              size === s
                ? 'border-zinc-900 dark:border-[#C8A887] bg-zinc-900 dark:bg-[#C8A887] text-white dark:text-zinc-950'
                : 'border-stone-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:border-zinc-500'
            }`}
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );

  const colorBlock = (
    <div>
      <span className="block text-xs font-extrabold uppercase tracking-wider text-zinc-900 dark:text-zinc-100 mb-2.5">
        {copy.pdp.color}: <span className="font-semibold">{colors[colorIdx]?.name[lang]}</span>
      </span>
      <div className="flex flex-wrap items-center gap-3">
        {colors.map((c, idx) => (
          <button
            key={c.hex + idx}
            type="button"
            aria-label={c.name[lang]}
            title={c.name[lang]}
            onClick={() => setColorIdx(idx)}
            className={`w-8 h-8 rounded-full border-2 transition-transform cursor-pointer ${
              colorIdx === idx
                ? 'border-[#C8A887] ring-2 ring-[#C8A887]/40 scale-110'
                : 'border-stone-300 dark:border-zinc-700'
            }`}
            style={{ backgroundColor: c.hex }}
          />
        ))}
      </div>
    </div>
  );

  const qtyStepper = (
    <div className="flex items-center rounded-xl border border-stone-300 dark:border-zinc-700 h-12 px-1">
      <button
        type="button"
        aria-label="Decrease quantity"
        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
        className="w-9 h-10 flex items-center justify-center text-zinc-700 dark:text-zinc-300 cursor-pointer"
      >
        <Minus className="w-4 h-4" />
      </button>
      <span className="w-8 text-center text-sm font-semibold tabular-nums">{quantity}</span>
      <button
        type="button"
        aria-label="Increase quantity"
        onClick={() => setQuantity((q) => Math.min(10, q + 1))}
        className="w-9 h-10 flex items-center justify-center text-zinc-700 dark:text-zinc-300 cursor-pointer"
      >
        <Plus className="w-4 h-4" />
      </button>
    </div>
  );

  const descriptionBody = (
    <div className="space-y-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
      <p>{product.description[lang]}</p>
      <p className="text-xs text-zinc-500 dark:text-zinc-400">{product.fitNote[lang]}</p>
    </div>
  );
  const additionalBody = (
    <dl className="grid grid-cols-[120px_1fr] gap-y-2 text-sm text-zinc-600 dark:text-zinc-300">
      <dt className="text-zinc-500">{t('Material', 'الخامة')}</dt>
      <dd>{product.material[lang]}</dd>
      <dt className="text-zinc-500">{t('Sizes', 'المقاسات')}</dt>
      <dd>{product.sizes.join(', ')}</dd>
      <dt className="text-zinc-500">{t('Colors', 'الألوان')}</dt>
      <dd>{colors.map((c) => c.name[lang]).join(', ')}</dd>
      <dt className="text-zinc-500">{t('Fit', 'القصة')}</dt>
      <dd>{product.fitNote[lang]}</dd>
    </dl>
  );
  const reviewsBody =
    reviews.length === 0 ? (
      <p className="text-sm text-zinc-500">{t('No reviews yet.', 'لا توجد تقييمات بعد.')}</p>
    ) : (
      <div className="space-y-3">
        {reviews.slice(0, 5).map((rev) => (
          <div
            key={rev.id}
            className="p-4 rounded-xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800"
          >
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                {rev.reviewerName || t('Customer', 'عميل')}
              </span>
              <span className="inline-flex items-center gap-1 text-[#9A7148] dark:text-[#C8A887]">
                <Star className="w-3 h-3 fill-current" />
                {rev.stars}
              </span>
            </div>
            {rev.reviewText && (
              <p className="mt-1.5 text-sm text-zinc-700 dark:text-zinc-300">{rev.reviewText}</p>
            )}
          </div>
        ))}
      </div>
    );

  const infoTabs: Array<{ id: InfoTab; label: string; body: ReactNode }> = [
    { id: 'description', label: t('Description', 'الوصف'), body: descriptionBody },
    { id: 'additional', label: t('Additional Information', 'معلومات إضافية'), body: additionalBody },
    { id: 'reviews', label: t('Reviews', 'التقييمات'), body: reviewsBody },
  ];

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-8 pt-5 pb-36 md:pb-16">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
        <button type="button" onClick={onBackHome} className="hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer">
          {t('Home', 'الرئيسية')}
        </button>
        <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
        <button type="button" onClick={onBackToShop} className="hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer">
          {t('Shop', 'تسوق')}
        </button>
        <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
        <span className="text-zinc-900 dark:text-zinc-100 font-medium truncate">{product.name[lang]}</span>
      </nav>

      <div className="relative mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-start">
        {/* Gallery */}
        <div className="lg:col-span-6 flex flex-col-reverse sm:flex-row gap-3">
          <div className="flex sm:flex-col gap-2.5 overflow-x-auto sm:overflow-y-auto sm:max-h-[640px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {gallery.map((src, idx) => (
              <button
                key={src.slice(-40) + idx}
                type="button"
                onClick={() => setImgIdx(idx)}
                aria-label={`${product.name[lang]} ${idx + 1}`}
                className={`w-16 h-20 sm:w-[72px] sm:h-[92px] rounded-lg overflow-hidden bg-[#1C1C20] border-2 shrink-0 transition-opacity cursor-pointer ${
                  idx === imgIdx ? 'border-[#C8A887]' : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <img src={src} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>

          <div
            className="relative flex-1 aspect-[4/5] rounded-2xl overflow-hidden bg-[#1C1C20] border border-stone-200 dark:border-zinc-800 lg:cursor-crosshair"
            onMouseMove={onMove}
            onMouseLeave={() => setZoom(null)}
          >
            <img
              src={mainImage}
              alt={product.name[lang]}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            {zoom && (
              <span
                aria-hidden="true"
                className="hidden lg:block absolute border border-white/70 bg-white/15 pointer-events-none"
                style={{
                  width: '40%',
                  height: '40%',
                  left: `calc(${zoom.x}% - 20%)`,
                  top: `calc(${zoom.y}% - 20%)`,
                }}
              />
            )}
            {discount > 0 && (
              <span className="absolute top-4 start-4 px-2.5 py-1 rounded-md bg-[#D1B08E] text-zinc-950 text-xs font-bold tabular-nums">
                -{discount}%
              </span>
            )}
            {gallery.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous photo"
                  onClick={() => goImage(-1)}
                  className="absolute start-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 text-zinc-900 flex items-center justify-center shadow cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5 rtl:rotate-180" />
                </button>
                <button
                  type="button"
                  aria-label="Next photo"
                  onClick={() => goImage(1)}
                  className="absolute end-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 text-zinc-900 flex items-center justify-center shadow cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5 rtl:rotate-180" />
                </button>
              </>
            )}
            <button
              type="button"
              aria-label="Open photo full screen"
              onClick={() => setLightbox(true)}
              className="absolute bottom-3 end-3 w-9 h-9 rounded-full bg-white/90 text-zinc-900 flex items-center justify-center shadow cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Zoom pane (desktop hover) covers the info column like the reference */}
        {zoom && (
          <div
            aria-hidden="true"
            className="hidden lg:block absolute z-20 top-0 end-0 w-[calc(50%-1.5rem)] aspect-[4/5] rounded-2xl border border-stone-200 dark:border-zinc-700 shadow-2xl pointer-events-none"
            style={{
              backgroundImage: `url("${mainImage}")`,
              backgroundRepeat: 'no-repeat',
              backgroundSize: '250%',
              backgroundPosition: `${zoom.x}% ${zoom.y}%`,
            }}
          />
        )}

        {/* Info */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-zinc-900 dark:text-zinc-50">
              {product.name[lang]}
            </h1>
            <div className="mt-2 flex items-center gap-2 text-sm tabular-nums">
              <Star className="w-4 h-4 fill-[#C8A887] text-[#C8A887]" />
              <span className="font-semibold">{product.rating.toFixed(1)}</span>
              <span className="text-zinc-500">
                ({product.reviewsCount} {t('Reviews', 'تقييم')})
              </span>
            </div>
            <div className="mt-3 flex flex-wrap items-baseline gap-3 tabular-nums">
              {product.originalPriceEgp && product.originalPriceEgp > product.priceEgp && (
                <span className="text-lg text-zinc-400 line-through">
                  {formatEgp(product.originalPriceEgp, lang)}
                </span>
              )}
              <span className="text-2xl sm:text-3xl font-bold text-[#9A7148] dark:text-[#DFC3A6]">
                {formatEgp(product.priceEgp, lang)}
              </span>
              {product.originalPriceEgp && product.originalPriceEgp > product.priceEgp && (
                <span className="px-2 py-0.5 rounded-md bg-[#C8A887]/20 text-[#9A7148] dark:text-[#DFC3A6] text-xs font-bold">
                  {t('SAVE', 'وفر')} {formatEgp(product.originalPriceEgp - product.priceEgp, lang)}
                </span>
              )}
            </div>
          </div>

          {layout === 'suit' ? (
            <>
              {colorBlock}
              {sizeBlock}
            </>
          ) : (
            <>
              {sizeBlock}
              {colorBlock}
            </>
          )}

          <div ref={addRowRef} className="space-y-3">
            {soldOut ? (
              <div className="space-y-3">
                <button
                  type="button"
                  disabled
                  className="w-full sm:w-auto sm:min-w-[260px] h-12 rounded-xl bg-stone-200 dark:bg-zinc-800 text-zinc-500 font-bold text-sm tracking-wider uppercase cursor-not-allowed"
                >
                  {t('Out of stock', 'نفدت الكمية')}
                </button>
                {onOpenSupport && (
                  <button
                    type="button"
                    onClick={onOpenSupport}
                    className="block h-11 px-6 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-sm font-semibold cursor-pointer"
                  >
                    {t('Ask us about this item', 'اسألنا عن هذه القطعة')}
                  </button>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-3">
                {qtyStepper}
                <button
                  type="button"
                  onClick={addToCart}
                  className="flex-1 sm:flex-none sm:min-w-[220px] h-12 rounded-xl bg-[#D1B08E] hover:bg-[#C8A887] text-zinc-950 font-bold text-sm tracking-wider uppercase inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>{copy.pdp.addToBag}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleWishlist(product.id)}
                  aria-label={isSaved ? copy.pdp.savedWishlist : copy.pdp.saveWishlist}
                  className="w-12 h-12 rounded-full border border-stone-300 dark:border-zinc-700 flex items-center justify-center cursor-pointer hover:border-[#C8A887]"
                >
                  <Heart className={`w-5 h-5 ${isSaved ? 'fill-[#C8A887] text-[#C8A887]' : ''}`} />
                </button>
              </div>
            )}
          </div>

          <dl className="space-y-1.5 text-sm">
            {product.sku && (
              <div className="flex gap-2">
                <dt className="text-zinc-500">SKU:</dt>
                <dd className="text-zinc-900 dark:text-zinc-100">{product.sku}</dd>
              </div>
            )}
            <div className="flex gap-2">
              <dt className="text-zinc-500">{t('Availability', 'التوفر')}:</dt>
              <dd className="font-medium text-zinc-900 dark:text-zinc-100">
                {soldOut
                  ? t('Out of stock', 'غير متوفر')
                  : typeof product.stock === 'number' && product.stock <= 5
                  ? t(`Only ${product.stock} left`, `متبقي ${product.stock} فقط`)
                  : t('In Stock', 'متوفر')}
              </dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-zinc-500">{t('Categories', 'التصنيفات')}:</dt>
              <dd className="text-zinc-900 dark:text-zinc-100">{categoryList.join(', ')}</dd>
            </div>
            {product.tags && product.tags.length > 0 && (
              <div className="flex gap-2">
                <dt className="text-zinc-500">{t('Tags', 'الوسوم')}:</dt>
                <dd className="text-zinc-900 dark:text-zinc-100">{product.tags.join(', ')}</dd>
              </div>
            )}
          </dl>

          {/* Suits: collapsible sections. Other items: tabs. */}
          {layout === 'suit' ? (
            <div className="space-y-2 pt-2">
              {infoTabs.map((it) => {
                const open = openAcc === it.id;
                return (
                  <div key={it.id}>
                    <button
                      type="button"
                      onClick={() => setOpenAcc(open ? null : it.id)}
                      aria-expanded={open}
                      className="w-full flex items-stretch justify-between rounded-md bg-stone-100 dark:bg-[#141418] text-start cursor-pointer overflow-hidden"
                    >
                      <span className="px-4 py-3.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {it.label}
                      </span>
                      <span className="w-11 flex items-center justify-center bg-zinc-900 dark:bg-[#C8A887] text-white dark:text-zinc-950">
                        {open ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                      </span>
                    </button>
                    {open && <div className="px-2 py-4">{it.body}</div>}
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>
      </div>

      {layout === 'standard' && (
        <div className="mt-12 rounded-xl bg-stone-100/70 dark:bg-[#101013] px-4 sm:px-8 py-8">
          <div role="tablist" className="flex items-center justify-center gap-3 sm:gap-6 flex-wrap">
            {infoTabs.map((it) => (
              <button
                key={it.id}
                role="tab"
                aria-selected={tab === it.id}
                type="button"
                onClick={() => setTab(it.id)}
                className={`px-5 py-2 text-sm font-semibold cursor-pointer transition-colors ${
                  tab === it.id
                    ? 'border border-zinc-900 dark:border-zinc-200 text-zinc-900 dark:text-zinc-50'
                    : 'border border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                {it.label}
              </button>
            ))}
          </div>
          <div className="mt-6 max-w-3xl mx-auto">{infoTabs.find((x) => x.id === tab)?.body}</div>
        </div>
      )}

      {/* Trust strip */}
      <div className="mt-10 pt-8 border-t border-stone-200 dark:border-zinc-800 grid grid-cols-1 sm:grid-cols-3 gap-6">
        {[
          { icon: Truck, title: copy.trust.shippingTitle, sub: copy.trust.shippingSub },
          { icon: RotateCcw, title: copy.trust.returnsTitle, sub: copy.trust.returnsSub },
          { icon: ShieldCheck, title: copy.trust.paymentTitle, sub: copy.trust.paymentSub },
        ].map(({ icon: Icon, title, sub }) => (
          <div key={title} className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-full border border-stone-200 dark:border-zinc-800 flex items-center justify-center text-zinc-700 dark:text-zinc-200 shrink-0">
              <Icon className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{title}</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">{sub}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Size guide sits right under the product photos and details */}
      <SizeGuide product={product} lang={lang} selectedSize={size} image={mainImage} onSelectSize={setSize} />

      <ProductCarousel
        title={t('You may also like', 'قد يعجبك أيضاً')}
        products={related}
        lang={lang}
        onSelect={onSelectProduct}
        onQuickView={onQuickView}
      />
      <ProductCarousel
        title={t('Recently viewed products', 'شاهدت مؤخراً')}
        products={recent}
        lang={lang}
        onSelect={onSelectProduct}
        onQuickView={onQuickView}
      />

      {/* Desktop sticky bar (after scrolling past the main button) */}
      {stickyVisible && !soldOut && (
        <div className="hidden md:flex fixed inset-x-0 bottom-0 z-30 items-center justify-center gap-5 px-6 py-3 bg-white/95 dark:bg-[#0D0D10]/95 backdrop-blur border-t border-stone-200 dark:border-zinc-800">
          <img src={mainImage} alt="" className="w-11 h-14 rounded-md object-cover bg-[#1C1C20]" />
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate max-w-[220px]">{product.name[lang]}</p>
            <p className="text-xs tabular-nums">
              {product.originalPriceEgp && product.originalPriceEgp > product.priceEgp && (
                <span className="me-2 text-zinc-400 line-through">{formatEgp(product.originalPriceEgp, lang)}</span>
              )}
              <span className="font-semibold text-[#9A7148] dark:text-[#DFC3A6]">{formatEgp(product.priceEgp, lang)}</span>
            </p>
          </div>
          <select
            aria-label="Colour and size"
            value={`${colorIdx}|${size}`}
            onChange={(e) => {
              const [c, s] = e.target.value.split('|');
              setColorIdx(Number(c));
              setSize(s);
            }}
            className="h-11 rounded-md border border-stone-300 dark:border-zinc-700 bg-transparent px-3 text-sm dark:[color-scheme:dark]"
          >
            {colors.flatMap((c, ci) =>
              product.sizes.map((s) => (
                <option key={`${ci}|${s}`} value={`${ci}|${s}`}>
                  {c.name[lang]} / {s}
                </option>
              ))
            )}
          </select>
          {qtyStepper}
          <button
            type="button"
            onClick={addToCart}
            className="h-12 px-8 rounded-xl bg-[#D1B08E] hover:bg-[#C8A887] text-zinc-950 font-bold text-sm tracking-wider uppercase cursor-pointer"
          >
            {copy.pdp.addToBag}
          </button>
        </div>
      )}

      {/* Phone bar: quantity + add to cart, always visible above the bottom menu */}
      {!soldOut && (
        <div className="md:hidden fixed inset-x-0 bottom-[60px] z-30 flex items-center gap-3 px-3 py-2.5 bg-white dark:bg-[#0D0D10] border-t border-stone-200 dark:border-zinc-800">
          {qtyStepper}
          <button
            type="button"
            onClick={addToCart}
            className="flex-1 h-12 rounded-xl bg-[#D1B08E] text-zinc-950 font-bold text-sm tracking-wider uppercase cursor-pointer"
          >
            {copy.pdp.addToBag}
          </button>
        </div>
      )}

      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Photo"
          className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightbox(false)}
        >
          <button
            type="button"
            aria-label="Close"
            onClick={() => setLightbox(false)}
            className="absolute top-4 end-4 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={mainImage}
            alt={product.name[lang]}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] max-w-[92vw] object-contain rounded-lg"
          />
        </div>
      )}
    </div>
  );
}
