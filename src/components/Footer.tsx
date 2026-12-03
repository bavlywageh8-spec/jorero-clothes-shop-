import { ArrowLeft, ArrowRight, Instagram, MapPin } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { UI_COPY } from '../data/catalog';
import { Language } from '../types';

interface FooterProps {
  lang: Language;
  onNavigate: (section: 'home' | 'shop' | 'categories' | 'offers') => void;
  onOpenTrackOrder: () => void;
  onOpenSupportChat: () => void;
  onOpenPrivacy: () => void;
  onOpenTerms: () => void;
  onShowToast: (msg: string) => void;
}

const SOCIAL_LINKS = {
  facebook: 'https://facebook.com/share/1ByaJ3HndU/?mibextid=wwXIfr',
  instagram: 'https://www.instagram.com/jorero.o?fqnt=aDcyYTF1ZGF5YjZt',
  maps: 'https://www.google.com/maps/place/9-13+Dr+Rashad+Shafeek,+Dana+Al+Gadidah+WA+Izbat+Al+Westaneyah,+El+Raml+2,+Alexandria+Governorate/@31.2387318,29.9892568,19.7z/data=!4m6!3m5!1s0x14f5dadb13e4db1d:0xaf8c4b1dc50465ed!8m2!3d31.2390809!4d29.9896357!16s%2Fg%2F11c65z915d?entry=ttu&g_ep=EgoyMDI2MTEzMC4wIKXMDSoASAFQAw%3D%3D',
};

export function Footer({
  lang,
  onNavigate,
  onOpenTrackOrder,
  onOpenSupportChat,
  onOpenPrivacy,
  onOpenTerms,
  onShowToast,
}: FooterProps) {
  const isRtl = lang === 'ar';
  const copy = UI_COPY[lang];
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const labels = {
    tagline:
      lang === 'en'
        ? 'Wear your mood. Minimalist studio essentials.'
        : 'ارتدِ مزاجك. أساسيات أزياء بسيطة بتفاصيل دقيقة.',
    quickLinks: lang === 'en' ? 'Quick Links' : 'روابط سريعة',
    customerCare: lang === 'en' ? 'Customer Care' : 'خدمة العملاء',
    stayUpdated: lang === 'en' ? 'Stay Updated' : 'اشترك ليصلك الجديد',
    stayUpdatedSub:
      lang === 'en'
        ? 'Subscribe for new arrivals, exclusive offers and updates.'
        : 'اشترك للحصول على أحدث القطع والعروض الحصرية والتحديثات.',
    emailPlaceholder: lang === 'en' ? 'Your email address' : 'البريد الإلكتروني',
    subscribedMsg:
      lang === 'en'
        ? 'Thanks for subscribing to jorero updates.'
        : 'شكراً لاشتراكك في تحديثات جوريرو.',
    invalidEmail:
      lang === 'en'
        ? 'Please enter a valid email address.'
        : 'يرجى إدخال بريد إلكتروني صحيح.',
    deliveryInfo: lang === 'en' ? 'Track Order & Delivery' : 'تتبع الطلب والتوصيل',
    orderSupport: lang === 'en' ? 'Order Support' : 'دعم الطلبات',
    storeLocation: lang === 'en' ? 'Store Location' : 'موقع المتجر',
    terms: lang === 'en' ? 'Privacy & Terms' : 'الخصوصية والشروط',
  };

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned || !cleaned.includes('@')) {
      onShowToast(labels.invalidEmail);
      return;
    }
    setSubscribed(true);
    setEmail('');
    onShowToast(labels.subscribedMsg);
  };

  return (
    <footer className="border-t border-stone-200 dark:border-zinc-800/80 bg-white/80 dark:bg-[#050507] text-zinc-700 dark:text-zinc-300 transition-colors">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-8 pt-12 pb-5">
        {/* Top 4-Column Layout */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 pb-10">
          {/* Column 1: Brand + Tagline + Social Icons */}
          <div className="lg:col-span-4 space-y-4">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="font-brand text-2xl sm:text-[26px] font-bold tracking-tight text-zinc-900 dark:text-zinc-50 hover:text-[#9A7148] dark:hover:text-[#C8A887] transition-colors cursor-pointer"
            >
              jorero
            </button>

            <p className="text-sm text-zinc-500 dark:text-zinc-400 max-w-xs leading-relaxed">
              {labels.tagline}
            </p>

            <div className="flex items-center gap-3 pt-1">
              <a
                href={SOCIAL_LINKS.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="jorero on Facebook"
                className="w-10 h-10 rounded-full border border-stone-300 dark:border-zinc-800 bg-white dark:bg-[#0D0D10] text-zinc-700 dark:text-zinc-300 hover:border-[#C8A887] hover:text-[#9A7148] dark:hover:text-[#C8A887] flex items-center justify-center transition-colors"
              >
                <svg
                  className="w-4 h-4 fill-current"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M13.5 22v-8h2.7l.4-3.1h-3.1V8.9c0-.9.3-1.5 1.5-1.5h1.7V4.6c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.3H7.6V14h2.7v8h3.2z" />
                </svg>
              </a>

              <a
                href={SOCIAL_LINKS.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="jorero on Instagram"
                className="w-10 h-10 rounded-full border border-stone-300 dark:border-zinc-800 bg-white dark:bg-[#0D0D10] text-zinc-700 dark:text-zinc-300 hover:border-[#C8A887] hover:text-[#9A7148] dark:hover:text-[#C8A887] flex items-center justify-center transition-colors"
              >
                <Instagram className="w-4 h-4" strokeWidth={1.8} />
              </a>

              <a
                href={SOCIAL_LINKS.maps}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="jorero Store Location on Google Maps"
                className="w-10 h-10 rounded-full border border-stone-300 dark:border-zinc-800 bg-white dark:bg-[#0D0D10] text-zinc-700 dark:text-zinc-300 hover:border-[#C8A887] hover:text-[#9A7148] dark:hover:text-[#C8A887] flex items-center justify-center transition-colors"
              >
                <MapPin className="w-4 h-4" strokeWidth={1.8} />
              </a>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {labels.quickLinks}
            </h3>
            <ul className="space-y-2.5 text-sm text-zinc-500 dark:text-zinc-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
                >
                  {copy.nav.home}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('categories')}
                  className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
                >
                  {copy.nav.categories}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('shop')}
                  className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
                >
                  {copy.nav.shop}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('offers')}
                  className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
                >
                  {copy.nav.offers}
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Customer Care */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {labels.customerCare}
            </h3>
            <ul className="space-y-2.5 text-sm text-zinc-500 dark:text-zinc-400">
              <li>
                <button
                  type="button"
                  onClick={onOpenTrackOrder}
                  className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
                >
                  {labels.deliveryInfo}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenSupportChat}
                  className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
                >
                  {labels.orderSupport}
                </button>
              </li>
              <li>
                <a
                  href={SOCIAL_LINKS.maps}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
                >
                  {labels.storeLocation}
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: Stay Updated Newsletter */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {labels.stayUpdated}
            </h3>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
              {labels.stayUpdatedSub}
            </p>
            <form onSubmit={handleSubscribe}>
              <div className="flex items-center h-12 rounded-full border border-stone-300 dark:border-zinc-800 bg-white dark:bg-[#0D0D10] pl-4 pr-1.5 focus-within:ring-2 focus-within:ring-[#C8A887] transition-shadow">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (subscribed) setSubscribed(false);
                  }}
                  placeholder={labels.emailPlaceholder}
                  aria-label={labels.emailPlaceholder}
                  className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label={labels.stayUpdated}
                  className="w-9 h-9 rounded-full bg-[#C8A887] text-zinc-950 flex items-center justify-center shrink-0 hover:bg-[#D6B99B] transition-colors cursor-pointer"
                >
                  {isRtl ? (
                    <ArrowLeft className="w-4 h-4" />
                  ) : (
                    <ArrowRight className="w-4 h-4" />
                  )}
                </button>
              </div>
              {subscribed && (
                <p className="mt-2 text-xs font-medium text-[#9A7148] dark:text-[#C8A887]">
                  {labels.subscribedMsg}
                </p>
              )}
            </form>
          </div>
        </div>

        {/* Hairline Divider & Bottom Legal + Credit Row */}
        <div className="border-t border-stone-200 dark:border-zinc-800/80 pt-6">
          <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-4 text-xs text-zinc-500 dark:text-zinc-400">
            <span className="text-center md:text-left">{copy.footer.rights}</span>

            <div className="flex flex-wrap items-center justify-center gap-5">
              <button
                type="button"
                onClick={onOpenTerms}
                className="hover:text-zinc-900 dark:hover:text-zinc-100 underline underline-offset-4 cursor-pointer"
              >
                {copy.footer.terms}
              </button>
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="hover:text-zinc-900 dark:hover:text-zinc-100 underline underline-offset-4 cursor-pointer"
              >
                {copy.footer.privacy}
              </button>
            </div>

            <div dir="ltr" className="flex items-center justify-center md:justify-end">
              <p className="text-xs font-medium text-[#9A7148] dark:text-[#C8A887]">
                Designed by Bavly Wageh
              </p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
