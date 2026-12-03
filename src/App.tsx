/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AccountView } from './components/AccountView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { AdminLoginView } from './components/AdminLoginView';
import { CartView } from './components/CartView';
import { CheckoutView } from './components/CheckoutView';
import { Header } from './components/Header';
import { HeroCarousel } from './components/HeroCarousel';
import { OffersSection } from './components/OffersSection';
import { OffersView } from './components/OffersView';
import { OrderReviewView } from './components/OrderReviewView';
import { OrderTrackView } from './components/OrderTrackView';
import { PrivacyPolicyModal } from './components/PrivacyPolicyModal';
import { ProductDetailView } from './components/ProductDetailView';
import { ProductGrid } from './components/ProductGrid';
import { ReviewThanksView } from './components/ReviewThanksView';
import { ShopSearchView } from './components/ShopSearchView';
import { SupportChatWidget } from './components/SupportChatWidget';
import { WishlistDrawer } from './components/WishlistDrawer';
import { PRODUCTS, UI_COPY } from './data/catalog';
import {
  AppView,
  CartItem,
  CategoryFilter,
  CustomerProfile,
  GarmentSize,
  Language,
  OrderRecord,
  Product,
  StoreSettings,
  ThemeMode,
} from './types';

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof window === 'undefined') return 'dark';
    const stored = window.localStorage.getItem('jorero-theme');
    return stored === 'light' ? 'light' : 'dark';
  });

  const [lang, setLang] = useState<Language>('en');
  const [appView, setAppView] = useState<AppView>('store');
  const [activeNav, setActiveNav] = useState<string>('home');
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('all');
  const [shopInitialTab, setShopInitialTab] = useState<
    'all' | 'men' | 'women' | 'jackets' | 't-shirts' | 'hoodies' | 'pants'
  >('all');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');

  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>({
    storeName: 'jorero',
    freeShippingThresholdEgp: 1000,
    promoCode: 'MOOD15',
    promoDiscountPercent: 15,
    promoEnabled: true,
    supportEmail: 'studio@jorero.com',
  });

  const [wishlistIds, setWishlistIds] = useState<string[]>(['jrr-hoodie-obsidian']);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartPulseKey, setCartPulseKey] = useState(0);
  const [addedCartBanner, setAddedCartBanner] = useState<{
    name: string;
    size: GarmentSize;
    image: string;
  } | null>(null);
  const [promoApplied, setPromoApplied] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [trackedOrder, setTrackedOrder] = useState<OrderRecord | null>(null);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [customerOrders, setCustomerOrders] = useState<OrderRecord[]>([]);

  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string>('');

  const copy = UI_COPY[lang];

  const syncStorefront = useCallback(async () => {
    try {
      const res = await fetch('/api/storefront');
      if (!res.ok) return;
      const json = await res.json();
      if (Array.isArray(json.products)) setProducts(json.products);
      if (json.settings) setStoreSettings(json.settings);
    } catch {
      // Keep initial catalog if offline
    }
  }, []);

  useEffect(() => {
    syncStorefront();
  }, [syncStorefront]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem('jorero-theme', theme);
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    if (!addedCartBanner) return;
    const timer = window.setTimeout(() => setAddedCartBanner(null), 2400);
    return () => window.clearTimeout(timer);
  }, [addedCartBanner]);

  const fetchCustomerAccount = useCallback(async (token: string) => {
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const json = await res.json();
      if (json.customer) setCustomer(json.customer);
      if (Array.isArray(json.orders)) setCustomerOrders(json.orders);
    } catch {
      // Ignore transient failure
    }
  }, []);

  const homeProducts = useMemo(() => {
    const list = products.filter((product) => {
      if (activeCategory === 'all') return true;
      if (activeCategory === 'offers') return product.isOffer;
      return product.category === activeCategory;
    });
    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.priceEgp - b.priceEgp);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.priceEgp - a.priceEgp);
    return list;
  }, [products, activeCategory, sortBy]);

  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  const handleToggleWishlist = (productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const handleAddToCart = (
    product: Product,
    size: GarmentSize,
    quantity = 1,
    colorLabel?: string
  ) => {
    setCartItems((prev) => {
      const existing = prev.find(
        (item) => item.productId === product.id && item.size === size
      );
      if (existing) {
        return prev.map((item) =>
          item.productId === product.id && item.size === size
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          size,
          colorLabel: colorLabel || product.colorName[lang],
          quantity,
        },
      ];
    });
    setCartPulseKey((prev) => prev + 1);
    setAddedCartBanner({
      name: product.name[lang],
      size,
      image: product.image,
    });
  };

  const handleUpdateQty = (productId: string, size: GarmentSize, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.productId === productId && item.size === size
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveCartItem = (productId: string, size: GarmentSize) => {
    setCartItems((prev) =>
      prev.filter((item) => !(item.productId === productId && item.size === size))
    );
  };

  const handleApplyPromo = (code: string): boolean => {
    if (
      storeSettings.promoEnabled &&
      code.toUpperCase() === storeSettings.promoCode.toUpperCase()
    ) {
      setPromoApplied(true);
      showToast(copy.sections.offerApplied);
      return true;
    }
    return false;
  };

  const handlePlaceOrder = async (orderInput: {
    customerName: string;
    phone: string;
    address: string;
    paymentMethod: 'cod' | 'card';
  }): Promise<OrderRecord> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (customerToken) {
      headers.Authorization = `Bearer ${customerToken}`;
    }

    const res = await fetch('/api/orders', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        customerName: orderInput.customerName,
        phone: orderInput.phone,
        address: orderInput.address,
        paymentMethod: orderInput.paymentMethod,
        promoCode: promoApplied ? storeSettings.promoCode : undefined,
        items: cartItems.map((ci) => ({
          productId: ci.productId,
          size: ci.size,
          quantity: ci.quantity,
        })),
      }),
    });

    const data = await res.json();
    if (!res.ok || !data.order) {
      throw new Error(data.error || 'Failed to place order');
    }

    setCartItems([]);
    setPromoApplied(false);
    setCustomerOrders((prev) => [data.order, ...prev]);
    return data.order;
  };

  const openProductPage = (product: Product) => {
    setSelectedProduct(product);
    setAppView('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (section: 'home' | 'shop' | 'categories' | 'offers') => {
    setActiveNav(section);
    if (section === 'home') {
      setAppView('store');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (section === 'shop') {
      setShopInitialTab('all');
      setAppView('shop');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (section === 'categories') {
      setShopInitialTab('jackets');
      setAppView('shop');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (section === 'offers') {
      setAppView('offers');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleHeroCta = (filter: CategoryFilter) => {
    setActiveNav('shop');
    if (filter === 'outerwear') setShopInitialTab('jackets');
    else if (filter === 'hoodies') setShopInitialTab('hoodies');
    else setShopInitialTab('all');
    setAppView('shop');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTriggerAdmin = () => {
    if (adminToken) {
      setAppView('admin-dashboard');
    } else {
      setAppView('admin-login');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCustomerLogout = async () => {
    if (customerToken) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${customerToken}` },
      }).catch(() => {});
    }
    setCustomerToken(null);
    setCustomer(null);
    setCustomerOrders([]);
  };

  const handleAdminLogout = async () => {
    if (adminToken) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
    }
    setAdminToken(null);
    setAdminEmail('');
    setAppView('store');
  };

  if (appView === 'admin-login') {
    return (
      <AdminLoginView
        lang={lang}
        onBackToStore={() => setAppView('store')}
        onAdminAuthenticated={(token, email) => {
          setAdminToken(token);
          setAdminEmail(email);
          setAppView('admin-dashboard');
        }}
      />
    );
  }

  if (appView === 'admin-dashboard' && adminToken) {
    return (
      <AdminDashboardView
        lang={lang}
        theme={theme}
        adminToken={adminToken}
        adminEmail={adminEmail}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onToggleLang={() => setLang((prev) => (prev === 'en' ? 'ar' : 'en'))}
        onBackToStore={() => setAppView('store')}
        onLogout={handleAdminLogout}
        onStorefrontUpdated={syncStorefront}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAF8] text-zinc-900 dark:bg-[#09090B] dark:text-zinc-100 transition-colors duration-200">
      <Header
        lang={lang}
        theme={theme}
        activeNav={activeNav}
        cartCount={cartCount}
        cartPulseKey={cartPulseKey}
        wishlistCount={wishlistIds.length}
        customer={customer}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onToggleLang={() => setLang((prev) => (prev === 'en' ? 'ar' : 'en'))}
        onOpenSearchPage={() => {
          setActiveNav('shop');
          setShopInitialTab('all');
          setAppView('shop');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenWishlist={() => setWishlistOpen(true)}
        onOpenCartPage={() => {
          setAppView('cart');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenAccount={() => {
          setAppView('account');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onTriggerAdmin={handleTriggerAdmin}
        onNavigate={handleNavigate}
      />

      <main className="flex-1">
        {appView === 'shop' ? (
          <ShopSearchView
            lang={lang}
            products={products}
            initialTab={shopInitialTab}
            wishlistIds={wishlistIds}
            onBackHome={() => handleNavigate('home')}
            onSelectProduct={openProductPage}
            onToggleWishlist={handleToggleWishlist}
            onQuickAdd={(product, size) => handleAddToCart(product, size, 1)}
          />
        ) : appView === 'offers' ? (
          <OffersView
            lang={lang}
            products={products}
            wishlistIds={wishlistIds}
            promoCode={storeSettings.promoCode}
            promoApplied={promoApplied}
            onApplyPromo={() => {
              setPromoApplied(true);
              showToast(copy.sections.offerApplied);
            }}
            onSelectProduct={openProductPage}
            onToggleWishlist={handleToggleWishlist}
            onQuickAdd={(product, size) => handleAddToCart(product, size, 1)}
          />
        ) : appView === 'product' && selectedProduct ? (
          <ProductDetailView
            product={selectedProduct}
            lang={lang}
            isSaved={wishlistIds.includes(selectedProduct.id)}
            onBackHome={() => handleNavigate('home')}
            onBackToShop={() => handleNavigate('shop')}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
          />
        ) : appView === 'cart' ? (
          <CartView
            lang={lang}
            products={products}
            items={cartItems}
            promoApplied={promoApplied}
            promoCode={storeSettings.promoCode}
            promoDiscountPercent={storeSettings.promoDiscountPercent}
            freeShippingThresholdEgp={storeSettings.freeShippingThresholdEgp}
            onBackToStore={() => handleNavigate('home')}
            onUpdateQty={handleUpdateQty}
            onRemoveItem={handleRemoveCartItem}
            onApplyPromo={handleApplyPromo}
            onProceedToCheckout={() => {
              setAppView('checkout');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : appView === 'checkout' ? (
          <CheckoutView
            lang={lang}
            products={products}
            items={cartItems}
            customer={customer}
            promoApplied={promoApplied}
            promoDiscountPercent={storeSettings.promoDiscountPercent}
            freeShippingThresholdEgp={storeSettings.freeShippingThresholdEgp}
            onPlaceOrder={handlePlaceOrder}
            onOrderConfirmed={(order) => {
              setTrackedOrder(order);
              setAppView('order-track');
              window.scrollTo({ top: 0, behavior: 'smooth' });
              showToast(copy.cart.orderConfirmed);
            }}
            onBackToCart={() => {
              setAppView('cart');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : appView === 'order-track' ? (
          <OrderTrackView
            lang={lang}
            initialOrder={trackedOrder}
            onBack={() => setAppView(customer ? 'account' : 'store')}
            onOpenReview={(order) => {
              setTrackedOrder(order);
              setAppView('order-review');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : appView === 'order-review' ? (
          <OrderReviewView
            lang={lang}
            order={trackedOrder}
            onBack={() => {
              setAppView('order-track');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onReviewSubmitted={() => {
              syncStorefront();
              setAppView('review-thanks');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : appView === 'review-thanks' ? (
          <ReviewThanksView
            lang={lang}
            onContinueShopping={() => handleNavigate('home')}
          />
        ) : appView === 'account' ? (
          <AccountView
            lang={lang}
            products={products}
            customer={customer}
            customerOrders={customerOrders}
            wishlistIds={wishlistIds}
            authToken={customerToken}
            onBackToStore={() => handleNavigate('home')}
            onAuthSuccess={(token, profile) => {
              setCustomerToken(token);
              setCustomer(profile);
              fetchCustomerAccount(token);
              showToast(lang === 'en' ? `Signed in as ${profile.name}` : `مرحباً ${profile.name}`);
            }}
            onProfileUpdated={(profile) => setCustomer(profile)}
            onLogout={handleCustomerLogout}
            onToggleWishlist={handleToggleWishlist}
            onViewOrderDetails={(order) => {
              setTrackedOrder(order);
              setAppView('order-track');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : (
          <>
            <HeroCarousel lang={lang} onCtaClick={handleHeroCta} />

            <ProductGrid
              lang={lang}
              products={homeProducts}
              activeCategory={activeCategory}
              sortBy={sortBy}
              searchQuery=""
              wishlistIds={wishlistIds}
              onCategoryChange={setActiveCategory}
              onSortChange={setSortBy}
              onResetFilters={() => {
                setActiveCategory('all');
                setSortBy('featured');
              }}
              onToggleWishlist={handleToggleWishlist}
              onSelectProduct={openProductPage}
              onQuickAdd={(product, size) => handleAddToCart(product, size, 1)}
            />

            <OffersSection
              lang={lang}
              promoApplied={promoApplied}
              promoCode={storeSettings.promoCode}
              promoDiscountPercent={storeSettings.promoDiscountPercent}
              customer={customer}
              onApplySeasonalOffer={() => {
                setPromoApplied(true);
                showToast(copy.sections.offerApplied);
              }}
              onOpenAccount={() => {
                setAppView('account');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </>
        )}
      </main>

      {/* Clean Minimalist Footer (left tagline and Light button removed per request) */}
      <footer className="border-t border-stone-200 dark:border-zinc-800/80 bg-white/60 dark:bg-[#09090B]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <span className="font-brand text-xl font-semibold text-zinc-900 dark:text-zinc-50">
            jorero
          </span>

          <div className="flex flex-wrap items-center gap-5 text-xs text-zinc-500 dark:text-zinc-400">
            <button
              type="button"
              onClick={() => setPrivacyOpen(true)}
              className="hover:text-zinc-900 dark:hover:text-zinc-100 underline underline-offset-4 cursor-pointer"
            >
              {copy.footer.privacy}
            </button>
            <span>{copy.footer.rights}</span>
          </div>
        </div>
      </footer>

      <WishlistDrawer
        open={wishlistOpen}
        lang={lang}
        products={products}
        wishlistIds={wishlistIds}
        onClose={() => setWishlistOpen(false)}
        onRemoveWishlist={handleToggleWishlist}
        onMoveToBag={(product, size) => {
          handleAddToCart(product, size, 1);
          setWishlistOpen(false);
          setAppView('cart');
        }}
      />

      <PrivacyPolicyModal
        open={privacyOpen}
        lang={lang}
        onClose={() => setPrivacyOpen(false)}
      />

      <SupportChatWidget lang={lang} customer={customer} />

      {/* Animated Add-to-Cart confirmation */}
      <AnimatePresence>
        {addedCartBanner && (
          <motion.button
            key={`added-${cartPulseKey}`}
            type="button"
            initial={{ opacity: 0, y: 18, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
            onClick={() => {
              setAddedCartBanner(null);
              setAppView('cart');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`fixed bottom-20 ${
              lang === 'ar' ? 'left-5' : 'right-5'
            } z-50 flex items-center gap-3 p-2.5 pr-4 rounded-2xl bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 shadow-2xl border border-[#C8A887]/50 cursor-pointer`}
          >
            <img
              src={addedCartBanner.image}
              alt={addedCartBanner.name}
              referrerPolicy="no-referrer"
              className="w-10 h-12 rounded-xl object-cover bg-[#1C1C20]"
            />
            <div className="text-left">
              <p className="text-xs font-bold leading-tight">{addedCartBanner.name}</p>
              <p className="text-[11px] text-[#C8A887] dark:text-[#8D643C] font-semibold mt-0.5">
                {addedCartBanner.size} · {copy.catalog.addedToast}
              </p>
            </div>
          </motion.button>
        )}
      </AnimatePresence>

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-20 ${lang === 'ar' ? 'left-5' : 'right-5'} z-50 px-4 py-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-semibold shadow-lg border border-zinc-800 dark:border-stone-200`}
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
