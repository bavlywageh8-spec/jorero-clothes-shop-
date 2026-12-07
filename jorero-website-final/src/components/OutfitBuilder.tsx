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
    'w-9 h-9 rounded-full bg-white/90 dark:bg-black/60 text-zinc-900 dark:text-white border border-stone-300 dark:border-white/15 flex items-center justify-center shadow cursor-pointer hover:scale-105 transition-transform';

  const piece = (
    which: 'top' | 'bottom',
    product: Product,
    pick: Pick,
    setPick: (p: Pick) => void,
    label: string
  ) => {
    const colors = colorsOf(product);
    return (
      <div className="py-4 border-t border-stone-200 dark:border-zinc-800">
        <p className="text-[10px] tracking-[0.25em] uppercase text-zinc-500">{label}</p>
        <div className="mt-1.5 flex items-baseline justify-between gap-3">
          <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {product.name[lang]}{' '}
            <span className="font-normal text-zinc-500">· {colors[pick.color]?.name[lang]}</span>
          </p>
          <span className="text-sm tabular-nums text-zinc-900 dark:text-zinc-100">{formatEgp(product.priceEgp, lang)}</span>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-3">
          <div className="flex items-center gap-2">
            {colors.map((c, ci) => (
              <button
                key={c.hex + ci}
                type="button"
                aria-label={`${label} ${c.name[lang]}`}
                title={c.name[lang]}
                onClick={() => setPick({ ...pick, color: ci })}
                className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                  pick.color === ci ? 'border-[#C8A887] ring-2 ring-[#C8A887]/40' : 'border-stone-300 dark:border-zinc-700'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            {product.sizes.map((s) => (
              <button
                key={s}
                type="button"
                aria-label={`${label} size ${s}`}
                aria-pressed={pick.size === s}
                onClick={() => setPick({ ...pick, size: s })}
                className={`min-w-[34px] h-8 px-2 rounded-full text-xs font-semibold border cursor-pointer ${
                  pick.size === s
                    ? 'bg-zinc-900 dark:bg-[#C8A887] border-zinc-900 dark:border-[#C8A887] text-white dark:text-zinc-950'
                    : 'border-stone-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300'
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

  const tile = (which: 'top' | 'bottom', product: Product, pick: Pick) => (
    <div className="relative h-[230px] sm:h-[270px] rounded-2xl overflow-hidden bg-[#1C1C20]">
      <img
        src={galleryFor(product, pick.color)[0]}
        alt={product.name[lang]}
        referrerPolicy="no-referrer"
        className="w-full h-full object-contain"
      />
      <div className="absolute inset-y-0 start-3 flex items-center">
        <button type="button" aria-label={`Previous ${which}`} onClick={() => step(which, -1)} className={arrowBtn}>
          <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
        </button>
      </div>
      <div className="absolute inset-y-0 end-3 flex items-center">
        <button type="button" aria-label={`Next ${which}`} onClick={() => step(which, 1)} className={arrowBtn}>
          <ChevronRight className="w-4 h-4 rtl:rotate-180" />
        </button>
      </div>
    </div>
  );

  return (
    <section
      aria-label={t('Outfit builder', 'صمم إطلالتك')}
      className="mt-14 bg-stone-100/70 dark:bg-[#101013] border-y border-stone-200 dark:border-zinc-800/80"
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-8 py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-14 items-center">
        <div className="space-y-3">
          {tile('top', topProduct, top)}
          {tile('bottom', bottomProduct, bottom)}
        </div>

        <div>
          <p className="text-[10px] tracking-[0.3em] uppercase text-zinc-500">{t('Outfit builder', 'صمم إطلالتك')}</p>
          <h2 className="mt-2 text-4xl sm:text-5xl font-extrabold tracking-tight uppercase text-zinc-900 dark:text-zinc-50">
            {t('Build your', 'صمم')} <span className="text-zinc-400 dark:text-zinc-500">{t('fit.', 'إطلالتك.')}</span>
          </h2>
          <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400 max-w-md">
            {t(
              "Pick a top, pick a bottom, add the whole look in one tap. Can't decide? Roll the dice.",
              'اختر قطعة علوية وقطعة سفلية وأضف الإطلالة كاملة بضغطة واحدة. لا تستطيع الاختيار؟ جرّب الحظ.'
            )}
          </p>

          <div className="mt-6">
            {piece('top', topProduct, top, setTop, t('Top', 'علوي'))}
            {piece('bottom', bottomProduct, bottom, setBottom, t('Bottom', 'سفلي'))}
          </div>

          <div className="pt-4 border-t border-stone-200 dark:border-zinc-800 flex items-baseline justify-between">
            <span className="text-[10px] tracking-[0.25em] uppercase text-zinc-500">{t('Outfit total', 'إجمالي الإطلالة')}</span>
            <span className="text-3xl font-extrabold tabular-nums text-zinc-900 dark:text-zinc-50">{formatEgp(total, lang)}</span>
          </div>

          <div className="mt-5 flex items-center gap-3">
            <button
              type="button"
              onClick={roll}
              aria-label={t('Roll the dice', 'اختيار عشوائي')}
              className="w-12 h-12 shrink-0 rounded-full border border-stone-300 dark:border-zinc-700 flex items-center justify-center text-zinc-800 dark:text-zinc-200 hover:border-[#C8A887] cursor-pointer"
            >
              <Dices className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={addWholeLook}
              className="flex-1 h-12 rounded-full bg-zinc-900 dark:bg-[#D1B08E] hover:opacity-90 text-white dark:text-zinc-950 text-sm font-bold cursor-pointer transition-opacity"
            >
              {t('Add the outfit to cart', 'أضف الإطلالة إلى السلة')}
            </button>
          </div>
          <p className="mt-3 text-[11px] text-zinc-500 tabular-nums">
            {tops.length * bottoms.length} {t('possible outfits', 'إطلالة ممكنة')}
          </p>
        </div>
      </div>
    </section>
  );
}
