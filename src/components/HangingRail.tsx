import { ArrowRight, ShoppingBag, X } from 'lucide-react';
import { CSSProperties, useEffect, useRef, useState } from 'react';
import { formatEgp } from '../data/catalog';
import { colorsOf, galleryFor, isSoldOut } from '../lib/productExtras';
import { GarmentSize, Language, Product } from '../types';

interface HangingRailProps {
  lang: Language;
  products: Product[];
  onSelectProduct: (product: Product) => void;
  onShopAll: () => void;
  onAddToCart: (product: Product, size: GarmentSize, quantity: number, colorLabel?: string) => void;
}

/** Fades the edges of the photo so the garment looks like it hangs in the room. */
const MELT: CSSProperties = {
  WebkitMaskImage: 'radial-gradient(ellipse at 50% 46%, #000 50%, transparent 96%)',
  maskImage: 'radial-gradient(ellipse at 50% 46%, #000 50%, transparent 96%)',
};

function Hanger({ className = 'w-10 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 60 34"
      className={`${className} text-zinc-300`}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M30 11 V8 a4 4 0 1 0 -4 -4" />
      <path d="M30 11 L4 27 a2 2 0 0 0 1 3.4 H55 a2 2 0 0 0 1 -3.4 Z" />
    </svg>
  );
}

/**
 * "Layers that hang right": products hang on a clothing rail with price tags.
 * Tap one: the others blur and the piece opens large with sizes and Add to cart.
 */
export function HangingRail({ lang, products, onSelectProduct, onShopAll, onAddToCart }: HangingRailProps) {
  const t = (en: string, ar: string) => (lang === 'en' ? en : ar);

  const [focus, setFocus] = useState<Product | null>(null);
  const [size, setSize] = useState<string>('M');
  const [colorIdx, setColorIdx] = useState(0);
  const closeRef = useRef<HTMLButtonElement>(null);

  const list = [...products.filter((p) => !isSoldOut(p))]
    .sort((a, b) => Number(b.isNewArrival) - Number(a.isNewArrival))
    .slice(0, 18);

  const open = (p: Product) => {
    setFocus(p);
    setSize(p.sizes.includes('M') ? 'M' : p.sizes[0] || 'M');
    setColorIdx(0);
  };
  const close = () => setFocus(null);

  useEffect(() => {
    if (!focus) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [focus]);

  if (list.length === 0) return null;

  const focusColors = focus ? colorsOf(focus) : [];

  return (
    <section
      aria-label={t('New collection', 'التشكيلة الجديدة')}
      className="relative bg-[#0D0D10] text-white border-y border-zinc-800/70 overflow-hidden"
    >
      <div className={`transition-[filter,opacity] duration-300 ${focus ? 'blur-[6px] opacity-50 pointer-events-none select-none' : ''}`}>
        <div className="max-w-[1500px] mx-auto px-4 sm:px-8 pt-12 sm:pt-16">
          <p className="text-center text-[10px] sm:text-[11px] font-medium tracking-[0.32em] uppercase text-zinc-400">
            {t('New collection', 'تشكيلة جديدة')} <span className="mx-2 opacity-60">|</span> {t('Premium streetwear', 'ستريت وير فاخر')}
          </p>
          <h2 className="mt-4 text-center text-4xl sm:text-6xl font-extrabold uppercase tracking-tight text-zinc-50">
            {t('Layers that hang right.', 'قطع تليق بك.')}
          </h2>
        </div>

        <div className="mt-8 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="relative mx-auto w-max min-w-full px-6 sm:px-12 pb-12 pt-4">
            {/* The rail */}
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-[22px] h-[3px] rounded-full bg-gradient-to-r from-zinc-700 via-zinc-300 to-zinc-700 shadow-[0_2px_6px_rgba(0,0,0,0.5)]"
            />
            <div className="relative flex items-start justify-center gap-3 sm:gap-4 lg:gap-5">
              {list.map((product, i) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => open(product)}
                  aria-label={product.name[lang]}
                  className="group shrink-0 w-[84px] sm:w-[96px] lg:w-[108px] text-start cursor-pointer"
                >
                  <span className="jr-sway relative block" style={{ animationDelay: `${(i % 6) * -1.3}s` }}>
                    <span className="flex justify-center">
                      <Hanger />
                    </span>
                    <span className="absolute top-1 end-0 rotate-[8deg] rounded-[3px] bg-white px-1 py-px text-[9px] font-bold text-zinc-900 shadow tabular-nums whitespace-nowrap">
                      {formatEgp(product.priceEgp, lang)}
                    </span>
                    <img
                      src={product.image}
                      alt=""
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      style={MELT}
                      className="-mt-0.5 w-full aspect-[3/4] object-cover transition-transform duration-200 group-hover:-translate-y-1 group-hover:scale-[1.04]"
                    />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="pb-10 flex justify-center">
          <button
            type="button"
            onClick={onShopAll}
            className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.2em] uppercase text-zinc-100 hover:text-[#C8A887] cursor-pointer"
          >
            {t('Shop the collection', 'تسوق التشكيلة')}
            <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
          </button>
        </div>
      </div>

      {/* The tapped piece, big, with sizes and Add to cart */}
      {focus && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={focus.name[lang]}
        >
          <div onClick={close} className="absolute inset-0 bg-[#0B0B0E]/80 backdrop-blur-md" />
          <div className="jr-pop relative w-full max-w-[900px] max-h-full overflow-y-auto grid md:grid-cols-2 gap-6 md:gap-14 items-center">
            <button
              ref={closeRef}
              type="button"
              onClick={close}
              aria-label={t('Close', 'إغلاق')}
              className="absolute top-0 end-0 z-10 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mx-auto w-[min(62vw,340px)]">
              <span className="flex justify-center">
                <Hanger className="w-20 h-12" />
              </span>
              <img
                src={galleryFor(focus, colorIdx)[0]}
                alt={focus.name[lang]}
                referrerPolicy="no-referrer"
                style={MELT}
                className="-mt-1 w-full aspect-[3/4] object-cover"
              />
            </div>

            <div className="text-start pb-2">
              <p className="text-[10px] tracking-[0.28em] uppercase text-zinc-400">
                {focus.isNewArrival ? t('New', 'جديد') : t('Collection', 'تشكيلة')}
              </p>
              <h3 className="mt-2 text-2xl sm:text-3xl font-bold text-white">{focus.name[lang]}</h3>
              <p className="mt-2 text-lg tabular-nums">
                {focus.originalPriceEgp && focus.originalPriceEgp > focus.priceEgp ? (
                  <span className="me-2 text-zinc-500 line-through">{formatEgp(focus.originalPriceEgp, lang)}</span>
                ) : null}
                <span className="font-semibold text-[#E2C9AA]">{formatEgp(focus.priceEgp, lang)}</span>
              </p>

              {focusColors.length > 1 && (
                <div className="mt-5 flex items-center gap-2.5">
                  {focusColors.map((c, ci) => (
                    <button
                      key={c.hex + ci}
                      type="button"
                      title={c.name[lang]}
                      aria-label={c.name[lang]}
                      onClick={() => setColorIdx(ci)}
                      className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                        colorIdx === ci ? 'border-[#C8A887] ring-2 ring-[#C8A887]/40' : 'border-zinc-600'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              )}

              <p className="mt-5 text-[10px] tracking-[0.25em] uppercase text-zinc-400">{t('Size', 'المقاس')}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {focus.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={size === s}
                    onClick={() => setSize(s)}
                    className={`min-w-[44px] h-10 px-3.5 rounded-full text-sm font-semibold border cursor-pointer ${
                      size === s ? 'bg-white text-zinc-950 border-white' : 'border-zinc-600 text-zinc-200 hover:border-zinc-300'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  onAddToCart(focus, size as GarmentSize, 1, focusColors[colorIdx]?.name[lang]);
                  close();
                }}
                className="mt-6 w-full sm:w-[320px] h-12 rounded-full bg-white hover:bg-[#F1E6D8] text-zinc-950 text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                {t('Add to cart', 'أضف إلى السلة')}
              </button>
              <button
                type="button"
                onClick={() => {
                  const p = focus;
                  close();
                  onSelectProduct(p);
                }}
                className="mt-4 text-xs font-medium text-zinc-300 underline underline-offset-4 hover:text-white cursor-pointer"
              >
                {t('View product page', 'عرض صفحة المنتج')}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
