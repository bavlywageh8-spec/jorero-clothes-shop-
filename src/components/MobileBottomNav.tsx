import { Heart, Search, ShoppingBag, Store, User } from 'lucide-react';
import { Language } from '../types';

interface MobileBottomNavProps {
  lang: Language;
  active: 'shop' | 'wishlist' | 'cart' | 'account' | 'search' | null;
  wishlistCount: number;
  cartCount: number;
  onShop: () => void;
  onWishlist: () => void;
  onCart: () => void;
  onAccount: () => void;
  onSearch: () => void;
}

/** Fixed menu at the bottom of the phone screen: Shop, Wishlist, Cart, Account, Search. */
export function MobileBottomNav({
  lang,
  active,
  wishlistCount,
  cartCount,
  onShop,
  onWishlist,
  onCart,
  onAccount,
  onSearch,
}: MobileBottomNavProps) {
  const t = (en: string, ar: string) => (lang === 'en' ? en : ar);
  const items = [
    { id: 'shop', label: t('Shop', 'تسوق'), icon: Store, onClick: onShop, count: 0 },
    { id: 'wishlist', label: t('Wishlist', 'المفضلة'), icon: Heart, onClick: onWishlist, count: wishlistCount },
    { id: 'cart', label: t('Cart', 'السلة'), icon: ShoppingBag, onClick: onCart, count: cartCount },
    { id: 'account', label: t('Account', 'حسابي'), icon: User, onClick: onAccount, count: 0 },
    { id: 'search', label: t('Search', 'بحث'), icon: Search, onClick: onSearch, count: 0 },
  ] as const;

  return (
    <nav
      aria-label="Mobile menu"
      className="md:hidden fixed inset-x-0 bottom-0 z-40 h-[60px] grid grid-cols-5 bg-white dark:bg-[#0D0D10] border-t border-stone-200 dark:border-zinc-800"
    >
      {items.map(({ id, label, icon: Icon, onClick, count }) => (
        <button
          key={id}
          type="button"
          onClick={onClick}
          aria-label={label}
          className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium cursor-pointer ${
            active === id ? 'text-[#9A7148] dark:text-[#C8A887]' : 'text-zinc-700 dark:text-zinc-300'
          }`}
        >
          <span className="relative">
            <Icon className="w-5 h-5" strokeWidth={1.75} />
            {count > 0 && (
              <span className="absolute -top-2 -end-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#C8A887] text-zinc-950 text-[10px] font-bold flex items-center justify-center tabular-nums">
                {count}
              </span>
            )}
          </span>
          {label}
        </button>
      ))}
    </nav>
  );
}
