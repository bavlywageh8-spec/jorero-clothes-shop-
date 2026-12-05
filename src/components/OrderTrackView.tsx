import { ArrowLeft } from 'lucide-react';
import { Language, OrderRecord } from '../types';
import { TrackOrderPanel } from './TrackOrderPanel';

interface OrderTrackViewProps {
  lang: Language;
  initialOrder: OrderRecord | null;
  onBack: () => void;
  onOpenReview: (order: OrderRecord) => void;
}

/** Standalone tracking page for guests. Signed-in customers track inside their profile. */
export function OrderTrackView({ lang, initialOrder, onBack, onOpenReview }: OrderTrackViewProps) {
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

      <TrackOrderPanel
        lang={lang}
        initialOrder={initialOrder}
        tone="page"
        onOpenReview={onOpenReview}
      />
    </div>
  );
}
