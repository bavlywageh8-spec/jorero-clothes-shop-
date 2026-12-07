import { CheckCircle2, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { Language } from '../types';

interface ReviewThanksViewProps {
  lang: Language;
  onContinueShopping: () => void;
}

export function ReviewThanksView({ lang, onContinueShopping }: ReviewThanksViewProps) {
  return (
    <div className="max-w-[600px] mx-auto px-4 sm:px-8 py-16 sm:py-24">
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="rounded-2xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800/80 p-8 sm:p-12 text-center space-y-5"
      >
        <div className="mx-auto w-16 h-16 rounded-full bg-[#C8A887]/20 border border-[#C8A887]/40 flex items-center justify-center text-[#9A7148] dark:text-[#C8A887]">
          <CheckCircle2 className="w-8 h-8" strokeWidth={1.75} />
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#9A7148] dark:text-[#C8A887]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>jorero</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            {lang === 'en' ? 'Thank you for your review!' : 'شكراً على تقييمك!'}
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-md mx-auto leading-relaxed">
            {lang === 'en'
              ? 'We truly appreciate your feedback. Your thoughts help us keep crafting better essentials for your wardrobe.'
              : 'نقدّر رأيك كثيراً. ملاحظاتك تساعدنا دائماً على تقديم أفضل التصاميم والخامات.'}
          </p>
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={onContinueShopping}
            className="px-7 h-11 rounded-xl bg-[#D1B08E] hover:bg-[#C8A887] text-zinc-950 text-sm font-semibold transition-colors cursor-pointer"
          >
            {lang === 'en' ? 'Back to Store' : 'العودة إلى المتجر'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
