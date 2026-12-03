import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Eye,
  EyeOff,
  FileText,
  Heart,
  LogOut,
  MapPin,
  Moon,
  Package,
  ShoppingBag,
  Star,
  Sun,
  Truck,
  User,
} from 'lucide-react';
import { signInWithPopup } from 'firebase/auth';
import { FormEvent, useEffect, useState } from 'react';
import { formatEgp } from '../data/catalog';
import { appleAuthProvider, auth, googleAuthProvider } from '../lib/firebase';
import {
  buildStaticSocialProfile,
  isJsonResponse,
  lookupLocalOrder,
} from '../lib/staticStore';
import { CustomerProfile, Language, OrderRecord, Product, ThemeMode } from '../types';

interface AccountViewProps {
  lang: Language;
  theme: ThemeMode;
  products: Product[];
  customer: CustomerProfile | null;
  customerOrders: OrderRecord[];
  wishlistIds: string[];
  cartCount: number;
  firstOrderFreeShipping?: boolean;
  onToggleTheme: () => void;
  onToggleLang: () => void;
  onOpenCart: () => void;
  onBackToStore: () => void;
  onAuthSuccess: (token: string, customer: CustomerProfile) => void;
  onProfileUpdated: (customer: CustomerProfile) => void;
  onLogout: () => void;
  onToggleWishlist: (id: string) => void;
  onOpenReview: (order: OrderRecord) => void;
  authToken: string | null;
}

export function AccountView({
  lang,
  theme,
  products,
  customer,
  customerOrders,
  wishlistIds,
  cartCount,
  firstOrderFreeShipping = false,
  onToggleTheme,
  onToggleLang,
  onOpenCart,
  onBackToStore,
  onAuthSuccess,
  onProfileUpdated,
  onLogout,
  onToggleWishlist,
  onOpenReview,
  authToken,
}: AccountViewProps) {
  const [authTab, setAuthTab] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Signed-in Profile Page tabs: My Profile (default), My Orders, Track Order, My Wishlist, Addresses
  const [accountTab, setAccountTab] = useState<
    'profile' | 'orders' | 'track' | 'wishlist' | 'addresses'
  >('profile');
  const [profileName, setProfileName] = useState(customer?.name || '');
  const [profilePhone, setProfilePhone] = useState(customer?.phone || '');
  const [profileAddress, setProfileAddress] = useState(customer?.address || '');
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);

  // Inline Track Order tab state
  const [trackQuery, setTrackQuery] = useState(customerOrders[0]?.id || '#JOR12345');
  const [trackedOrder, setTrackedOrder] = useState<OrderRecord | null>(
    customerOrders[0] || null
  );
  const [trackError, setTrackError] = useState<string | null>(null);
  const [trackLoading, setTrackLoading] = useState(false);

  useEffect(() => {
    if (!trackedOrder && customerOrders.length > 0) {
      setTrackedOrder(customerOrders[0]);
      setTrackQuery(customerOrders[0].id);
    }
  }, [customerOrders, trackedOrder]);

  const isRtl = lang === 'ar';

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint = authTab === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        authTab === 'login'
          ? { email: email.trim(), password }
          : { name: name.trim(), email: email.trim(), password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (isJsonResponse(res)) {
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Authentication failed.');
          return;
        }
        setProfileName(data.customer.name);
        setProfilePhone(data.customer.phone || '');
        setProfileAddress(data.customer.address || '');
        onAuthSuccess(data.token, data.customer);
        return;
      }

      const fallbackProfile = buildStaticSocialProfile(
        `email-${email.trim().toLowerCase()}`,
        name.trim() || email.trim().split('@')[0],
        email.trim()
      );
      setProfileName(fallbackProfile.customer.name);
      onAuthSuccess(fallbackProfile.token, fallbackProfile.customer);
    } catch {
      const fallbackProfile = buildStaticSocialProfile(
        `email-${email.trim().toLowerCase()}`,
        name.trim() || email.trim().split('@')[0],
        email.trim()
      );
      setProfileName(fallbackProfile.customer.name);
      onAuthSuccess(fallbackProfile.token, fallbackProfile.customer);
    } finally {
      setLoading(false);
    }
  };

  const handleSocialSignIn = async (providerType: 'google' | 'apple') => {
    setError(null);
    setLoading(true);
    try {
      const provider = providerType === 'google' ? googleAuthProvider : appleAuthProvider;
      const cred = await signInWithPopup(auth, provider);
      const idToken = await cred.user.getIdToken();
      try {
        const res = await fetch('/api/auth/social', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken, provider: providerType }),
        });
        if (isJsonResponse(res)) {
          const data = await res.json();
          if (!res.ok) {
            setError(data.error || 'Social Sign-In failed.');
            return;
          }
          setProfileName(data.customer.name);
          setProfilePhone(data.customer.phone || '');
          setProfileAddress(data.customer.address || '');
          onAuthSuccess(data.token, data.customer);
          return;
        }
      } catch {
        // Fall through to client Firebase profile when running on static hosting
      }

      const staticAuth = buildStaticSocialProfile(
        cred.user.uid,
        cred.user.displayName,
        cred.user.email
      );
      setProfileName(staticAuth.customer.name);
      onAuthSuccess(staticAuth.token, staticAuth.customer);
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (providerType === 'apple' && code.includes('operation-not-allowed')) {
        setError(
          lang === 'en'
            ? 'Apple Sign-In is not enabled in Firebase Console yet. Try Google or Email login.'
            : 'تسجيل الدخول عبر Apple غير مفعّل بعد في إعدادات Firebase. استخدم Google أو البريد الإلكتروني.'
        );
      } else {
        setError(
          lang === 'en'
            ? `${providerType === 'google' ? 'Google' : 'Apple'} Sign-In was cancelled or failed.`
            : `تعذر تسجيل الدخول عبر ${providerType === 'google' ? 'Google' : 'Apple'}.`
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setProfileSavedMsg(null);
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          name: profileName,
          phone: profilePhone,
          address: profileAddress,
        }),
      });
      const data = await res.json();
      if (res.ok && data.customer) {
        onProfileUpdated(data.customer);
        setProfileSavedMsg(lang === 'en' ? 'Saved successfully.' : 'تم الحفظ بنجاح.');
      }
    } catch {
      setProfileSavedMsg(lang === 'en' ? 'Failed to save changes.' : 'تعذر حفظ التغييرات.');
    }
  };

  const handleLookupOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (!trackQuery.trim()) return;
    setTrackError(null);
    setTrackLoading(true);
    try {
      const res = await fetch(`/api/orders/lookup/${encodeURIComponent(trackQuery.trim())}`);
      if (isJsonResponse(res)) {
        if (!res.ok) {
          setTrackedOrder(null);
          setTrackError(
            lang === 'en'
              ? 'No order found with that number. Try #JOR12345.'
              : 'لم يتم العثور على طلب بهذا الرقم. جرب #JOR12345.'
          );
          return;
        }
        const data = await res.json();
        setTrackedOrder(data.order);
        return;
      }
      const localMatch = lookupLocalOrder(trackQuery.trim());
      if (localMatch) {
        setTrackedOrder(localMatch);
      } else {
        setTrackedOrder(null);
        setTrackError(
          lang === 'en'
            ? 'No order found with that number. Try #JOR12345.'
            : 'لم يتم العثور على طلب بهذا الرقم. جرب #JOR12345.'
        );
      }
    } catch {
      const localMatch = lookupLocalOrder(trackQuery.trim());
      if (localMatch) {
        setTrackedOrder(localMatch);
      } else {
        setTrackError(
          lang === 'en'
            ? 'Unable to check order status right now.'
            : 'تعذر التحقق من حالة الطلب حالياً.'
        );
      }
    } finally {
      setTrackLoading(false);
    }
  };

  const TopStandaloneBar = (
    <header className="sticky top-0 z-30 border-b border-stone-200/80 dark:border-zinc-800/80 bg-[#FAFAF8]/90 dark:bg-[#09090B]/90 backdrop-blur-md">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg border border-stone-200 dark:border-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-stone-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{lang === 'en' ? 'Back' : 'رجوع'}</span>
          </button>

          <button
            type="button"
            onClick={onBackToStore}
            className="font-brand text-2xl sm:text-[26px] font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 hover:text-[#9A7148] dark:hover:text-[#C8A887] transition-colors cursor-pointer"
          >
            jorero
          </button>
          <span className="hidden sm:inline-block text-xs text-zinc-400 dark:text-zinc-600">
            /
          </span>
          <span className="hidden sm:inline-block text-xs font-medium text-zinc-500 dark:text-zinc-400">
            {customer
              ? lang === 'en'
                ? 'My Profile'
                : 'ملفي الشخصي'
              : lang === 'en'
              ? 'Account'
              : 'الحساب'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenCart}
            aria-label="Shopping bag"
            className="relative w-9 h-9 flex items-center justify-center rounded-full text-zinc-700 dark:text-zinc-300 hover:bg-stone-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.75} />
            {cartCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#C8A887] text-zinc-950 text-[10px] font-semibold flex items-center justify-center tabular-nums">
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-9 h-9 flex items-center justify-center rounded-full text-zinc-700 dark:text-zinc-300 hover:bg-stone-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="w-[17px] h-[17px]" strokeWidth={1.75} />
            ) : (
              <Moon className="w-[17px] h-[17px]" strokeWidth={1.75} />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleLang}
            className="h-9 px-2.5 flex items-center justify-center rounded-md text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-stone-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            {lang === 'en' ? 'A / EN' : 'EN / A'}
          </button>
        </div>
      </div>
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

  // Signed-in Standalone Profile Page
  if (customer) {
    const savedProducts = products.filter((p) => wishlistIds.includes(p.id));
    const statusText = (step: number) => {
      if (step >= 4) return lang === 'en' ? 'Delivered' : 'تم التسليم';
      if (step === 3) return lang === 'en' ? 'Shipped' : 'تم الشحن';
      if (step === 2) return lang === 'en' ? 'Processing' : 'قيد التجهيز';
      return lang === 'en' ? 'Order Placed' : 'تم الطلب';
    };

    const trackSteps = [
      { num: 1, label: lang === 'en' ? 'Order Placed' : 'تم الطلب' },
      { num: 2, label: lang === 'en' ? 'Processing' : 'قيد التجهيز' },
      { num: 3, label: lang === 'en' ? 'Shipped' : 'تم الشحن' },
      { num: 4, label: lang === 'en' ? 'Delivered' : 'تم التسليم' },
    ];
    const activeTrackStep = trackedOrder?.statusStep ?? 4;

    return (
      <div className="min-h-screen flex flex-col bg-[#FAFAF8] text-zinc-900 dark:bg-[#09090B] dark:text-zinc-100 transition-colors duration-200">
        {TopStandaloneBar}

        <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-8 py-8">
          <div className="rounded-2xl bg-white dark:bg-[#0D0D10] border border-stone-200 dark:border-zinc-800/80 grid grid-cols-1 md:grid-cols-12 overflow-hidden min-h-[600px]">
            {/* Left Sidebar */}
            <aside className="md:col-span-4 lg:col-span-3 border-b md:border-b-0 md:border-r border-stone-200 dark:border-zinc-800/80 p-6 flex flex-col justify-between bg-stone-50/70 dark:bg-[#0B0B0D]">
              <div>
                <div className="flex flex-col items-center text-center pb-6 border-b border-stone-200 dark:border-zinc-800/80">
                  <div className="w-20 h-20 rounded-full bg-zinc-200 dark:bg-zinc-800 border-2 border-stone-300 dark:border-zinc-700 flex items-center justify-center text-zinc-700 dark:text-zinc-200 font-brand text-2xl font-semibold">
                    {customer.name.slice(0, 2).toUpperCase()}
                  </div>
                  <span className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
                    {lang === 'en' ? 'Welcome' : 'مرحباً'}
                  </span>
                  <h1 className="text-base font-bold text-zinc-900 dark:text-zinc-50 mt-0.5">
                    {customer.name}
                  </h1>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 truncate max-w-full">
                    {customer.email}
                  </p>
                </div>

                <nav aria-label="Profile navigation" className="mt-5 space-y-1">
                  {(
                    [
                      { id: 'profile', label: lang === 'en' ? 'My Profile' : 'ملفي الشخصي', icon: User },
                      { id: 'orders', label: lang === 'en' ? 'My Orders' : 'طلباتي', icon: FileText },
                      { id: 'track', label: lang === 'en' ? 'Track Order' : 'تتبع الطلب', icon: Package },
                      { id: 'wishlist', label: lang === 'en' ? 'My Wishlist' : 'المفضلة', icon: Heart },
                      { id: 'addresses', label: lang === 'en' ? 'Addresses' : 'العناوين', icon: MapPin },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    const active = accountTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setAccountTab(item.id)}
                        className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#C8A887]/18 text-[#8D643C] dark:text-[#DFC3A6]'
                            : 'text-zinc-600 dark:text-zinc-400 hover:bg-stone-200/50 dark:hover:bg-zinc-900'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={onLogout}
                    className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-stone-200/50 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                    <span>{lang === 'en' ? 'Logout' : 'تسجيل الخروج'}</span>
                  </button>
                </nav>
              </div>
            </aside>

            {/* Right Main Panel */}
            <div className="md:col-span-8 lg:col-span-9 p-6 sm:p-8">
              {accountTab === 'profile' && (
                <div className="space-y-8">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 dark:border-zinc-800/80 pb-6">
                    <div>
                      <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                        {lang === 'en' ? 'My Profile' : 'ملفي الشخصي'}
                      </h2>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                        {lang === 'en'
                          ? 'Manage your account details, orders, and shipment tracking.'
                          : 'إدارة بيانات حسابك وطلباتك ومتابعة حالة الشحن.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAccountTab('track')}
                      className="inline-flex items-center gap-2 px-4 h-10 rounded-xl bg-zinc-900 dark:bg-[#C8A887] text-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer self-start"
                    >
                      <Package className="w-4 h-4" />
                      <span>{lang === 'en' ? 'Track an Order' : 'تتبع طلب'}</span>
                    </button>
                  </div>

                  {/* Quick Account Stats */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <button
                      type="button"
                      onClick={() => setAccountTab('orders')}
                      className="p-4 rounded-xl bg-stone-50 dark:bg-[#141418] border border-stone-200 dark:border-zinc-800/80 text-left hover:border-[#C8A887] transition-colors cursor-pointer"
                    >
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {lang === 'en' ? 'My Orders' : 'طلباتي'}
                      </p>
                      <p className="mt-1 text-2xl font-bold tabular-nums text-zinc-900 dark:text-zinc-50">
                        {customerOrders.length}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAccountTab('wishlist')}
                      className="p-4 rounded-xl bg-stone-50 dark:bg-[#141418] border border-stone-200 dark:border-zinc-800/80 text-left hover:border-[#C8A887] transition-colors cursor-pointer"
                    >
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {lang === 'en' ? 'Saved Pieces' : 'المفضلة'}
                      </p>
                      <p className="mt-1 text-2xl font-bold tabular-nums text-zinc-900 dark:text-zinc-50">
                        {wishlistIds.length}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAccountTab('track')}
                      className="p-4 rounded-xl bg-stone-50 dark:bg-[#141418] border border-stone-200 dark:border-zinc-800/80 text-left hover:border-[#C8A887] transition-colors cursor-pointer"
                    >
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {lang === 'en' ? 'Latest Order' : 'أحدث طلب'}
                      </p>
                      <p className="mt-1 text-sm font-bold tabular-nums text-[#9A7148] dark:text-[#C8A887] truncate">
                        {customerOrders[0]?.id || (lang === 'en' ? 'Track with ID' : 'تتبع برقم الطلب')}
                      </p>
                    </button>
                  </div>

                  <form onSubmit={handleProfileSave} className="space-y-5 max-w-md">
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                        {lang === 'en' ? 'Full Name' : 'الاسم الكامل'}
                      </label>
                      <input
                        type="text"
                        required
                        value={profileName}
                        onChange={(e) => setProfileName(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-xl bg-stone-50 dark:bg-[#141418] border border-stone-200 dark:border-zinc-800 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                        {lang === 'en' ? 'Email' : 'البريد الإلكتروني'}
                      </label>
                      <input
                        type="email"
                        disabled
                        value={customer.email}
                        className="w-full h-11 px-3.5 rounded-xl bg-stone-100 dark:bg-zinc-900/50 border border-stone-200 dark:border-zinc-800 text-sm text-zinc-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                        {lang === 'en' ? 'Phone Number' : 'رقم الهاتف'}
                      </label>
                      <input
                        type="tel"
                        value={profilePhone}
                        onChange={(e) => setProfilePhone(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-xl bg-stone-50 dark:bg-[#141418] border border-stone-200 dark:border-zinc-800 text-sm"
                      />
                    </div>
                    {profileSavedMsg && (
                      <p className="text-xs font-medium text-[#9A7148] dark:text-[#C8A887]">
                        {profileSavedMsg}
                      </p>
                    )}
                    <button
                      type="submit"
                      className="px-6 h-11 rounded-xl bg-[#C8A887] text-zinc-950 text-sm font-semibold cursor-pointer hover:bg-[#D6B99B] transition-colors"
                    >
                      {lang === 'en' ? 'Save Changes' : 'حفظ التغييرات'}
                    </button>
                  </form>
                </div>
              )}

              {accountTab === 'orders' && (
                <div className="space-y-5">
                  <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                    {lang === 'en' ? 'My Orders' : 'طلباتي'}
                  </h2>

                  {customerOrders.length === 0 ? (
                    <div className="py-12 text-center border border-dashed border-stone-200 dark:border-zinc-800 rounded-2xl">
                      <p className="text-sm text-zinc-500 dark:text-zinc-400">
                        {lang === 'en'
                          ? 'You have no orders on this account yet.'
                          : 'لا توجد طلبات مسجلة على هذا الحساب بعد.'}
                      </p>
                      <button
                        type="button"
                        onClick={onBackToStore}
                        className="mt-4 px-5 py-2.5 rounded-xl bg-[#C8A887] text-zinc-950 text-xs font-semibold cursor-pointer"
                      >
                        {lang === 'en' ? 'Start Shopping' : 'ابدأ التسوق'}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {customerOrders.map((order) => (
                        <div
                          key={order.id}
                          className="rounded-2xl bg-stone-50/70 dark:bg-[#141418] border border-stone-200 dark:border-zinc-800/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
                        >
                          <div className="space-y-3">
                            <div className="flex items-center gap-3">
                              <span className="text-base font-bold text-zinc-900 dark:text-zinc-50 tabular-nums">
                                {order.id}
                              </span>
                              <span
                                className={`px-3 py-0.5 rounded-full text-xs font-semibold ${
                                  order.statusStep >= 4
                                    ? 'bg-[#4D9E4D] text-white'
                                    : 'bg-[#C8A887]/25 text-[#9A7148] dark:text-[#DFC3A6]'
                                }`}
                              >
                                {statusText(order.statusStep)}
                              </span>
                            </div>

                            <div className="flex items-center gap-2.5">
                              {order.items.slice(0, 3).map((item, idx) => (
                                <img
                                  key={`${item.name}-${idx}`}
                                  src={
                                    item.image ||
                                    './src/assets/images/product_utility_jacket_1796321205983.jpg'
                                  }
                                  alt={item.name}
                                  referrerPolicy="no-referrer"
                                  className="w-16 h-20 rounded-xl object-cover bg-[#1C1C20] border border-stone-200 dark:border-zinc-800"
                                />
                              ))}
                              <span className="text-xs text-zinc-500 dark:text-zinc-400 pl-2">
                                {order.createdAt}
                              </span>
                            </div>
                          </div>

                          <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2">
                            <span className="text-base font-bold text-zinc-900 dark:text-zinc-50 tabular-nums">
                              {formatEgp(order.totalEgp, lang)}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setTrackQuery(order.id);
                                setTrackedOrder(order);
                                setTrackError(null);
                                setAccountTab('track');
                              }}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#9A7148] dark:text-[#C8A887] hover:underline cursor-pointer"
                            >
                              <span>{lang === 'en' ? 'Track Order' : 'تتبع الطلب'}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {accountTab === 'track' && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                      {lang === 'en' ? 'Track Your Order' : 'تتبع طلبك'}
                    </h2>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                      {lang === 'en'
                        ? 'Enter any order number or select one of your orders below.'
                        : 'أدخل رقم الطلب أو اختر أحد طلباتك لمتابعة حالته.'}
                    </p>
                  </div>

                  <form onSubmit={handleLookupOrder} className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      value={trackQuery}
                      onChange={(e) => setTrackQuery(e.target.value)}
                      placeholder="#JOR12345"
                      className="flex-1 h-11 px-4 rounded-xl bg-stone-50 dark:bg-[#141418] border border-stone-300 dark:border-zinc-700 text-sm tabular-nums text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#C8A887]"
                    />
                    <button
                      type="submit"
                      disabled={trackLoading}
                      className="px-6 h-11 rounded-xl bg-[#D1B08E] hover:bg-[#C8A887] text-zinc-950 text-sm font-semibold whitespace-nowrap cursor-pointer"
                    >
                      {trackLoading ? '...' : lang === 'en' ? 'Track Order' : 'تتبع الطلب'}
                    </button>
                  </form>

                  {customerOrders.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">
                        {lang === 'en' ? 'Your orders:' : 'طلباتك:'}
                      </span>
                      {customerOrders.map((ord) => (
                        <button
                          key={ord.id}
                          type="button"
                          onClick={() => {
                            setTrackQuery(ord.id);
                            setTrackedOrder(ord);
                            setTrackError(null);
                          }}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold tabular-nums border transition-colors cursor-pointer ${
                            trackedOrder?.id === ord.id
                              ? 'border-[#C8A887] bg-[#C8A887]/15 text-[#9A7148] dark:text-[#DFC3A6]'
                              : 'border-stone-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-400'
                          }`}
                        >
                          {ord.id}
                        </button>
                      ))}
                    </div>
                  )}

                  {trackError && (
                    <p className="text-xs text-amber-600 dark:text-amber-400">{trackError}</p>
                  )}

                  {trackedOrder && (
                    <div className="rounded-2xl bg-stone-50/70 dark:bg-[#141418] border border-stone-200 dark:border-zinc-800/80 p-6 sm:p-8 space-y-7">
                      <div className="flex items-center justify-between max-w-xl mx-auto">
                        {trackSteps.map((s, idx) => {
                          const done = s.num <= activeTrackStep;
                          return (
                            <div key={s.num} className="flex items-center flex-1 last:flex-none">
                              <div className="flex flex-col items-center gap-2 text-center">
                                <div
                                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                                    done
                                      ? 'bg-[#4D9E4D] text-white'
                                      : 'bg-stone-200 dark:bg-zinc-800 text-zinc-400'
                                  }`}
                                >
                                  <Check className="w-5 h-5" strokeWidth={2.5} />
                                </div>
                                <span
                                  className={`text-xs font-semibold whitespace-nowrap ${
                                    done
                                      ? 'text-zinc-900 dark:text-zinc-100'
                                      : 'text-zinc-400 dark:text-zinc-500'
                                  }`}
                                >
                                  {s.label}
                                </span>
                              </div>
                              {idx < trackSteps.length - 1 && (
                                <div
                                  className={`flex-1 h-0.5 mx-2 sm:mx-4 -mt-6 ${
                                    s.num < activeTrackStep
                                      ? 'bg-[#4D9E4D]'
                                      : 'bg-stone-200 dark:bg-zinc-800'
                                  }`}
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>

                      <div className="pt-5 border-t border-stone-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm">
                        <div>
                          <p className="font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                            {trackedOrder.id} · {trackedOrder.customerName}
                          </p>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                            {trackedOrder.address} · {trackedOrder.createdAt}
                          </p>
                        </div>
                        <p className="text-base font-bold tabular-nums text-zinc-900 dark:text-zinc-50">
                          {formatEgp(trackedOrder.totalEgp, lang)}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-stone-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
                          {lang === 'en'
                            ? 'How was your experience with this order?'
                            : 'كيف كانت تجربتك مع هذا الطلب؟'}
                        </p>
                        <button
                          type="button"
                          onClick={() => onOpenReview(trackedOrder)}
                          className="inline-flex items-center justify-center gap-2 px-5 h-10 rounded-xl bg-[#C8A887] hover:bg-[#D6B99B] text-zinc-950 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Star className="w-4 h-4 fill-zinc-950" />
                          <span>{lang === 'en' ? 'Write a Review' : 'اكتب تقييمك'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {accountTab === 'addresses' && (
                <form onSubmit={handleProfileSave} className="space-y-5 max-w-md">
                  <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                    {lang === 'en' ? 'Addresses' : 'العناوين'}
                  </h2>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                      {lang === 'en' ? 'Default Shipping Address (Egypt)' : 'عنوان التوصيل (مصر)'}
                    </label>
                    <textarea
                      rows={3}
                      value={profileAddress}
                      onChange={(e) => setProfileAddress(e.target.value)}
                      placeholder="Cairo, Nasr City..."
                      className="w-full p-3.5 rounded-xl bg-stone-50 dark:bg-[#141418] border border-stone-200 dark:border-zinc-800 text-sm"
                    />
                  </div>
                  {profileSavedMsg && (
                    <p className="text-xs font-medium text-[#9A7148] dark:text-[#C8A887]">
                      {profileSavedMsg}
                    </p>
                  )}
                  <button
                    type="submit"
                    className="px-6 h-11 rounded-xl bg-[#C8A887] text-zinc-950 text-sm font-semibold cursor-pointer"
                  >
                    {lang === 'en' ? 'Save Address' : 'حفظ العنوان'}
                  </button>
                </form>
              )}

              {accountTab === 'wishlist' && (
                <div className="space-y-5">
                  <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                    {lang === 'en' ? 'My Wishlist' : 'المفضلة'}
                  </h2>
                  {savedProducts.length === 0 ? (
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">
                      {lang === 'en' ? 'No saved pieces yet.' : 'لا توجد قطع محفوظة.'}
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {savedProducts.map((p) => (
                        <div
                          key={p.id}
                          className="flex gap-3 p-3 rounded-xl border border-stone-200 dark:border-zinc-800"
                        >
                          <img
                            src={p.image}
                            alt={p.name[lang]}
                            referrerPolicy="no-referrer"
                            className="w-16 h-20 rounded-lg object-cover bg-[#1C1C20]"
                          />
                          <div className="flex-1 min-w-0 flex flex-col justify-between">
                            <div>
                              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                                {p.name[lang]}
                              </p>
                              <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                                {formatEgp(p.priceEgp, lang)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onToggleWishlist(p.id)}
                              className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 self-start cursor-pointer"
                            >
                              {lang === 'en' ? 'Remove' : 'إزالة'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Signed-out Standalone Login / Sign Up Page matching attached image
  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAF8] text-zinc-900 dark:bg-[#09090B] dark:text-zinc-100 transition-colors duration-200">
      {TopStandaloneBar}

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-10">
        <div className="w-full max-w-[800px] rounded-2xl overflow-hidden border border-stone-200 dark:border-zinc-800 shadow-2xl grid grid-cols-1 md:grid-cols-2">
          {/* Clean Editorial Left Panel */}
          <div className="relative min-h-[260px] md:min-h-[480px] bg-zinc-950 flex flex-col items-center justify-center p-8 text-center">
            <img
              src="./src/assets/images/hero_jorero_editorial_1796321205709.jpg"
              alt="jorero fashion editorial"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-top opacity-75"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/35"
            />

            <div className="relative z-10 w-full max-w-[260px] flex flex-col items-center">
              <h1 className="text-3xl font-bold tracking-tight text-white">
                {authTab === 'login'
                  ? lang === 'en'
                    ? 'Welcome Back'
                    : 'مرحباً بعودتك'
                  : lang === 'en'
                  ? 'Join jorero'
                  : 'انضم إلى جوريرو'}
              </h1>
              <p className="mt-1.5 text-sm text-zinc-200">
                {authTab === 'login'
                  ? lang === 'en'
                    ? 'Login to your account'
                    : 'سجل الدخول إلى حسابك'
                  : lang === 'en'
                  ? 'Create your studio account'
                  : 'أنشئ حسابك الشخصي'}
              </p>
              <div className="mt-4 flex items-center justify-center gap-3 w-40">
                <span className="h-px flex-1 bg-white/30" />
                <span className="text-xs font-brand text-zinc-200">jorero</span>
                <span className="h-px flex-1 bg-white/30" />
              </div>
            </div>
          </div>

          {/* Right Form Panel matching screenshot with Google & Apple below Login */}
          <div className="bg-[#ECE8E1] dark:bg-[#151518] p-7 sm:p-9 flex flex-col justify-center">
            <div className="grid grid-cols-2 border-b border-stone-300 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('login');
                  setError(null);
                }}
                className={`pb-3 text-sm font-semibold transition-colors cursor-pointer border-b-2 ${
                  authTab === 'login'
                    ? 'border-zinc-900 dark:border-[#C8A887] text-zinc-900 dark:text-zinc-50'
                    : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                {lang === 'en' ? 'Login' : 'تسجيل الدخول'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('signup');
                  setError(null);
                }}
                className={`pb-3 text-sm font-semibold transition-colors cursor-pointer border-b-2 ${
                  authTab === 'signup'
                    ? 'border-zinc-900 dark:border-[#C8A887] text-zinc-900 dark:text-zinc-50'
                    : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                {lang === 'en' ? 'Sign Up' : 'حساب جديد'}
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="mt-7 space-y-4">
              {authTab === 'signup' && (
                <div>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={lang === 'en' ? 'Full Name' : 'الاسم الكامل'}
                    className="w-full h-11 px-4 rounded-xl bg-[#E2DDD4] dark:bg-zinc-900 border border-stone-300/70 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#C8A887]"
                  />
                </div>
              )}

              <div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={lang === 'en' ? 'Email Address' : 'البريد الإلكتروني'}
                  className="w-full h-11 px-4 rounded-xl bg-[#E2DDD4] dark:bg-zinc-900 border border-stone-300/70 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#C8A887]"
                />
              </div>

              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={lang === 'en' ? 'Password' : 'كلمة المرور'}
                  className="w-full h-11 px-4 pr-10 rounded-xl bg-[#E2DDD4] dark:bg-zinc-900 border border-stone-300/70 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#C8A887]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {authTab === 'login' && (
                <div className="flex items-center justify-between text-xs pt-1">
                  <label className="inline-flex items-center gap-2 text-zinc-700 dark:text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-stone-400 accent-[#C8A887]"
                    />
                    <span>{lang === 'en' ? 'Remember Me' : 'تذكرني'}</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => setForgotOpen((prev) => !prev)}
                    className="text-zinc-700 dark:text-zinc-300 hover:underline cursor-pointer"
                  >
                    {lang === 'en' ? 'Forgot Password?' : 'نسيت كلمة المرور؟'}
                  </button>
                </div>
              )}

              {forgotOpen && authTab === 'login' && (
                <p className="text-xs text-zinc-600 dark:text-zinc-400 bg-black/5 dark:bg-white/5 p-3 rounded-xl">
                  {lang === 'en'
                    ? 'New accounts can be created instantly on the Sign Up tab with any email and 6+ character password.'
                    : 'يمكنك إنشاء حساب جديد فوراً من تبويب حساب جديد بأي بريد إلكتروني وكلمة مرور من ٦ أحرف على الأقل.'}
                </p>
              )}

              {error && (
                <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 mt-2 rounded-xl bg-[#D1B08E] hover:bg-[#C8A887] text-zinc-950 font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
              >
                <span>
                  {loading
                    ? '...'
                    : authTab === 'login'
                    ? lang === 'en'
                      ? 'Login'
                      : 'دخول'
                    : lang === 'en'
                    ? 'Create Account'
                    : 'إنشاء حساب'}
                </span>
                {!isRtl && <ArrowUpRight className="w-4 h-4" />}
              </button>

              {/* Divider + Circular Google & Apple buttons underneath Login */}
              <div className="pt-2">
                <div className="flex items-center gap-3 my-3">
                  <span className="h-px flex-1 bg-stone-300 dark:bg-zinc-700/80" />
                  <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    {lang === 'en' ? 'or' : 'أو'}
                  </span>
                  <span className="h-px flex-1 bg-stone-300 dark:bg-zinc-700/80" />
                </div>

                <div className="flex items-center justify-center gap-4 pt-1">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleSocialSignIn('google')}
                    aria-label={
                      lang === 'en' ? 'Continue with Google' : 'المتابعة باستخدام Google'
                    }
                    className="w-11 h-11 rounded-full border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-zinc-900 dark:hover:border-[#C8A887] flex items-center justify-center shadow-sm transition-all cursor-pointer disabled:opacity-50"
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#EA4335"
                        d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
                      />
                      <path
                        fill="#34A853"
                        d="M3.5 7.5l3.2 2.4C7.6 7.8 9.6 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4 8.2 2.4 5 4.5 3.5 7.5z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M12 21.6c2.5 0 4.6-.8 6.2-2.2l-2.9-2.4c-.8.5-1.8.9-3.3.9-2.5 0-4.7-1.7-5.5-4l-3.2 2.5C4.9 19.4 8.2 21.6 12 21.6z"
                      />
                      <path
                        fill="#4285F4"
                        d="M21.2 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.3 1.4-1.1 2.4-2.2 3.1l2.9 2.4c1.7-1.6 3-4.1 3-7.8z"
                      />
                    </svg>
                  </button>

                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleSocialSignIn('apple')}
                    aria-label={
                      lang === 'en' ? 'Continue with Apple' : 'المتابعة باستخدام Apple'
                    }
                    className="w-11 h-11 rounded-full border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-zinc-900 dark:hover:border-[#C8A887] text-zinc-900 dark:text-white flex items-center justify-center shadow-sm transition-all cursor-pointer disabled:opacity-50"
                  >
                    <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
                    </svg>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
