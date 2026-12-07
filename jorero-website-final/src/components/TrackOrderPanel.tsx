import { Check, Star } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { formatEgp } from '../data/catalog';
import { isJsonResponse, lookupLocalOrder } from '../lib/staticStore';
import { Language, OrderRecord } from '../types';

interface TrackOrderPanelProps {
  lang: Language;
  /** The order to show first (for example the one the customer just placed). */
  initialOrder: OrderRecord | null;
  /** Orders that belong to the signed-in customer. They appear as quick buttons. */
  myOrders?: OrderRecord[];
  /** 'page' = standalone page card colours, 'profile' = colours used inside the profile. */
  tone?: 'page' | 'profile';
  onOpenReview: (order: OrderRecord) => void;
}

const normalizeId = (id: string) => id.trim().toUpperCase().replace(/^#/, '');

/** Cardboard parcel drawn as SVG so it needs no image file. */
function ParcelIllustration() {
  return (
    <svg viewBox="0 0 128 128" className="w-32 h-32" aria-hidden="true">
      <ellipse cx="64" cy="116" rx="40" ry="7" fill="#000" opacity="0.25" />
      <polygon points="64,14 112,38 64,62 16,38" fill="#E2C59C" />
      <polygon points="16,38 64,62 64,114 16,90" fill="#B8935F" />
      <polygon points="112,38 64,62 64,114 112,90" fill="#9A7648" />
      <polygon points="34,29 46,23 94,47 82,53" fill="#F1DDBC" opacity="0.9" />
      <polygon points="64,62 64,114 76,108 76,56" fill="#F1DDBC" opacity="0.18" />
    </svg>
  );
}

export function TrackOrderPanel({
  lang,
  initialOrder,
  myOrders = [],
  tone = 'page',
  onOpenReview,
}: TrackOrderPanelProps) {
  const t = (en: string, ar: string) => (lang === 'en' ? en : ar);

  const [query, setQuery] = useState(initialOrder?.id || myOrders[0]?.id || '#JOR12345');
  const [order, setOrder] = useState<OrderRecord | null>(initialOrder || myOrders[0] || null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const cardClass =
    tone === 'profile'
      ? 'bg-stone-50/70 dark:bg-[#141418] border border-stone-200 dark:border-zinc-800/80'
      : 'bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800/80';
  const inputClass =
    tone === 'profile'
      ? 'bg-stone-50 dark:bg-[#0D0D10]'
      : 'bg-stone-50 dark:bg-[#0D0D10]';

  const notFound = t(
    'No order found with that number. Try #JOR12345.',
    'لم يتم العثور على طلب بهذا الرقم. جرب #JOR12345.'
  );

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    setError(null);

    // 1. The customer's own orders are checked first (works without any server).
    const mine = myOrders.find((o) => normalizeId(o.id) === normalizeId(q));
    if (mine) {
      setOrder(mine);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/orders/lookup/${encodeURIComponent(q)}`);
      if (isJsonResponse(res)) {
        if (!res.ok) {
          setOrder(null);
          setError(notFound);
          return;
        }
        const data = await res.json();
        setOrder(data.order);
        return;
      }
      const localMatch = lookupLocalOrder(q);
      if (localMatch) {
        setOrder(localMatch);
      } else {
        setOrder(null);
        setError(notFound);
      }
    } catch {
      const localMatch = lookupLocalOrder(q);
      if (localMatch) {
        setOrder(localMatch);
      } else {
        setOrder(null);
        setError(t('Unable to check order status right now.', 'تعذر التحقق من حالة الطلب حالياً.'));
      }
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    { num: 1, label: t('Order Placed', 'تم الطلب') },
    { num: 2, label: t('Processing', 'قيد التجهيز') },
    { num: 3, label: t('Shipped', 'تم الشحن') },
    { num: 4, label: t('Delivered', 'تم التسليم') },
  ];
  const activeStep = order?.statusStep ?? 0;

  return (
    <div className="space-y-6">
      {/* Track Your Order card */}
      <div
        className={`rounded-2xl ${cardClass} p-6 sm:p-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-center`}
      >
        <div className="md:col-span-8 space-y-4">
          <h1 className="text-2xl sm:text-3xl font-bold text-zinc-900 dark:text-zinc-50">
            {t('Track Your Order', 'تتبع طلبك')}
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {t('Enter Order Number', 'أدخل رقم الطلب')}
          </p>

          <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="#JOR12345"
              className={`flex-1 h-11 px-4 rounded-xl ${inputClass} border border-stone-300 dark:border-zinc-700 text-sm tabular-nums text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#C8A887]`}
            />
            <button
              type="submit"
              disabled={loading}
              className="px-6 h-11 rounded-xl bg-[#D1B08E] hover:bg-[#C8A887] text-zinc-950 text-sm font-semibold whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              {loading ? '...' : t('Track Order', 'تتبع الطلب')}
            </button>
          </form>

          {myOrders.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                {t('Your orders:', 'طلباتك:')}
              </span>
              {myOrders.map((ord) => (
                <button
                  key={ord.id}
                  type="button"
                  onClick={() => {
                    setQuery(ord.id);
                    setOrder(ord);
                    setError(null);
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold tabular-nums border transition-colors cursor-pointer ${
                    order?.id === ord.id
                      ? 'border-[#C8A887] bg-[#C8A887]/15 text-[#9A7148] dark:text-[#DFC3A6]'
                      : 'border-stone-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-400'
                  }`}
                >
                  {ord.id}
                </button>
              ))}
            </div>
          )}

          {error && <p className="text-xs text-amber-600 dark:text-amber-400">{error}</p>}
        </div>

        <div className="md:col-span-4 flex items-center justify-center">
          <div className="flex flex-col items-center gap-1">
            <ParcelIllustration />
            <span className="text-[10px] font-semibold tracking-wider text-zinc-600 dark:text-zinc-400 tabular-nums">
              {order?.id || '#JOR12345'}
            </span>
          </div>
        </div>
      </div>

      {/* 4-step progress + order details */}
      {order && (
        <div className={`rounded-2xl ${cardClass} p-6 sm:p-10 space-y-8`}>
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

          {order.items.length > 0 && (
            <ul className="pt-4 border-t border-stone-200 dark:border-zinc-800 space-y-3">
              {order.items.map((item, idx) => (
                <li key={`${item.name}-${item.size}-${idx}`} className="flex items-center gap-3">
                  {item.image && (
                    <img
                      src={item.image}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="w-12 h-14 rounded-lg object-cover bg-[#1C1C20] border border-stone-200 dark:border-zinc-800"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                      {item.name}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {t('Size', 'المقاس')} {item.size} × {item.quantity}
                    </p>
                  </div>
                  <span className="text-sm tabular-nums text-zinc-700 dark:text-zinc-300">
                    {formatEgp(item.priceEgp * item.quantity, lang)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <div className="pt-4 border-t border-stone-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
              {t('How was your experience with this order?', 'كيف كانت تجربتك مع هذا الطلب؟')}
            </p>
            <button
              type="button"
              onClick={() => onOpenReview(order)}
              className="inline-flex items-center justify-center gap-2 px-5 h-10 rounded-xl bg-[#C8A887] hover:bg-[#D6B99B] text-zinc-950 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Star className="w-4 h-4 fill-zinc-950" />
              <span>{t('Write a Review', 'اكتب تقييمك')}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
