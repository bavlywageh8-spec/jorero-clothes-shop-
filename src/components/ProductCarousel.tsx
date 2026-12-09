import { ChevronLeft, ChevronRight, Eye } from 'lucide-react';
import { ReactNode, useRef } from 'react';
import { formatEgp } from '../data/catalog';
import { colorsOf, isSoldOut } from '../lib/productExtras';
import { Language, Product } from '../types';

interface ProductMiniCardProps {
  product: Product;
  lang: Language;
  onSelect: (product: Product) => void;
  onQuickView?: (product: Product) => void;
}

/** Compact product card used by carousels and the Best Sellers / New Arrivals grids. */
export function ProductMiniCard({ product, lang, onSelect, onQuickView }: ProductMiniCardProps) {
  const colors = colorsOf(product);
  const soldOut = isSoldOut(product);
  const discount =
    product.discountPercent ??
    (product.originalPriceEgp && product.originalPriceEgp > product.priceEgp
      ? Math.round((1 - product.priceEgp / product.originalPriceEgp) * 100)
      : 0);

  return (
    <div className="group relative text-start">
      <button
        type="button"
        onClick={() => onSelect(product)}
        className="block w-full text-start cursor-pointer"
        aria-label={product.name[lang]}
      >
        <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-[#1C1C20] border border-stone-200 dark:border-zinc-800">
          <img
            src={product.image}
            alt={product.name[lang]}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
          {discount > 0 && (
            <span className="absolute top-2.5 end-2.5 px-2 py-0.5 rounded-md bg-[#D1B08E] text-zinc-950 text-[11px] font-bold tabular-nums">
              -{discount}%
            </span>
          )}
          {soldOut && (
            <span className="absolute top-2.5 start-2.5 px-2 py-0.5 rounded-md bg-black/80 text-white text-[11px] font-semibold">
              {lang === 'en' ? 'Sold out' : 'نفدت الكمية'}
            </span>
          )}
        </div>
        <p className="mt-3 text-sm font-semibold text-zinc-900 dark:text-zinc-100 uppercase tracking-wide truncate">
          {product.name[lang]}
        </p>
        <p className="mt-1 text-sm tabular-nums">
          {product.originalPriceEgp && product.originalPriceEgp > product.priceEgp && (
            <span className="me-2 text-zinc-400 line-through">
              {formatEgp(product.originalPriceEgp, lang)}
            </span>
          )}
          <span className="font-semibold text-[#9A7148] dark:text-[#DFC3A6]">
            {formatEgp(product.priceEgp, lang)}
          </span>
        </p>
      </button>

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
          {colors.length > 6 && (
            <span className="text-[11px] text-zinc-500">+{colors.length - 6}</span>
          )}
        </div>
      )}

      {onQuickView && (
        <button
          type="button"
          onClick={() => onQuickView(product)}
          aria-label={`${lang === 'en' ? 'Quick view' : 'نظرة سريعة'} ${product.name[lang]}`}
          className="hidden md:flex absolute top-[38%] left-1/2 -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 px-4 h-9 rounded-md bg-white text-zinc-900 text-xs font-semibold shadow opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" />
          {lang === 'en' ? 'Quick view' : 'نظرة سريعة'}
        </button>
      )}
    </div>
  );
}

interface ProductCarouselProps {
  title: ReactNode;
  products: Product[];
  lang: Language;
  onSelect: (product: Product) => void;
  onQuickView?: (product: Product) => void;
}

/** "You may also like" style slider: arrows on desktop, swipe on phones. */
export function ProductCarousel({ title, products, lang, onSelect, onQuickView }: ProductCarouselProps) {
  const track = useRef<HTMLDivElement>(null);
  if (products.length === 0) return null;

  const scrollBy = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const rtl = lang === 'ar' ? -1 : 1;
    el.scrollBy({ left: dir * rtl * el.clientWidth * 0.9, behavior: 'smooth' });
  };

  const arrow =
    'hidden md:flex absolute top-[38%] z-10 w-10 h-10 rounded-full bg-white dark:bg-[#18181C] border border-stone-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 items-center justify-center shadow cursor-pointer hover:border-[#C8A887]';

  return (
    <section className="mt-16">
      <h2 className="text-center text-2xl sm:text-3xl font-extrabold tracking-tight uppercase text-zinc-900 dark:text-zinc-50">
        {title}
      </h2>
      <div className="relative mt-8">
        <button type="button" aria-label="Previous" onClick={() => scrollBy(-1)} className={`${arrow} -start-3`}>
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div
          ref={track}
          className="flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {products.map((p) => (
            <div key={p.id} className="snap-start shrink-0 basis-[calc(50%-0.5rem)] md:basis-[calc(33.333%-0.75rem)] lg:basis-[calc(25%-0.75rem)]">
              <ProductMiniCard product={p} lang={lang} onSelect={onSelect} onQuickView={onQuickView} />
            </div>
          ))}
        </div>
        <button type="button" aria-label="Next" onClick={() => scrollBy(1)} className={`${arrow} -end-3`}>
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </section>
  );
}
