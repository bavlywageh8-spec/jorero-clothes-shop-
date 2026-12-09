import type React from 'react';
import { Language, Product } from '../types';
import { layoutOf, MEASURE_LABELS, sizeGuideFor } from '../lib/productExtras';

interface SizeGuideProps {
  product: Product;
  lang: Language;
  selectedSize: string;
  image: string;
  onSelectSize: (size: string) => void;
}

const RULER_MAX = 80; // cm shown on the ruler

/** Fades the photo edges so the picture melts into the panel */
const FADE: React.CSSProperties = {
  WebkitMaskImage: 'radial-gradient(ellipse at center, #000 52%, transparent 98%)',
  maskImage: 'radial-gradient(ellipse at center, #000 52%, transparent 98%)',
};
const TICKS = [0, 20, 40, 60, 80];

/** Dark measurement panel + "Choose your size" cards, like the reference recordings. */
export function SizeGuide({ product, lang, selectedSize, image, onSelectSize }: SizeGuideProps) {
  const t = (en: string, ar: string) => (lang === 'en' ? en : ar);
  const labels = MEASURE_LABELS[layoutOf(product)];
  const guide = sizeGuideFor(product);
  const sizes = product.sizes;
  const active = guide[selectedSize] ? selectedSize : sizes[0];
  const values = guide[active] || [];
  const mainValue = values[0] || 0;
  const markerBottom = Math.min(100, Math.max(0, (mainValue / RULER_MAX) * 100));
  const scales: Record<number, string> = { 0: 'scale-[0.9]', 1: 'scale-100', 2: 'scale-[1.08]' };

  return (
    <section aria-label={t('Size guide', 'دليل المقاسات')} className="mt-14">
      <div className="flex items-end justify-between gap-4 mb-5">
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight uppercase text-zinc-900 dark:text-zinc-50">
          {t('Size Guide', 'دليل المقاسات')}
        </h2>
        <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
          {t('Measured flat · ± 1 cm', 'قياس مسطح · ± 1 سم')}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Dark panel with ruler */}
        <div className="relative rounded-[28px] bg-[#0B0B0D] text-white overflow-hidden p-5 sm:p-7 min-h-[460px] sm:min-h-[520px] border border-zinc-800">
          <div className="inline-flex items-center rounded-full border border-white/70 p-1">
            {sizes.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => onSelectSize(size)}
                aria-pressed={size === active}
                className={`min-w-[40px] h-10 px-3 rounded-full text-sm font-bold transition-colors cursor-pointer ${
                  size === active ? 'bg-white text-zinc-950' : 'text-white/90 hover:text-white'
                }`}
              >
                {size}
              </button>
            ))}
          </div>

          <p className="mt-5 text-[10px] sm:text-[11px] tracking-[0.25em] uppercase text-zinc-500 max-w-[80%] leading-relaxed">
            {labels.map((l) => l[lang]).join(' / ')}
          </p>
          <p className="mt-3 text-4xl sm:text-5xl font-extrabold tracking-tight tabular-nums">
            {values.join(' / ')}
          </p>
          <p className="mt-2 text-[11px] tracking-[0.3em] text-zinc-500">CM</p>

          <img
            src={image}
            alt={product.name[lang]}
            referrerPolicy="no-referrer"
            style={FADE}
            className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-0 h-[62%] w-auto max-w-[70%] object-contain"
          />

          {/* Ruler */}
          <div className="absolute end-6 sm:end-10 top-20 bottom-8 w-24" aria-hidden="true">
            <div className="absolute end-0 top-0 bottom-0 w-px bg-zinc-600" />
            {TICKS.map((tick) => (
              <div
                key={tick}
                className="absolute end-0 flex items-center gap-1.5 text-[10px] text-zinc-500 tabular-nums"
                style={{ bottom: `${(tick / RULER_MAX) * 100}%`, transform: 'translateY(50%)' }}
              >
                <span>{tick}</span>
                <span className="w-5 h-px bg-zinc-600" />
              </div>
            ))}
            <div
              className="absolute end-0 start-[-10rem] flex items-center transition-all duration-300"
              style={{ bottom: `${markerBottom}%`, transform: 'translateY(50%)' }}
            >
              <span className="flex-1 h-px bg-[#D1B08E]" />
              <span className="px-2.5 py-1 rounded-md bg-[#D1B08E] text-zinc-950 text-xs font-bold tabular-nums whitespace-nowrap">
                {mainValue} cm
              </span>
            </div>
          </div>
        </div>

        {/* Choose your size */}
        <div className="rounded-[28px] border border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#121215] p-5 sm:p-7">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold tracking-[0.22em] uppercase text-zinc-900 dark:text-zinc-50">
              {t('Choose your size', 'اختر مقاسك')}
            </h3>
            <span className="text-xs text-zinc-400">cm</span>
          </div>

          <div
            className="mt-5 grid gap-3"
            style={{ gridTemplateColumns: `repeat(${Math.min(sizes.length, 3)}, minmax(0, 1fr))` }}
          >
            {sizes.map((size, idx) => {
              const selected = size === active;
              const row = guide[size] || [];
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => onSelectSize(size)}
                  aria-pressed={selected}
                  className={`rounded-2xl border px-2 pt-5 pb-4 flex flex-col items-center text-center transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#0B0B0D] border-[#0B0B0D] text-white'
                      : 'bg-transparent border-stone-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 hover:border-zinc-400'
                  }`}
                >
                  <span className="text-2xl font-extrabold">{size}</span>
                  <span className="mt-4 h-28 sm:h-36 w-full flex items-end justify-center overflow-hidden">
                    <img
                      src={image}
                      alt=""
                      referrerPolicy="no-referrer"
                      style={FADE}
                      className={`h-full w-auto max-w-full object-contain transition-transform ${
                        scales[Math.min(idx, 2)] || 'scale-100'
                      }`}
                    />
                  </span>
                  <span className="mt-4 space-y-1 text-sm sm:text-base font-extrabold tabular-nums">
                    {row.map((v, i) => (
                      <span key={i} className="block">
                        {v}
                      </span>
                    ))}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="mt-5 text-[10px] sm:text-[11px] tracking-[0.18em] uppercase text-zinc-500 dark:text-zinc-400 leading-relaxed">
            {labels.map((l) => l[lang]).join('  /  ')}
          </p>
          <p className="mt-4 text-center text-sm text-zinc-500 dark:text-zinc-400">
            {t('Between sizes? Go one up for a looser fit.', 'بين مقاسين؟ اختر الأكبر لقصة أوسع.')}
          </p>
        </div>
      </div>
    </section>
  );
}
