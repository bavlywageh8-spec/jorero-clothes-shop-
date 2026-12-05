import { Heart, Menu, Moon, Search, ShoppingBag, Sun, Truck, User, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useRef, useState } from 'react';
import { UI_COPY } from '../data/catalog';
import { CustomerProfile, Language, ThemeMode } from '../types';

interface HeaderProps {
  lang: Language;
  theme: ThemeMode;
  activeNav: string;
  cartCount: number;
  cartPulseKey?: number;
  wishlistCount: number;
  customer: CustomerProfile | null;
  firstOrderFreeShipping?: boolean;
  onToggleTheme: () => void;
  onToggleLang: () => void;
  onOpenSearchPage: () => void;
  onOpenWishlist: () => void;
  onOpenCartPage: () => void;
  onOpenAccount: () => void;
  onTriggerAdmin: () => void;
  onNavigate: (section: 'home' | 'shop' | 'categories' | 'offers') => void;
  onOpenTrackOrder?: () => void;
}

export function Header({
  lang,
  theme,
  activeNav,
  cartCount,
  cartPulseKey = 0,
  wishlistCount,
  customer,
  firstOrderFreeShipping = false,
  onToggleTheme,
  onToggleLang,
  onOpenSearchPage,
  onOpenWishlist,
  onOpenCartPage,
  onOpenAccount,
  onTriggerAdmin,
  onNavigate,
  onOpenTrackOrder,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const logoClicksRef = useRef<{ count: number; lastClick: number }>({
    count: 0,
    lastClick: 0,
  });

  const copy = UI_COPY[lang];

  const navItems: Array<{ id: 'home' | 'shop' | 'categories' | 'offers'; label: string }> = [
    { id: 'home', label: copy.nav.home },
    { id: 'shop', label: copy.nav.shop },
    { id: 'categories', label: copy.nav.categories },
    { id: 'offers', label: copy.nav.offers },
  ];

  const handleLinkClick = (id: 'home' | 'shop' | 'categories' | 'offers') => {
    setMobileMenuOpen(false);
    onNavigate(id);
  };

  const handleLogoClick = () => {
    const now = Date.now();
    if (now - logoClicksRef.current.lastClick > 2400) {
      logoClicksRef.current.count = 1;
    } else {
      logoClicksRef.current.count += 1;
    }
    logoClicksRef.current.lastClick = now;

    if (logoClicksRef.current.count >= 5) {
      logoClicksRef.current.count = 0;
      onTriggerAdmin();
      return;
    }

    handleLinkClick('home');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 dark:border-zinc-800/80 bg-[#FAFAF8]/90 dark:bg-[#09090B]/90 backdrop-blur-md transition-colors duration-200">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single-line serif brand wordmark (5 rapid taps open Admin Login) */}
        <button
          type="button"
          onClick={handleLogoClick}
          className="font-brand text-2xl sm:text-[26px] font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 whitespace-nowrap shrink-0 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A887] rounded-sm"
        >
          jorero
        </button>

        {/* Zone 2: 4 clean single-line navigation links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLinkClick(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A887] rounded-sm ${
                  isActive
                    ? 'text-[#A67C52] dark:text-[#C8A887]'
                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-[1.5px] bg-[#A67C52] dark:bg-[#C8A887]"
                  />
                )}
              </button>
            );
          })}
          {onOpenTrackOrder && (
            <button
              type="button"
              onClick={onOpenTrackOrder}
              className="relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer text-zinc-600 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A887] rounded-sm"
            >
              {lang === 'en' ? 'Track Order' : 'تتبع الطلب'}
            </button>
          )}
        </nav>

        {/* Zone 3: Minimalist interactive storefront affordances */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenSearchPage}
            aria-label="Search catalog"
            className="w-10 h-10 flex items-center justify-center rounded-full text-zinc-700 hover:text-zinc-950 hover:bg-stone-200/60 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-zinc-800/70 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A887]"
          >
            <Search className="w-[18px] h-[18px]" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={onOpenWishlist}
            aria-label="Wishlist"
            className="relative w-10 h-10 flex items-center justify-center rounded-full text-zinc-700 hover:text-zinc-950 hover:bg-stone-200/60 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-zinc-800/70 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A887]"
          >
            <Heart className="w-[18px] h-[18px]" strokeWidth={1.75} />
            {wishlistCount > 0 && (
              <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#C8A887] text-zinc-950 text-[10px] font-semibold flex items-center justify-center tabular-nums">
                {wishlistCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenCartPage}
            aria-label="Shopping bag"
            className="relative w-10 h-10 flex items-center justify-center rounded-full text-zinc-700 hover:text-zinc-950 hover:bg-stone-200/60 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-zinc-800/70 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A887]"
          >
            {cartPulseKey > 0 && (
              <motion.span
                key={`ring-${cartPulseKey}`}
                initial={{ scale: 0.7, opacity: 0.75 }}
                animate={{ scale: 1.9, opacity: 0 }}
                transition={{ duration: 0.55, ease: 'easeOut' }}
                className="absolute inset-0 rounded-full border-2 border-[#C8A887] pointer-events-none"
              />
            )}
            <motion.span
              key={`bag-${cartPulseKey}`}
              initial={cartPulseKey > 0 ? { scale: 1.35, rotate: -10 } : false}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 450, damping: 18 }}
              className="inline-flex items-center justify-center"
            >
              <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.75} />
            </motion.span>
            {cartCount > 0 && (
              <motion.span
                key={`badge-${cartCount}-${cartPulseKey}`}
                initial={cartPulseKey > 0 ? { scale: 1.45 } : false}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#C8A887] text-zinc-950 text-[10px] font-semibold flex items-center justify-center tabular-nums"
              >
                {cartCount}
              </motion.span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenAccount}
            aria-label={customer ? `Account (${customer.name})` : 'Sign in or create account'}
            className={`relative w-10 h-10 flex items-center justify-center rounded-full transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A887] ${
              customer
                ? 'text-[#9A7148] dark:text-[#C8A887] bg-[#C8A887]/15'
                : 'text-zinc-700 hover:text-zinc-950 hover:bg-stone-200/60 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-zinc-800/70'
            }`}
          >
            <User className="w-[18px] h-[18px]" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-10 h-10 flex items-center justify-center rounded-full text-zinc-700 hover:text-zinc-950 hover:bg-stone-200/60 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-zinc-800/70 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A887]"
          >
            {theme === 'dark' ? (
              <Sun className="w-[18px] h-[18px]" strokeWidth={1.75} />
            ) : (
              <Moon className="w-[18px] h-[18px]" strokeWidth={1.75} />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleLang}
            aria-label="Switch language"
            className="h-9 px-2.5 flex items-center justify-center rounded-md text-xs font-medium tracking-wide text-zinc-700 hover:text-zinc-950 hover:bg-stone-200/60 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-zinc-800/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A887]"
          >
            {lang === 'en' ? 'A / EN' : 'EN / A'}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            className="md:hidden w-10 h-10 flex items-center justify-center rounded-full text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A887]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-stone-200 dark:border-zinc-800 bg-[#FAFAF8] dark:bg-[#09090B] px-4 py-3 flex flex-wrap gap-2"
        >
          {navItems.map((item) => {
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLinkClick(item.id)}
                className={`px-3 py-2 text-sm font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#C8A887]/20 text-[#9A7148] dark:text-[#C8A887]'
                    : 'text-zinc-700 dark:text-zinc-300 hover:bg-stone-200/60 dark:hover:bg-zinc-800'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          {onOpenTrackOrder && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenTrackOrder();
              }}
              className="px-3 py-2 text-sm font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer text-zinc-700 dark:text-zinc-300 hover:bg-stone-200/60 dark:hover:bg-zinc-800"
            >
              {lang === 'en' ? 'Track Order' : 'تتبع الطلب'}
            </button>
          )}
        </nav>
      )}

      {firstOrderFreeShipping && (
        <div className="border-t border-[#C8A887]/35 bg-[#C8A887]/15 dark:bg-[#C8A887]/12 text-zinc-900 dark:text-[#DFC3A6]">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-8 h-8 flex items-center justify-center gap-2 text-xs font-semibold">
            <Truck className="w-3.5 h-3.5 text-[#9A7148] dark:text-[#C8A887] shrink-0" />
            <span>
              {lang === 'en'
                ? 'Free shipping on your first order'
                : 'شحن مجاني على أول طلب لك'}
            </span>
          </div>
        </div>
      )}
    </header>
  );
}
