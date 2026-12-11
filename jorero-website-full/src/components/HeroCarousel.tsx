import { ArrowLeft, ArrowUpRight, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import { CSSProperties, useState } from 'react';
import { HERO_SLIDES, UI_COPY } from '../data/catalog';
import { CategoryFilter, Language } from '../types';

interface HeroCarouselProps {
  lang: Language;
  onCtaClick: (filter: CategoryFilter) => void;
}

/**
 * Single full-width hero. The photo has no frame or banner: its edges fade into the
 * page background, so it looks like part of the page. No arrows or slide dots.
 */
export function HeroCarousel({ lang, onCtaClick }: HeroCarouselProps) {
  const [imgError, setImgError] = useState(false);
  const slide = HERO_SLIDES[0];
  const copy = UI_COPY[lang];
  const isRtl = lang === 'ar';

  // Fade the photo out on the text side and at the top and bottom edges.
  // In Arabic the whole photo is mirrored, so the same mask works on the other side.
  const side = 'to right';
  const mask = `linear-gradient(${side}, transparent 0%, rgba(0,0,0,0.55) 24%, #000 52%), linear-gradient(to bottom, transparent 0%, #000 18%, #000 70%, transparent 100%)`;
  const maskStyle: CSSProperties = {
    WebkitMaskImage: mask,
    maskImage: mask,
    WebkitMaskComposite: 'source-in',
    maskComposite: 'intersect',
    ...(isRtl ? { transform: 'scaleX(-1)' } : {}),
  };

  const trust = [
    { icon: Truck, title: copy.trust.shippingTitle, sub: copy.trust.shippingSub },
    { icon: RotateCcw, title: copy.trust.returnsTitle, sub: copy.trust.returnsSub },
    { icon: ShieldCheck, title: copy.trust.paymentTitle, sub: copy.trust.paymentSub },
  ];

  return (
    <section id="home" className="relative isolate overflow-hidden bg-[#09090B] text-white">
      {!imgError && (
        <img
          src={slide.image}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          style={maskStyle}
          className={`pointer-events-none absolute inset-y-0 end-0 w-full md:w-[72%] h-full object-cover object-[72%_28%] -z-10`}
        />
      )}
      {/* Keeps the headline readable on phones where the photo sits behind the text */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 -z-10 md:hidden ${
          isRtl
            ? 'bg-gradient-to-l from-[#09090B]/90 via-[#09090B]/55 to-transparent'
            : 'bg-gradient-to-r from-[#09090B]/90 via-[#09090B]/55 to-transparent'
        }`}
      />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-28 -z-10 bg-gradient-to-t from-[#09090B] to-transparent" />

      <div className="max-w-[1360px] mx-auto px-4 sm:px-8 pt-14 sm:pt-20 lg:pt-24">
        <div className="min-h-[360px] sm:min-h-[430px] lg:min-h-[480px] flex flex-col justify-center max-w-xl">
          <h1
            className="text-5xl sm:text-6xl lg:text-[76px] font-bold tracking-tight leading-[1.04] text-[#E9D3BA]"
            style={{ textWrap: 'balance' }}
          >
            {slide.headline[lang]}
          </h1>
          <p className="mt-5 text-base sm:text-xl text-zinc-200 leading-relaxed max-w-md">
            {slide.subtitle[lang]}
          </p>
          <div className="mt-8">
            <button
              type="button"
              onClick={() => onCtaClick(slide.targetFilter)}
              className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#D1B08E] hover:bg-[#DFC3A6] active:scale-[0.99] text-zinc-950 font-semibold text-sm sm:text-base transition-all duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <span>{slide.ctaLabel[lang]}</span>
              {isRtl ? <ArrowLeft className="w-4 h-4" strokeWidth={2} /> : <ArrowUpRight className="w-4 h-4" strokeWidth={2} />}
            </button>
          </div>
        </div>

        <div className="pb-8 sm:pb-10 pt-6">
          <div className="rounded-2xl bg-white/[0.06] backdrop-blur-sm border border-white/10 px-5 sm:px-8 py-4 sm:py-5 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-8">
            {trust.map(({ icon: Icon, title, sub }) => (
              <div key={title} className="flex items-center sm:justify-center gap-3.5">
                <div className="w-10 h-10 rounded-full border border-white/20 flex items-center justify-center text-zinc-100 shrink-0">
                  <Icon className="w-[18px] h-[18px]" strokeWidth={1.6} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-zinc-50">{title}</p>
                  <p className="text-xs text-zinc-400">{sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
