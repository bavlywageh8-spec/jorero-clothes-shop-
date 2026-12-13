import { ArrowRight } from 'lucide-react';
import { formatEgp } from '../data/catalog';
import { isSoldOut } from '../lib/productExtras';
import { Language, Product } from '../types';

interface HangingRailProps {
  lang: Language;
  products: Product[];
  onSelectProduct: (product: Product) => void;
  onShopAll: () => void;
}

/** One hanger with its hook, drawn in SVG */
function Hanger() {
  return (
    <svg viewBox="0 0 60 34" className="w-14 h-8 text-zinc-700 dark:text-zinc-300" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M30 11 V8 a4 4 0 1 0 -4 -4" />
      <path d="M30 11 L4 27 a2 2 0 0 0 1 3.4 H55 a2 2 0 0 0 1 -3.4 Z" />
    </svg>
  );
}

/** "Layers that hang right": products hanging from a clothing rail with price tags. */
export function HangingRail({ lang, products, onSelectProduct, onShopAll }: HangingRailProps) {
  const t = (en: string, ar: string) => (lang === 'en' ? en : ar);

  const list = [...products.filter((p) => !isSoldOut(p))]
    .sort((a, b) => Number(b.isNewArrival) - Number(a.isNewArrival))
    .slice(0, 12);
  if (list.length === 0) return null;

  // The rail is a gentle curve. Each hanger drops from the point of the curve above it.
  const curveY = (i: number) => {
    const x = (i + 0.5) / list.length;
    return 22 - 36 * x * (1 - x); // same curve as the SVG path below
  };

  return (
    <section
      aria-label={t('New collection', 'التشكيلة الجديدة')}
      className="relative bg-stone-100/70 dark:bg-[#0D0D10] border-y border-stone-200 dark:border-zinc-800/70 overflow-hidden"
    >
      <div className="max-w-[1500px] mx-auto px-4 sm:px-8 pt-12 sm:pt-16">
        <p className="text-center text-[10px] sm:text-[11px] font-medium tracking-[0.32em] uppercase text-zinc-500 dark:text-zinc-400">
          {t('New collection', 'تشكيلة جديدة')} <span className="mx-2 opacity-60">|</span> {t('Premium streetwear', 'ستريت وير فاخر')}
        </p>
        <h2 className="mt-4 text-center text-4xl sm:text-6xl font-extrabold uppercase tracking-tight text-zinc-950 dark:text-zinc-50">
          {t('Layers that hang right.', 'قطع تليق بك.')}
        </h2>
      </div>

      <div className="mt-8 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="relative mx-auto w-max min-w-full px-8 sm:px-14 pt-6 pb-14">
          {/* The rail */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 36"
            preserveAspectRatio="none"
            className="absolute inset-x-0 top-3 w-full h-9 text-zinc-400 dark:text-zinc-600"
          >
            <path d="M0 22 Q600 4 1200 22" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>

          <div className="relative flex items-start justify-center gap-7 sm:gap-12 pt-1.5">
            {list.map((product, i) => {
              const offset = curveY(i) - 22; // negative = higher up in the middle
              return (
                <div key={product.id} className="shrink-0 w-[150px] sm:w-[190px]" style={{ transform: `translateY(${offset}px)` }}>
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    aria-label={product.name[lang]}
                    className="jr-sway relative block w-full text-start cursor-pointer"
                    style={{ animationDelay: `${(i % 5) * -1.1}s` }}
                  >
                    <span className="flex justify-center">
                      <Hanger />
                    </span>
                    <span className="absolute top-1 end-3 rotate-[10deg] rounded-[3px] bg-white px-1.5 py-0.5 text-[10px] font-bold text-zinc-900 shadow tabular-nums">
                      {formatEgp(product.priceEgp, lang)}
                    </span>
                    <img
                      src={product.image}
                      alt={product.name[lang]}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="mt-1 w-full aspect-[3/4] rounded-md object-cover bg-[#1C1C20] shadow-[0_26px_30px_-18px_rgba(0,0,0,0.55)]"
                    />
                  </button>
                  <p className="mt-3 text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                    {product.name[lang]} <span className="font-normal text-zinc-500">· {product.colorName[lang]}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-500 tabular-nums">
                    {product.originalPriceEgp && product.originalPriceEgp > product.priceEgp ? (
                      <span className="me-1.5 line-through">{formatEgp(product.originalPriceEgp, lang)}</span>
                    ) : null}
                    {formatEgp(product.priceEgp, lang)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="pb-10 flex justify-center">
        <button
          type="button"
          onClick={onShopAll}
          className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.2em] uppercase text-zinc-900 dark:text-zinc-100 hover:text-[#9A7148] dark:hover:text-[#C8A887] cursor-pointer"
        >
          {t('Shop the collection', 'تسوق التشكيلة')}
          <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
        </button>
      </div>
    </section>
  );
}
