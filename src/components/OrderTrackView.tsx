import { ArrowLeft, Check, Package, Star } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { formatEgp } from '../data/catalog';
import { isJsonResponse, lookupLocalOrder } from '../lib/staticStore';
import { Language, OrderRecord } from '../types';

interface OrderTrackViewProps {
  lang: Language;
  initialOrder: OrderRecord | null;
  onBack: () => void;
  onOpenReview: (order: OrderRecord) => void;
}

export function OrderTrackView({ lang, initialOrder, onBack, onOpenReview }: OrderTrackViewProps) {
  const [query, setQuery] = useState(initialOrder?.id || '#JOR12345');
  const [order, setOrder] = useState<OrderRecord | null>(initialOrder);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/orders/lookup/${encodeURIComponent(query.trim())}`);
      if (isJsonResponse(res)) {
        if (!res.ok) {
          setOrder(null);
          setError(
            lang === 'en'
              ? 'No order found with that number. Try #JOR12345.'
              : 'لم يتم العثور على طلب بهذا الرقم. جرب #JOR12345.'
          );
          return;
        }
        const data = await res.json();
        setOrder(data.order);
        return;
      }
      const localMatch = lookupLocalOrder(query.trim());
      if (localMatch) {
        setOrder(localMatch);
      } else {
        setOrder(null);
        setError(
          lang === 'en'
            ? 'No order found with that number. Try #JOR12345.'
            : 'لم يتم العثور على طلب بهذا الرقم. جرب #JOR12345.'
        );
      }
    } catch {
      const localMatch = lookupLocalOrder(query.trim());
      if (localMatch) {
        setOrder(localMatch);
      } else {
        setError('Unable to check order status right now.');
      }
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    { num: 1, label: lang === 'en' ? 'Order Placed' : 'تم الطلب' },
    { num: 2, label: lang === 'en' ? 'Processing' : 'قيد التجهيز' },
    { num: 3, label: lang === 'en' ? 'Shipped' : 'تم الشحن' },
    { num: 4, label: lang === 'en' ? 'Delivered' : 'تم التسليم' },
  ];

  const activeStep = order?.statusStep ?? 4;

  return (
    <div className="max-w-[980px] mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{lang === 'en' ? 'Back' : 'رجوع'}</span>
      </button>

      {/* Top Track Your Order Card matching Image 6 */}
      <div className="rounded-2xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800/80 p-6 sm:p-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-8 space-y-4">
          <h1 className="text-2xl sm:text-3xl font-bold text-zinc-900 dark:text-zinc-50">
            {lang === 'en' ? 'Track Your Order' : 'تتبع طلبك'}
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {lang === 'en' ? 'Enter Order Number' : 'أدخل رقم الطلب'}
          </p>

          <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="#JOR12345"
              className="flex-1 h-11 px-4 rounded-xl bg-stone-50 dark:bg-[#0D0D10] border border-stone-300 dark:border-zinc-700 text-sm tabular-nums text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#C8A887]"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-6 h-11 rounded-xl bg-[#D1B08E] hover:bg-[#C8A887] text-zinc-950 text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              {loading ? '...' : lang === 'en' ? 'Track Order' : 'تتبع الطلب'}
            </button>
          </form>

          {error && <p className="text-xs text-amber-600 dark:text-amber-400">{error}</p>}
        </div>

        <div className="md:col-span-4 flex items-center justify-center">
          <div className="w-32 h-32 rounded-2xl bg-gradient-to-br from-[#C8A887]/25 to-[#8C6D4D]/15 border border-[#C8A887]/30 flex flex-col items-center justify-center gap-2">
            <Package className="w-12 h-12 text-[#9A7148] dark:text-[#C8A887]" strokeWidth={1.5} />
            <span className="text-[10px] font-semibold tracking-wider text-zinc-600 dark:text-zinc-400 tabular-nums">
              {order?.id || '#JOR12345'}
            </span>
          </div>
        </div>
      </div>

      {/* Horizontal 4-Step Progress Bar matching Image 6 */}
      {order && (
        <div className="rounded-2xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800/80 p-6 sm:p-10 space-y-8">
          <div className="flex items-center justify-between max-w-2xl mx-auto">
            {steps.map((s, idx) => {
              const done = s.num <= activeStep;
              return (
                <div key={s.num} className="flex items-center flex-1 last:flex-none">
                  <div className="flex flex-col items-center gap-2.5 text-center">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                        done
                          ? 'bg-[#4D9E4D] text-white'
                          : 'bg-stone-200 dark:bg-zinc-800 text-zinc-400'
                      }`}
                    >
                      <Check className="w-5 h-5" strokeWidth={2.5} />
                    </div>
                    <span
                      className={`text-xs font-semibold whitespace-nowrap ${
                        done
                          ? 'text-zinc-900 dark:text-zinc-100'
                          : 'text-zinc-400 dark:text-zinc-500'
                      }`}
                    >
                      {s.label}
                    </span>
                  </div>
                  {idx < steps.length - 1 && (
                    <div
                      className={`flex-1 h-0.5 mx-2 sm:mx-4 -mt-6 ${
                        s.num < activeStep ? 'bg-[#4D9E4D]' : 'bg-stone-200 dark:bg-zinc-800'
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-6 border-t border-stone-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm">
            <div>
              <p className="font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                {order.id} · {order.customerName}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                {order.address} · {order.createdAt}
              </p>
            </div>
            <p className="text-base font-bold tabular-nums text-zinc-900 dark:text-zinc-50">
              {formatEgp(order.totalEgp, lang)}
            </p>
          </div>

          <div className="pt-4 border-t border-stone-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
              {lang === 'en'
                ? 'How was your experience with this order?'
                : 'كيف كانت تجربتك مع هذا الطلب؟'}
            </p>
            <button
              type="button"
              onClick={() => onOpenReview(order)}
              className="inline-flex items-center justify-center gap-2 px-5 h-10 rounded-xl bg-[#C8A887] hover:bg-[#D6B99B] text-zinc-950 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Star className="w-4 h-4 fill-zinc-950" />
              <span>{lang === 'en' ? 'Write a Review' : 'اكتب تقييمك'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
