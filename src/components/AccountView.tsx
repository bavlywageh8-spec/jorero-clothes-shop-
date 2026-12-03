import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  FileText,
  Heart,
  LogOut,
  MapPin,
  User,
} from 'lucide-react';
import { signInWithPopup } from 'firebase/auth';
import { FormEvent, useState } from 'react';
import { formatEgp } from '../data/catalog';
import { auth, googleAuthProvider } from '../lib/firebase';
import { CustomerProfile, Language, OrderRecord, Product } from '../types';

interface AccountViewProps {
  lang: Language;
  products: Product[];
  customer: CustomerProfile | null;
  customerOrders: OrderRecord[];
  wishlistIds: string[];
  onBackToStore: () => void;
  onAuthSuccess: (token: string, customer: CustomerProfile) => void;
  onProfileUpdated: (customer: CustomerProfile) => void;
  onLogout: () => void;
  onToggleWishlist: (id: string) => void;
  onViewOrderDetails: (order: OrderRecord) => void;
  authToken: string | null;
}

export function AccountView({
  lang,
  products,
  customer,
  customerOrders,
  wishlistIds,
  onBackToStore,
  onAuthSuccess,
  onProfileUpdated,
  onLogout,
  onToggleWishlist,
  onViewOrderDetails,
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

  // Signed-in sidebar tabs matching Image 3: My Profile, My Orders, My Wishlist, Addresses, Logout
  const [accountTab, setAccountTab] = useState<
    'profile' | 'orders' | 'wishlist' | 'addresses'
  >('orders');
  const [profileName, setProfileName] = useState(customer?.name || '');
  const [profilePhone, setProfilePhone] = useState(customer?.phone || '');
  const [profileAddress, setProfileAddress] = useState(customer?.address || '');
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);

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
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Authentication failed.');
        return;
      }
      setProfileName(data.customer.name);
      setProfilePhone(data.customer.phone || '');
      setProfileAddress(data.customer.address || '');
      onAuthSuccess(data.token, data.customer);
    } catch {
      setError('Unable to reach server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await cred.user.getIdToken();
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Google Sign-In failed.');
        return;
      }
      setProfileName(data.customer.name);
      setProfilePhone(data.customer.phone || '');
      setProfileAddress(data.customer.address || '');
      onAuthSuccess(data.token, data.customer);
    } catch {
      setError(
        lang === 'en'
          ? 'Google Sign-In was cancelled or failed.'
          : 'تعذر تسجيل الدخول عبر جوجل.'
      );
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

  // Signed-in Customer Account Hub matching Image 3
  if (customer) {
    const savedProducts = products.filter((p) => wishlistIds.includes(p.id));
    const statusText = (step: number) => {
      if (step >= 4) return lang === 'en' ? 'Delivered' : 'تم التسليم';
      if (step === 3) return lang === 'en' ? 'Shipped' : 'تم الشحن';
      if (step === 2) return lang === 'en' ? 'Processing' : 'قيد التجهيز';
      return lang === 'en' ? 'Order Placed' : 'تم الطلب';
    };

    return (
      <div className="min-h-[calc(100vh-4rem)] max-w-[1220px] mx-auto px-4 sm:px-8 py-8">
        <div className="mb-5">
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-2 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{lang === 'en' ? 'Back to store' : 'العودة للمتجر'}</span>
          </button>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0D0D10] border border-stone-200 dark:border-zinc-800/80 grid grid-cols-1 md:grid-cols-12 overflow-hidden min-h-[540px]">
          {/* Left Sidebar matching Image 3 */}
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
              </div>

              <nav aria-label="Account sections" className="mt-5 space-y-1">
                {(
                  [
                    { id: 'profile', label: lang === 'en' ? 'My Profile' : 'ملفي الشخصي', icon: User },
                    { id: 'orders', label: lang === 'en' ? 'My Orders' : 'طلباتي', icon: FileText },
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

          {/* Right Main Area matching Image 3 */}
          <div className="md:col-span-8 lg:col-span-9 p-6 sm:p-8">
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
                                  '/src/assets/images/product_utility_jacket_1796321205983.jpg'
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
                            onClick={() => onViewOrderDetails(order)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#9A7148] dark:text-[#C8A887] hover:underline cursor-pointer"
                          >
                            <span>{lang === 'en' ? 'View Details' : 'عرض التفاصيل'}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {accountTab === 'profile' && (
              <form onSubmit={handleProfileSave} className="space-y-5 max-w-md">
                <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                  {lang === 'en' ? 'My Profile' : 'ملفي الشخصي'}
                </h2>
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
                  className="px-6 h-11 rounded-xl bg-[#C8A887] text-zinc-950 text-sm font-semibold cursor-pointer"
                >
                  {lang === 'en' ? 'Save Changes' : 'حفظ التغييرات'}
                </button>
              </form>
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
      </div>
    );
  }

  // Signed-out Customer Login / Sign Up Split Card
  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-[780px] mb-4">
        <button
          type="button"
          onClick={onBackToStore}
          className="inline-flex items-center gap-2 text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{lang === 'en' ? 'Back to store' : 'العودة للمتجر'}</span>
        </button>
      </div>

      <div className="w-full max-w-[780px] rounded-2xl overflow-hidden border border-stone-200 dark:border-zinc-800 shadow-2xl grid grid-cols-1 md:grid-cols-2">
        <div className="relative min-h-[280px] md:min-h-[470px] bg-zinc-950 flex flex-col items-center justify-center p-8 text-center">
          <img
            src="/src/assets/images/hero_jorero_editorial_1796321205709.jpg"
            alt="jorero fashion editorial"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-top opacity-75"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/50 to-black/40"
          />

          <div className="relative z-10 space-y-2 max-w-xs">
            <h1 className="text-3xl font-bold tracking-tight text-white">
              {authTab === 'login'
                ? lang === 'en'
                  ? 'Welcome Back'
                  : 'مرحباً بعودتك'
                : lang === 'en'
                ? 'Join jorero'
                : 'انضم إلى جوريرو'}
            </h1>
            <p className="text-sm text-zinc-300">
              {authTab === 'login'
                ? lang === 'en'
                  ? 'Login to your account'
                  : 'سجل الدخول إلى حسابك'
                : lang === 'en'
                ? 'Create your studio member account'
                : 'أنشئ حسابك الشخصي'}
            </p>
            <div className="pt-4 flex items-center justify-center gap-3">
              <span className="h-px w-12 bg-white/25" />
              <span className="text-xs text-zinc-300">jorero</span>
              <span className="h-px w-12 bg-white/25" />
            </div>
          </div>
        </div>

        <div className="bg-[#ECE8E1] dark:bg-[#151518] p-7 sm:p-9 flex flex-col justify-between">
          <div>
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
                {!isRtl && <ArrowRight className="w-4 h-4" />}
              </button>

              <div className="pt-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGoogleSignIn}
                  className="w-full h-11 rounded-xl border border-stone-300 dark:border-zinc-700 bg-white/80 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 text-xs font-semibold hover:bg-white dark:hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {lang === 'en' ? 'Continue with Google' : 'المتابعة باستخدام Google'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
