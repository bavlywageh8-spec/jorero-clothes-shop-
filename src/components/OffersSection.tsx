import { Check, User } from 'lucide-react';
import { UI_COPY } from '../data/catalog';
import { CustomerProfile, Language } from '../types';

interface OffersSectionProps {
  lang: Language;
  promoApplied: boolean;
  promoCode: string;
  promoDiscountPercent: number;
  customer: CustomerProfile | null;
  onApplySeasonalOffer: () => void;
  onOpenAccount: () => void;
}

export function OffersSection({
  lang,
  promoApplied,
  promoCode,
  promoDiscountPercent,
  customer,
  onApplySeasonalOffer,
  onOpenAccount,
}: OffersSectionProps) {
  const copy = UI_COPY[lang];

  return (
    <section
      id="offers"
      className="max-w-[1360px] mx-auto px-4 sm:px-8 pt-6 pb-16"
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Left: Seasonal Bundle Offer */}
        <div className="rounded-2xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800/80 p-7 sm:p-9 flex flex-col justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-[#9A7148] dark:text-[#C8A887]">
              {copy.sections.offerKicker}
            </p>
            <h3 className="mt-2 text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              {lang === 'en'
                ? `${promoDiscountPercent}% off with code ${promoCode}`
                : `خصم ${promoDiscountPercent}٪ باستخدام كود ${promoCode}`}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 max-w-lg">
              {copy.sections.offerDesc}
            </p>
          </div>

          <div>
            <button
              type="button"
              onClick={onApplySeasonalOffer}
              className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                promoApplied
                  ? 'bg-zinc-900 text-white dark:bg-zinc-800 dark:text-[#C8A887]'
                  : 'bg-[#C8A887] hover:bg-[#D6B99B] text-zinc-950'
              }`}
            >
              {promoApplied && <Check className="w-4 h-4" />}
              <span>
                {promoApplied ? copy.sections.offerApplied : copy.sections.offerBtn}
              </span>
            </button>
          </div>
        </div>

        {/* Right: Customer Accounts Entry (replaces Track Order box) */}
        <div className="rounded-2xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800/80 p-7 sm:p-9 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center gap-2">
              <User className="w-5 h-5 text-[#9A7148] dark:text-[#C8A887]" strokeWidth={1.75} />
              <p className="text-xs font-medium text-[#9A7148] dark:text-[#C8A887]">
                {copy.sections.accountKicker}
              </p>
            </div>
            <h3 className="mt-2 text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              {customer
                ? lang === 'en'
                  ? `Welcome, ${customer.name}`
                  : `مرحباً، ${customer.name}`
                : copy.sections.accountTitle}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 max-w-lg">
              {customer
                ? customer.email
                : copy.sections.accountDesc}
            </p>
          </div>

          <div>
            <button
              type="button"
              onClick={onOpenAccount}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-zinc-900 dark:bg-[#C8A887] text-white dark:text-zinc-950 hover:opacity-90 text-sm font-semibold transition-opacity cursor-pointer"
            >
              {customer ? copy.sections.accountViewBtn : copy.sections.accountLoginBtn}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
