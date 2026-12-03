import { ArrowLeft, ArrowUpRight, ChevronLeft, ChevronRight, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import { useState } from 'react';
import { HERO_SLIDES, UI_COPY } from '../data/catalog';
import { CategoryFilter, Language } from '../types';

interface HeroCarouselProps {
  lang: Language;
  onCtaClick: (filter: CategoryFilter) => void;
}

export function HeroCarousel({ lang, onCtaClick }: HeroCarouselProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const slide = HERO_SLIDES[slideIndex];
  const copy = UI_COPY[lang];
  const isRtl = lang === 'ar';

  const handlePrev = () => {
    setSlideIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const handleNext = () => {
    setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  return (
    <section id="home" className="max-w-[1360px] mx-auto px-4 sm:px-8 pt-4 sm:pt-6">
      {/* Main Hero Frame */}
      <div className="relative w-full min-h-[460px] sm:min-h-[540px] lg:min-h-[580px] rounded-2xl overflow-hidden bg-zinc-950 border border-stone-200/80 dark:border-zinc-800/80">
        {!imgErrors[slide.id] ? (
          <img
            src={slide.image}
            alt={slide.headline[lang]}
            referrerPolicy="no-referrer"
            onError={() => setImgErrors((prev) => ({ ...prev, [slide.id]: true }))}
            className={`absolute inset-0 w-full h-full transition-opacity duration-300 ${
              slide.imageFocusClass || 'object-cover object-center'
            }`}
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-zinc-900 via-zinc-950 to-stone-900" />
        )}

        {/* Measured contrast scrim ensuring >= 4.5:1 text legibility in both themes */}
        <div
          aria-hidden="true"
          className={`absolute inset-0 ${
            isRtl
              ? 'bg-gradient-to-l from-black/90 via-black/55 to-black/15'
              : 'bg-gradient-to-r from-black/90 via-black/55 to-black/15'
          }`}
        />

        {/* Editorial Content */}
        <div className="relative z-10 h-full min-h-[460px] sm:min-h-[540px] lg:min-h-[580px] flex flex-col justify-center px-8 sm:px-14 lg:px-20 max-w-2xl">
          <h1
            className="text-4xl sm:text-5xl lg:text-[64px] font-bold tracking-tight leading-[1.06] text-[#DFC3A6]"
            style={{ textWrap: 'balance' }}
          >
            {slide.headline[lang]}
          </h1>
          <p className="mt-4 sm:mt-5 text-base sm:text-xl text-zinc-200 font-normal leading-relaxed max-w-md">
            {slide.subtitle[lang]}
          </p>
          <div className="mt-7 sm:mt-8">
            <button
              type="button"
              onClick={() => onCtaClick(slide.targetFilter)}
              className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-[#C8A887] hover:bg-[#D6B99B] active:scale-[0.99] text-zinc-950 font-semibold text-sm sm:text-base transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <span>{slide.ctaLabel[lang]}</span>
              {isRtl ? (
                <ArrowLeft className="w-4 h-4" strokeWidth={2} />
              ) : (
                <ArrowUpRight className="w-4 h-4" strokeWidth={2} />
              )}
            </button>
          </div>
        </div>

        {/* Left / Right Carousel Controls */}
        <button
          type="button"
          onClick={handlePrev}
          aria-label="Previous campaign slide"
          className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/50 hover:bg-black/75 border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A887]"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={handleNext}
          aria-label="Next campaign slide"
          className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/50 hover:bg-black/75 border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A887]"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Minimalist Bottom Slide Indicators */}
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
          {HERO_SLIDES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSlideIndex(idx)}
              aria-label={`Go to slide ${idx + 1}`}
              className={`h-1 rounded-full transition-all duration-200 cursor-pointer ${
                idx === slideIndex
                  ? 'w-7 bg-[#C8A887]'
                  : 'w-2.5 bg-white/35 hover:bg-white/60'
              }`}
            />
          ))}
        </div>
      </div>

      {/* 3-Column Trust Proposition Bar matching design */}
      <div className="mt-5 rounded-xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800/80 px-6 py-4 sm:py-5 transition-colors duration-200">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-8">
          <div className="flex items-center sm:justify-center gap-3.5">
            <div className="w-10 h-10 rounded-full border border-stone-200 dark:border-zinc-700/80 flex items-center justify-center text-zinc-700 dark:text-zinc-200 shrink-0">
              <Truck className="w-[18px] h-[18px]" strokeWidth={1.6} />
            </div>
            <div>
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {copy.trust.shippingTitle}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {copy.trust.shippingSub}
              </p>
            </div>
          </div>

          <div className="flex items-center sm:justify-center gap-3.5">
            <div className="w-10 h-10 rounded-full border border-stone-200 dark:border-zinc-700/80 flex items-center justify-center text-zinc-700 dark:text-zinc-200 shrink-0">
              <RotateCcw className="w-[18px] h-[18px]" strokeWidth={1.6} />
            </div>
            <div>
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {copy.trust.returnsTitle}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {copy.trust.returnsSub}
              </p>
            </div>
          </div>

          <div className="flex items-center sm:justify-center gap-3.5">
            <div className="w-10 h-10 rounded-full border border-stone-200 dark:border-zinc-700/80 flex items-center justify-center text-zinc-700 dark:text-zinc-200 shrink-0">
              <ShieldCheck className="w-[18px] h-[18px]" strokeWidth={1.6} />
            </div>
            <div>
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {copy.trust.paymentTitle}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {copy.trust.paymentSub}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
