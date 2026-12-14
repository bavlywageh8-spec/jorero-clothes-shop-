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
import { Footer } from './components/Footer';
import { HangingRail } from './components/HangingRail';
import { Header, type NavSection } from './components/Header';
import { BestSellersSection } from './components/BestSellersSection';
import { MobileBottomNav } from './components/MobileBottomNav';
import { OutfitBuilder } from './components/OutfitBuilder';
import { HeroCarousel } from './components/HeroCarousel';
import { NewArrivalsSection } from './components/NewArrivalsSection';
import { OffersSection } from './components/OffersSection';
import { OffersView } from './components/OffersView';
import { OrderReviewView } from './components/OrderReviewView';
import { OrderTrackView } from './components/OrderTrackView';
import { PrivacyPolicyModal } from './components/PrivacyPolicyModal';
import { ProductDetailView } from './components/ProductDetailView';
import { ProductGrid } from './components/ProductGrid';
import { ProductQuickViewModal } from './components/ProductQuickViewModal';
import { ReviewThanksView } from './components/ReviewThanksView';
import { ShopSearchView, type ShopCollection } from './components/ShopSearchView';
import { SupportChatWidget } from './components/SupportChatWidget';
import { WishlistDrawer } from './components/WishlistDrawer';
import { normalizeProducts, PRODUCTS, UI_COPY } from './data/catalog';
import {
  getLocalOrders,
  getLocalReviews,
  isJsonResponse,
  saveLocalOrder,
} from './lib/staticStore';
import {
  AccountTab,
  AppView,
  CartItem,
  CategoryFilter,
  CustomerProfile,
  GarmentSize,
  Language,
  OrderRecord,
  OrderReview,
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
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [shopCollection, setShopCollection] = useState<ShopCollection>('all');
  const [reviewAfterOrder, setReviewAfterOrder] = useState(false);
  const [storeReviews, setStoreReviews] = useState<OrderReview[]>([]);
  const [trackedOrder, setTrackedOrder] = useState<OrderRecord | null>(null);
  const [accountInitialTab, setAccountInitialTab] = useState<AccountTab>('profile');
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<'privacy' | 'terms' | null>(null);
  const [supportChatOpen, setSupportChatOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [customerOrders, setCustomerOrders] = useState<OrderRecord[]>([]);
  const [customerOrdersLoaded, setCustomerOrdersLoaded] = useState(false);

  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string>('');

  const copy = UI_COPY[lang];

  const syncStorefront = useCallback(async () => {
    try {
      const res = await fetch('/api/storefront');
      if (res.ok && isJsonResponse(res)) {
        const json = await res.json();
        if (Array.isArray(json.products)) setProducts(normalizeProducts(json.products));
        if (json.settings) setStoreSettings(json.settings);
        if (Array.isArray(json.reviews)) setStoreReviews(json.reviews);
        return;
      }
      setStoreReviews(getLocalReviews());
    } catch {
      setStoreReviews(getLocalReviews());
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

  const fetchCustomerAccount = useCallback(async (token: string, fallbackEmail?: string) => {
    if (token.startsWith('static-')) {
      const localMatches = getLocalOrders().filter(
        (o) =>
          o.id !== '#JOR12345' &&
          (!fallbackEmail || o.customerEmail?.toLowerCase() === fallbackEmail.toLowerCase())
      );
      setCustomerOrders(localMatches);
      setCustomerOrdersLoaded(true);
      return;
    }
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok || !isJsonResponse(res)) {
        setCustomerOrdersLoaded(true);
        return;
      }
      const json = await res.json();
      if (json.customer) setCustomer(json.customer);
      if (Array.isArray(json.orders)) setCustomerOrders(json.orders);
      setCustomerOrdersLoaded(true);
    } catch {
      setCustomerOrdersLoaded(true);
    }
  }, []);

  const firstOrderFreeShipping = Boolean(
    customer && customerOrdersLoaded && customerOrders.length === 0
  );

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

  const handleRemovePromo = () => {
    setPromoApplied(false);
  };

  // Signed-in customers track orders inside their profile; guests use the standalone page.
  const openTrackOrder = (order?: OrderRecord) => {
    if (order) setTrackedOrder(order);
    if (customer) {
      setAccountInitialTab('track');
      setAppView('account');
    } else {
      setAppView('order-track');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePlaceOrder = async (orderInput: {
    customerName: string;
    email?: string;
    phone: string;
    address: string;
    paymentMethod: 'cod' | 'card';
  }): Promise<OrderRecord> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (customerToken) {
      headers.Authorization = `Bearer ${customerToken}`;
    }

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          customerName: orderInput.customerName,
          email: orderInput.email,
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

      if (isJsonResponse(res)) {
        const data = await res.json();
        if (!res.ok || !data.order) {
          throw new Error(data.error || 'Failed to place order');
        }
        setCartItems([]);
        setPromoApplied(false);
        setCustomerOrders((prev) => [data.order, ...prev]);
        return data.order;
      }
    } catch (err) {
      if (err instanceof Error && err.message.includes('Failed to place order')) {
        throw err;
      }
    }

    const fallbackOrder = saveLocalOrder(
      {
        ...orderInput,
        promoApplied,
        promoDiscountPercent: storeSettings.promoDiscountPercent,
        freeShippingThresholdEgp: storeSettings.freeShippingThresholdEgp,
        firstOrderFreeShipping,
        items: cartItems.map((ci) => ({
          productId: ci.productId,
          size: ci.size,
          quantity: ci.quantity,
        })),
      },
      products
    );
    setCartItems([]);
    setPromoApplied(false);
    setCustomerOrders((prev) => [fallbackOrder, ...prev]);
    return fallbackOrder;
  };

  const openProductPage = (product: Product) => {
    setQuickViewProduct(null);
    setSelectedProduct(product);
    setAppView('product');
    window.scrollTo({ top: 0 });
  };

  const handleNavigate = (section: NavSection) => {
    setActiveNav(section);
    if (section === 'new' || section === 'best') {
      setShopCollection(section);
      setShopInitialTab('all');
      setAppView('shop');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (section === 'shop' || section === 'categories') setShopCollection('all');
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

  // After the admin saved the Supabase address the page reloads: open the admin login again.
  useEffect(() => {
    try {
      if (window.sessionStorage.getItem('jorero-open-admin') === '1') {
        window.sessionStorage.removeItem('jorero-open-admin');
        setAppView('admin-login');
      }
    } catch {
      // Ignore storage problems
    }
  }, []);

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
    setCustomerOrdersLoaded(false);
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

  if (appView === 'account') {
    return (
      <AccountView
        lang={lang}
        theme={theme}
        products={products}
        customer={customer}
        customerOrders={customerOrders}
        wishlistIds={wishlistIds}
        cartCount={cartCount}
        firstOrderFreeShipping={firstOrderFreeShipping}
        authToken={customerToken}
        initialTab={accountInitialTab}
        focusOrder={trackedOrder}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onToggleLang={() => setLang((prev) => (prev === 'en' ? 'ar' : 'en'))}
        onOpenCart={() => {
          setAppView('cart');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onBackToStore={() => handleNavigate('home')}
        onAuthSuccess={(token, profile) => {
          setCustomerToken(token);
          setCustomer(profile);
          fetchCustomerAccount(token, profile.email);
          showToast(lang === 'en' ? `Signed in as ${profile.name}` : `مرحباً ${profile.name}`);
        }}
        onProfileUpdated={(profile) => setCustomer(profile)}
        onLogout={handleCustomerLogout}
        onToggleWishlist={handleToggleWishlist}
        onOpenReview={(order) => {
          setTrackedOrder(order);
          setAccountInitialTab('track');
          setAppView('order-review');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col pb-[60px] md:pb-0 bg-[#FAFAF8] text-zinc-900 dark:bg-[#09090B] dark:text-zinc-100 transition-colors duration-200">
      <Header
        lang={lang}
        theme={theme}
        activeNav={activeNav}
        cartCount={cartCount}
        cartPulseKey={cartPulseKey}
        wishlistCount={wishlistIds.length}
        customer={customer}
        firstOrderFreeShipping={firstOrderFreeShipping}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onToggleLang={() => setLang((prev) => (prev === 'en' ? 'ar' : 'en'))}
        onOpenSearchPage={() => {
          setActiveNav('shop');
          setShopCollection('all');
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
          setAccountInitialTab('profile');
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
            collection={shopCollection}
            wishlistIds={wishlistIds}
            onBackHome={() => handleNavigate('home')}
            onSelectProduct={openProductPage}
            onToggleWishlist={handleToggleWishlist}
            onQuickAdd={(product, size) => handleAddToCart(product, size, 1)}
            onQuickView={setQuickViewProduct}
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
            products={products}
            lang={lang}
            isSaved={wishlistIds.includes(selectedProduct.id)}
            reviews={storeReviews}
            onBackHome={() => handleNavigate('home')}
            onBackToShop={() => handleNavigate('shop')}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onSelectProduct={openProductPage}
            onQuickView={setQuickViewProduct}
            onOpenSupport={() => setSupportChatOpen(true)}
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
            firstOrderFreeShipping={firstOrderFreeShipping}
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
            promoCode={storeSettings.promoCode}
            promoDiscountPercent={storeSettings.promoDiscountPercent}
            freeShippingThresholdEgp={storeSettings.freeShippingThresholdEgp}
            firstOrderFreeShipping={firstOrderFreeShipping}
            onApplyPromo={handleApplyPromo}
            onRemovePromo={handleRemovePromo}
            onPlaceOrder={handlePlaceOrder}
            onOrderConfirmed={(order) => {
              // The review page opens by itself right after the order.
              setTrackedOrder(order);
              setReviewAfterOrder(true);
              setAppView('order-review');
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
            onBack={() => {
              setAppView(customer ? 'account' : 'store');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : appView === 'order-review' ? (
          <OrderReviewView
            lang={lang}
            order={trackedOrder}
            afterOrder={reviewAfterOrder}
            onBack={() => {
              setReviewAfterOrder(false);
              if (customer) {
                setAccountInitialTab('orders');
                setAppView('account');
              } else {
                handleNavigate('home');
              }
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
            orderId={trackedOrder?.id}
            onContinueShopping={() => {
              setReviewAfterOrder(false);
              handleNavigate('home');
            }}
            onViewOrders={
              customer
                ? () => {
                    setReviewAfterOrder(false);
                    setAccountInitialTab('orders');
                    setAppView('account');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                : undefined
            }
          />
        ) : (
          <>
            <HeroCarousel lang={lang} onCtaClick={handleHeroCta} />

            <HangingRail
              lang={lang}
              products={products}
              onSelectProduct={openProductPage}
              onShopAll={() => handleNavigate('shop')}
              onAddToCart={handleAddToCart}
            />

            <NewArrivalsSection
              lang={lang}
              products={products}
              wishlistIds={wishlistIds}
              onToggleWishlist={handleToggleWishlist}
              onSelectProduct={openProductPage}
            />

            <OutfitBuilder
              lang={lang}
              products={products}
              enabled={storeSettings.outfitBuilderEnabled !== false}
              onAddToCart={handleAddToCart}
            />

            <BestSellersSection
              lang={lang}
              products={products}
              onSelectProduct={openProductPage}
              onQuickView={setQuickViewProduct}
              onViewAll={() => handleNavigate('best')}
            />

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
              products={products}
              wishlistIds={wishlistIds}
              onViewAllOffers={() => handleNavigate('offers')}
              onSelectProduct={openProductPage}
              onToggleWishlist={handleToggleWishlist}
            />
          </>
        )}
      </main>

      <Footer
        lang={lang}
        onNavigate={handleNavigate}
        onOpenSupportChat={() => setSupportChatOpen(true)}
        onOpenPrivacy={() => setLegalTab('privacy')}
        onOpenTerms={() => setLegalTab('terms')}
        onShowToast={showToast}
      />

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
        open={legalTab !== null}
        initialTab={legalTab || 'privacy'}
        lang={lang}
        onClose={() => setLegalTab(null)}
      />

      <ProductQuickViewModal
        product={quickViewProduct}
        lang={lang}
        isSaved={quickViewProduct ? wishlistIds.includes(quickViewProduct.id) : false}
        reviews={storeReviews}
        onClose={() => setQuickViewProduct(null)}
        onToggleWishlist={handleToggleWishlist}
        onAddToCart={handleAddToCart}
      />

      <SupportChatWidget
        lang={lang}
        customer={customer}
        open={supportChatOpen}
        onOpenChange={setSupportChatOpen}
        whatsappNumber={storeSettings.whatsappNumber}
      />

      <MobileBottomNav
        lang={lang}
        active={
          appView === 'shop' ? 'shop' : appView === 'cart' ? 'cart' : null
        }
        wishlistCount={wishlistIds.length}
        cartCount={cartCount}
        onShop={() => handleNavigate('shop')}
        onWishlist={() => setWishlistOpen(true)}
        onCart={() => {
          setAppView('cart');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onAccount={() => {
          setAccountInitialTab('profile');
          setAppView('account');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSearch={() => {
          setActiveNav('shop');
          setShopCollection('all');
          setShopInitialTab('all');
          setAppView('shop');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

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
            className={`fixed bottom-28 ${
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
          className={`fixed bottom-28 ${lang === 'ar' ? 'left-5' : 'right-5'} z-50 px-4 py-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-semibold shadow-lg border border-zinc-800 dark:border-stone-200`}
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
