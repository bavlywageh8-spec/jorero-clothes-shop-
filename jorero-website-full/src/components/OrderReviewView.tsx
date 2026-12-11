import { ArrowLeft, Star } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { isJsonResponse, saveLocalReview } from '../lib/staticStore';
import { Language, OrderRecord } from '../types';

interface OrderReviewViewProps {
  lang: Language;
  order: OrderRecord | null;
  onBack: () => void;
  onReviewSubmitted: () => void;
  /** True when the page opens automatically right after the customer placed the order */
  afterOrder?: boolean;
}

export function OrderReviewView({
  lang,
  order,
  onBack,
  onReviewSubmitted,
  afterOrder = false,
}: OrderReviewViewProps) {
  const [stars, setStars] = useState<number>(5);
  const [hoveredStar, setHoveredStar] = useState<number | null>(null);
  const [reviewerName, setReviewerName] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeStars = hoveredStar ?? stars;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const payload = {
      orderId: order?.id || '#JOR12345',
      stars,
      reviewerName: reviewerName.trim() || undefined,
      reviewText: reviewText.trim() || undefined,
    };
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (isJsonResponse(res)) {
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || 'Failed to submit review');
        }
        onReviewSubmitted();
        return;
      }
      saveLocalReview(payload);
      onReviewSubmitted();
    } catch (err) {
      if (err instanceof Error && err.message.includes('Failed to submit')) {
        setError(err.message);
      } else {
        saveLocalReview(payload);
        onReviewSubmitted();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[660px] mx-auto px-4 sm:px-8 py-10 sm:py-14">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>
          {afterOrder
            ? lang === 'en'
              ? 'Skip for now'
              : 'تخطي الآن'
            : lang === 'en'
            ? 'Back to Order'
            : 'العودة للطلب'}
        </span>
      </button>

      {afterOrder && (
        <div className="mb-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          {lang === 'en'
            ? `Your order ${order?.id ?? ''} is confirmed. Thank you for shopping with jorero!`
            : `تم تأكيد طلبك ${order?.id ?? ''}. شكراً لتسوقك مع جوريرو!`}
        </div>
      )}

      <div className="rounded-2xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800/80 p-7 sm:p-10 space-y-7">
        <div className="space-y-1.5">
          {order?.id && (
            <span className="text-xs font-semibold tracking-wider text-[#9A7148] dark:text-[#C8A887] tabular-nums">
              {order.id}
            </span>
          )}
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            {lang === 'en' ? 'Share Your Review' : 'شاركنا تقييمك'}
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {afterOrder
              ? lang === 'en'
                ? 'How was your shopping experience? Rate it with stars. Your name and a comment are optional.'
                : 'كيف كانت تجربة التسوق؟ قيّمها بالنجوم. الاسم والتعليق اختياريان.'
              : lang === 'en'
              ? 'Rate your jorero order with stars. Adding your name or a written comment is completely optional.'
              : 'قيّم طلبك بالنجوم. كتابة اسمك أو تعليقك اختياري تماماً.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Interactive Star Rating */}
          <div>
            <span className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-3">
              {lang === 'en' ? 'Your Rating' : 'تقييمك'}
            </span>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((value) => {
                const filled = value <= activeStars;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-label={`${value} ${value === 1 ? 'star' : 'stars'}`}
                    onMouseEnter={() => setHoveredStar(value)}
                    onMouseLeave={() => setHoveredStar(null)}
                    onClick={() => setStars(value)}
                    className="p-1.5 rounded-lg transition-transform hover:scale-110 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A887]"
                  >
                    <Star
                      className={`w-8 h-8 transition-colors ${
                        filled
                          ? 'fill-[#C8A887] text-[#C8A887]'
                          : 'text-stone-300 dark:text-zinc-700'
                      }`}
                    />
                  </button>
                );
              })}
              <span className="ml-2 text-sm font-semibold tabular-nums text-zinc-700 dark:text-zinc-300">
                {activeStars} / 5
              </span>
            </div>
          </div>

          {/* Optional Name */}
          <div>
            <label
              htmlFor="review-name"
              className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-2"
            >
              {lang === 'en' ? 'Your Name (Optional)' : 'الاسم (اختياري)'}
            </label>
            <input
              id="review-name"
              type="text"
              value={reviewerName}
              onChange={(e) => setReviewerName(e.target.value)}
              placeholder={lang === 'en' ? 'e.g. Nadia H. (optional)' : 'مثال: نادية (اختياري)'}
              className="w-full h-11 px-4 rounded-xl bg-stone-50 dark:bg-[#0D0D10] border border-stone-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#C8A887]"
            />
          </div>

          {/* Optional Review Comment */}
          <div>
            <label
              htmlFor="review-text"
              className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-2"
            >
              {lang === 'en' ? 'Your Review (Optional)' : 'تعليقك (اختياري)'}
            </label>
            <textarea
              id="review-text"
              rows={4}
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder={
                lang === 'en'
                  ? 'Tell us what you loved about the fit or fabric (optional)...'
                  : 'أخبرنا برأيك في الخامة أو المقاس (اختياري)...'
              }
              className="w-full p-4 rounded-xl bg-stone-50 dark:bg-[#0D0D10] border border-stone-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#C8A887] resize-none"
            />
          </div>

          {error && <p className="text-xs text-red-500 dark:text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 rounded-xl bg-[#D1B08E] hover:bg-[#C8A887] text-zinc-950 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            {submitting
              ? '...'
              : lang === 'en'
                ? 'Submit Review'
                : 'إرسال التقييم'}
          </button>
        </form>
      </div>
    </div>
  );
}
