import { Language, Product } from '../types';
import { ProductMiniCard } from './ProductCarousel';

interface BestSellersSectionProps {
  lang: Language;
  products: Product[];
  onSelectProduct: (product: Product) => void;
  onQuickView?: (product: Product) => void;
  onViewAll: () => void;
}

/** Shows only products the admin marked as Best Seller. Hidden when there are none. */
export function BestSellersSection({
  lang,
  products,
  onSelectProduct,
  onQuickView,
  onViewAll,
}: BestSellersSectionProps) {
  const list = products.filter((p) => p.isBestSeller).slice(0, 8);
  if (list.length === 0) return null;
  const t = (en: string, ar: string) => (lang === 'en' ? en : ar);

  return (
    <section aria-label={t('Best Sellers', 'الأكثر مبيعاً')} className="max-w-[1360px] mx-auto px-4 sm:px-8 pt-12">
      <div className="flex items-end justify-between">
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight uppercase text-zinc-900 dark:text-zinc-50">
          {t('Best Sellers', 'الأكثر مبيعاً')}
        </h2>
        <button
          type="button"
          onClick={onViewAll}
          className="text-sm font-medium text-[#9A7148] dark:text-[#C8A887] hover:underline cursor-pointer"
        >
          {t('View all', 'عرض الكل')}
        </button>
      </div>
      <div className="mt-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8">
        {list.map((p) => (
          <ProductMiniCard key={p.id} product={p} lang={lang} onSelect={onSelectProduct} onQuickView={onQuickView} />
        ))}
      </div>
      <div className="mt-8 flex justify-center">
        <button
          type="button"
          onClick={onViewAll}
          className="h-11 px-10 rounded-md border border-zinc-900 dark:border-zinc-300 text-xs font-bold tracking-[0.18em] uppercase text-zinc-900 dark:text-zinc-100 hover:bg-zinc-900 hover:text-white dark:hover:bg-zinc-100 dark:hover:text-zinc-950 transition-colors cursor-pointer"
        >
          {t('Shop all best sellers', 'تسوق كل الأكثر مبيعاً')}
        </button>
      </div>
    </section>
  );
}
