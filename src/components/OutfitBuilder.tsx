import { ChevronLeft, ChevronRight, Dices } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { formatEgp } from '../data/catalog';
import { colorsOf, galleryFor, isSoldOut } from '../lib/productExtras';
import { GarmentSize, Language, Product } from '../types';

interface OutfitBuilderProps {
  lang: Language;
  products: Product[];
  /** Turned on/off from Admin > Settings */
  enabled: boolean;
  onAddToCart: (product: Product, size: GarmentSize, quantity: number, colorLabel?: string) => void;
}

interface Pick {
  idx: number;
  color: number;
  size: string;
}

const firstSize = (p: Product) => (p.sizes.includes('M') ? 'M' : p.sizes[0] || 'M');

/** "Build your fit": pick a top and a bottom and add the whole look to the cart. */
export function OutfitBuilder({ lang, products, enabled, onAddToCart }: OutfitBuilderProps) {
  const t = (en: string, ar: string) => (lang === 'en' ? en : ar);
  const tops = useMemo(() => products.filter((p) => p.outfitRole === 'top' && !isSoldOut(p)), [products]);
  const bottoms = useMemo(() => products.filter((p) => p.outfitRole === 'bottom' && !isSoldOut(p)), [products]);

  const [top, setTop] = useState<Pick>({ idx: 0, color: 0, size: 'M' });
  const [bottom, setBottom] = useState<Pick>({ idx: 0, color: 0, size: 'M' });

  useEffect(() => {
    if (tops[0]) setTop({ idx: 0, color: 0, size: firstSize(tops[0]) });
    if (bottoms[0]) setBottom({ idx: 0, color: 0, size: firstSize(bottoms[0]) });
  }, [tops.length, bottoms.length]);

  if (!enabled || tops.length === 0 || bottoms.length === 0) return null;

  const topProduct = tops[top.idx % tops.length];
  const bottomProduct = bottoms[bottom.idx % bottoms.length];
  const total = topProduct.priceEgp + bottomProduct.priceEgp;

  const step = (which: 'top' | 'bottom', dir: 1 | -1) => {
    const list = which === 'top' ? tops : bottoms;
    const cur = which === 'top' ? top : bottom;
    const idx = (cur.idx + dir + list.length) % list.length;
    const next = { idx, color: 0, size: firstSize(list[idx]) };
    if (which === 'top') setTop(next);
    else setBottom(next);
  };

  const roll = () => {
    const ti = Math.floor(Math.random() * tops.length);
    const bi = Math.floor(Math.random() * bottoms.length);
    setTop({ idx: ti, color: 0, size: firstSize(tops[ti]) });
    setBottom({ idx: bi, color: 0, size: firstSize(bottoms[bi]) });
  };

  const addWholeLook = () => {
    onAddToCart(topProduct, top.size as GarmentSize, 1, colorsOf(topProduct)[top.color]?.name[lang]);
    onAddToCart(bottomProduct, bottom.size as GarmentSize, 1, colorsOf(bottomProduct)[bottom.color]?.name[lang]);
  };

  const arrowBtn =
    'w-11 h-11 rounded-full bg-white text-zinc-900 border border-stone-200 dark:border-transparent shadow-md flex items-center justify-center cursor-pointer hover:scale-105 transition-transform';

  const piece = (
    product: Product,
    pick: Pick,
    setPick: (p: Pick) => void,
    label: string
  ) => {
    const colors = colorsOf(product);
    return (
      <div className="py-5 border-t border-stone-300/70 dark:border-zinc-800">
        <p className="text-[10px] tracking-[0.25em] uppercase text-zinc-500">{label}</p>
        <div className="mt-2 flex items-baseline justify-between gap-3">
          <p className="text-base font-bold text-zinc-950 dark:text-zinc-50">
            {product.name[lang]}{' '}
            <span className="font-normal text-sm text-zinc-500">· {colors[pick.color]?.name[lang]}</span>
          </p>
          <span className="text-sm tabular-nums font-medium text-zinc-900 dark:text-zinc-100">
            {formatEgp(product.priceEgp, lang)}
          </span>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
          <div className="flex items-center gap-2.5">
            {colors.map((c, ci) => (
              <button
                key={c.hex + ci}
                type="button"
                aria-label={`${label} ${c.name[lang]}`}
                title={c.name[lang]}
                onClick={() => setPick({ ...pick, color: ci })}
                className={`w-7 h-7 rounded-full border cursor-pointer transition-shadow ${
                  pick.color === ci
                    ? 'border-zinc-950 dark:border-white ring-2 ring-offset-2 ring-zinc-950 dark:ring-white ring-offset-[#F4F3EF] dark:ring-offset-[#101013]'
                    : 'border-stone-300 dark:border-zinc-700'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
          <span aria-hidden="true" className="hidden sm:block w-px h-6 bg-stone-300 dark:bg-zinc-700" />
          <div className="flex items-center gap-2">
            {product.sizes.map((s) => (
              <button
                key={s}
                type="button"
                aria-label={`${label} size ${s}`}
                aria-pressed={pick.size === s}
                onClick={() => setPick({ ...pick, size: s })}
                className={`min-w-[44px] h-10 px-4 rounded-full text-sm font-semibold border cursor-pointer transition-colors ${
                  pick.size === s
                    ? 'bg-zinc-950 dark:bg-white border-zinc-950 dark:border-white text-white dark:text-zinc-950'
                    : 'border-stone-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:border-zinc-500'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const tile = (product: Product, pick: Pick, position: 'top' | 'bottom') => (
    <div
      className={`relative aspect-square bg-[#1C1C20] overflow-hidden ${
        position === 'top' ? 'rounded-t-[28px]' : 'rounded-b-[28px]'
      }`}
    >
      <img
        src={galleryFor(product, pick.color)[0]}
        alt={product.name[lang]}
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover object-[50%_38%]"
      />
    </div>
  );

  return (
    <section
      aria-label={t('Outfit builder', 'صمم إطلالتك')}
      className="bg-[#F4F3EF] dark:bg-[#101013] border-y border-stone-200 dark:border-zinc-800/80"
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-8 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
        {/* The figure: top above bottom, arrows on both sides of each piece */}
        <div className="relative mx-auto w-full max-w-[620px]">
          <div className="relative mx-auto w-[54%] max-w-[320px] shadow-[0_30px_40px_-24px_rgba(0,0,0,0.5)] rounded-[28px]">
            {tile(topProduct, top, 'top')}
            {tile(bottomProduct, bottom, 'bottom')}
          </div>
          <p
            aria-hidden="true"
            className="mt-6 text-center text-[10px] tracking-[0.3em] uppercase text-zinc-500"
          >
            JORERO — MIX &amp; MATCH
          </p>

          <button
            type="button"
            aria-label="Previous top"
            onClick={() => step('top', -1)}
            className={`${arrowBtn} absolute start-0 top-[22%] -translate-y-1/2`}
          >
            <ChevronLeft className="w-5 h-5 rtl:rotate-180" />
          </button>
          <button
            type="button"
            aria-label="Next top"
            onClick={() => step('top', 1)}
            className={`${arrowBtn} absolute end-0 top-[22%] -translate-y-1/2`}
          >
            <ChevronRight className="w-5 h-5 rtl:rotate-180" />
          </button>
          <button
            type="button"
            aria-label="Previous bottom"
            onClick={() => step('bottom', -1)}
            className={`${arrowBtn} absolute start-0 top-[66%] -translate-y-1/2`}
          >
            <ChevronLeft className="w-5 h-5 rtl:rotate-180" />
          </button>
          <button
            type="button"
            aria-label="Next bottom"
            onClick={() => step('bottom', 1)}
            className={`${arrowBtn} absolute end-0 top-[66%] -translate-y-1/2`}
          >
            <ChevronRight className="w-5 h-5 rtl:rotate-180" />
          </button>
        </div>

        <div>
          <p className="text-[10px] tracking-[0.3em] uppercase text-zinc-500">{t('Outfit builder', 'صمم إطلالتك')}</p>
          <h2 className="mt-3 text-5xl sm:text-6xl font-extrabold tracking-tight uppercase leading-[0.95] text-zinc-950 dark:text-zinc-50">
            {t('Build your', 'صمم')}{' '}
            <span className="text-zinc-400 dark:text-zinc-500">{t('fit.', 'إطلالتك.')}</span>
          </h2>
          <p className="mt-4 text-sm text-zinc-500 dark:text-zinc-400 max-w-md leading-relaxed">
            {t(
              "Pick a top, pick a bottom, add the whole look in one tap. Can't decide? Roll the dice.",
              'اختر قطعة علوية وقطعة سفلية وأضف الإطلالة كاملة بضغطة واحدة. لا تستطيع الاختيار؟ جرّب الحظ.'
            )}
          </p>

          <div className="mt-7">
            {piece(topProduct, top, setTop, t('Top', 'علوي'))}
            {piece(bottomProduct, bottom, setBottom, t('Bottom', 'سفلي'))}
          </div>

          <div className="py-5 border-t border-stone-300/70 dark:border-zinc-800 flex items-baseline justify-between">
            <span className="text-[10px] tracking-[0.25em] uppercase text-zinc-500">{t('Outfit total', 'إجمالي الإطلالة')}</span>
            <span className="text-3xl sm:text-4xl font-extrabold tabular-nums text-zinc-950 dark:text-zinc-50">
              {formatEgp(total, lang)}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={roll}
              aria-label={t('Roll the dice', 'اختيار عشوائي')}
              className="w-14 h-14 shrink-0 rounded-full border border-zinc-900 dark:border-zinc-600 flex items-center justify-center text-zinc-900 dark:text-zinc-100 hover:bg-white dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <Dices className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={addWholeLook}
              className="flex-1 h-14 rounded-full bg-zinc-950 dark:bg-[#D1B08E] hover:opacity-90 text-white dark:text-zinc-950 text-sm font-bold cursor-pointer transition-opacity"
            >
              {t('Add the outfit to cart', 'أضف الإطلالة إلى السلة')}
            </button>
          </div>
          <p className="mt-4 text-[11px] text-zinc-500 tabular-nums">
            {tops.length * bottoms.length} {t('possible outfits', 'إطلالة ممكنة')}
          </p>
        </div>
      </div>
    </section>
  );
}
