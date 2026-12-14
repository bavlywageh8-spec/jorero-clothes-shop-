import { ArrowLeft, ArrowUpRight, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import {
  clearLocalApiUrl,
  getLocalApiUrl,
  normalizeApiUrl,
  saveLocalApiUrl,
  testApi,
  type ApiTestResult,
} from '../lib/apiConfig.ts';
import { Language } from '../types';

interface AdminLoginViewProps {
  lang: Language;
  onBackToStore: () => void;
  onAdminAuthenticated: (token: string, email: string) => void;
}

/** Reads a fetch response as JSON; returns null when the server sent HTML (no backend). */
async function readJson(res: Response): Promise<Record<string, any> | null> {
  const type = res.headers.get('content-type') || '';
  if (!type.includes('application/json')) return null;
  try {
    return await res.json();
  } catch {
    return null;
  }
}

export function AdminLoginView({
  lang,
  onBackToStore,
  onAdminAuthenticated,
}: AdminLoginViewProps) {
  const t = (en: string, ar: string) => (lang === 'en' ? en : ar);

  const [configured, setConfigured] = useState<boolean | null>(null);
  const [serverReachable, setServerReachable] = useState(true);
  const [check, setCheck] = useState<ApiTestResult | null>(null);
  const [checking, setChecking] = useState(false);
  const [statusProblem, setStatusProblem] = useState<string | null>(null);
  const [addressInput, setAddressInput] = useState(getLocalApiUrl());
  const [addressError, setAddressError] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Saves the Supabase address in this browser, then reloads so every request uses it.
  const saveAddress = () => {
    const normalized = normalizeApiUrl(addressInput);
    if (!normalized) {
      setAddressError(
        t(
          'That does not look like a web address. Example: https://abcdefghijk.supabase.co',
          'هذا ليس عنواناً صحيحاً. مثال: https://abcdefghijk.supabase.co'
        )
      );
      return;
    }
    saveLocalApiUrl(normalized);
    try {
      window.sessionStorage.setItem('jorero-open-admin', '1');
    } catch {
      // Ignore storage problems
    }
    window.location.reload();
  };

  const removeSavedAddress = () => {
    clearLocalApiUrl();
    try {
      window.sessionStorage.setItem('jorero-open-admin', '1');
    } catch {
      // Ignore storage problems
    }
    window.location.reload();
  };

  const runCheck = async () => {
    setChecking(true);
    const result = await testApi(t);
    setCheck(result);
    setChecking(false);
    return result;
  };

  useEffect(() => {
    let mounted = true;
    fetch('/api/admin/status')
      .then(async (res) => {
        const data = await readJson(res);
        if (!mounted) return;
        if (!data) {
          setServerReachable(false);
          setConfigured(true);
          runCheck();
          return;
        }
        if (!res.ok) {
          // The server answered but it has a problem (for example the database login is wrong)
          setConfigured(true);
          setStatusProblem(String(data.error || data.message || `HTTP ${res.status}`).slice(0, 220));
          runCheck();
          return;
        }
        setConfigured(Boolean(data.configured));
        setCheck({ ok: true, address: '', summary: t('Server connected.', 'الخادم متصل.'), hint: '' });
      })
      .catch(() => {
        if (mounted) {
          setServerReachable(false);
          setConfigured(true);
          runCheck();
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Remember the admin email on this device when "Remember me" is ticked
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('jorero-admin-email');
      if (saved) setEmail(saved);
    } catch {
      // Ignore storage problems
    }
  }, []);

  const serverMessage = t(
    'The admin server is not reachable. See the connection test below for the reason.',
    'تعذر الوصول إلى خادم لوحة التحكم. راجع فحص الاتصال أدناه لمعرفة السبب.'
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint = configured === false ? '/api/admin/setup' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await readJson(res);
      if (!data) {
        setServerReachable(false);
        setError(serverMessage);
        runCheck();
        return;
      }
      if (!res.ok) {
        setError(data.error || t('Unable to sign in.', 'تعذر تسجيل الدخول.'));
        return;
      }
      try {
        if (rememberMe) window.localStorage.setItem('jorero-admin-email', email.trim());
        else window.localStorage.removeItem('jorero-admin-email');
      } catch {
        // Ignore storage problems
      }
      onAdminAuthenticated(data.token, data.admin.email);
    } catch {
      setServerReachable(false);
      setError(serverMessage);
      runCheck();
    } finally {
      setLoading(false);
    }
  };

  const fieldWrap =
    'flex items-center h-12 rounded-xl bg-white/60 border border-stone-300/70 focus-within:ring-2 focus-within:ring-[#B89468] focus-within:bg-white/80 px-4';

  return (
    <div className="relative min-h-screen w-full overflow-hidden flex items-center justify-center px-4 pt-28 pb-14 bg-[#B79F86]">
      {/* Boutique photo background */}
      <img
        src="./src/assets/images/admin_login_bg.jpg"
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center"
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-black/5" />

      {/* Frosted glass card */}
      <div className="relative z-10 w-full max-w-[520px] rounded-[2rem] backdrop-blur-2xl bg-[#F1ECE5]/80 border border-white/70 shadow-[0_30px_80px_-20px_rgba(60,40,20,0.45)] px-7 sm:px-12 pt-32 pb-9">
        {/* Overlapping circular brand emblem */}
        <div className="absolute left-1/2 -top-14 -translate-x-1/2 w-40 h-40 rounded-full bg-[#FBFAF8] shadow-[0_12px_40px_-10px_rgba(60,40,20,0.35)] flex flex-col items-center justify-center">
          <span className="font-brand text-[44px] leading-none font-medium text-zinc-900">
            jorero
          </span>
          <span className="mt-2 text-[9px] font-semibold tracking-[0.24em] text-zinc-800">
            ADMINISTRATION
          </span>
        </div>

        <div className="flex items-center justify-center gap-3">
          <span className="h-px flex-1 bg-zinc-800/60" />
          <span className="text-[11px] font-semibold tracking-[0.3em] text-zinc-800 whitespace-nowrap">
            {configured === false ? t('FIRST-RUN SETUP', 'إعداد المشرف') : 'PRIVATE WORKSPACE'}
          </span>
          <span className="h-px flex-1 bg-zinc-800/60" />
        </div>

        <div className="mt-4 text-center">
          <h1 className="font-brand text-5xl font-medium tracking-tight text-zinc-950">
            Welcome <span className="italic">back.</span>
          </h1>
          <p className="mt-3 text-sm text-zinc-800">
            {configured === false
              ? t(
                  'Claim your administrator credentials to unlock this workspace.',
                  'أنشئ بيانات المشرف لفتح لوحة التحكم.'
                )
              : t(
                  'Sign in with your authorized administrator account.',
                  'سجل الدخول بحساب المسؤول المصرح به.'
                )}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <div>
            <label htmlFor="admin-email" className="block text-sm font-semibold text-zinc-900 mb-2">
              {t('Email', 'البريد الإلكتروني')}
            </label>
            <div className={fieldWrap}>
              <Mail className="w-5 h-5 text-zinc-700 shrink-0" strokeWidth={1.5} />
              <span className="mx-3 h-5 w-px bg-stone-400/60" aria-hidden="true" />
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jorero1@gmail.com"
                className="flex-1 min-w-0 bg-transparent text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-sm font-semibold text-zinc-900 mb-2"
            >
              {t('Password', 'كلمة المرور')}
            </label>
            <div className={fieldWrap}>
              <Lock className="w-5 h-5 text-zinc-700 shrink-0" strokeWidth={1.5} />
              <span className="mx-3 h-5 w-px bg-stone-400/60" aria-hidden="true" />
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('Your password', 'كلمة المرور')}
                className="flex-1 min-w-0 bg-transparent text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="text-zinc-600 hover:text-zinc-900 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-sm">
            <label className="inline-flex items-center gap-2.5 text-zinc-900 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-[18px] h-[18px] rounded accent-zinc-900"
              />
              <span>{t('Remember me', 'تذكرني')}</span>
            </label>
            <button
              type="button"
              onClick={() => setForgotOpen((prev) => !prev)}
              className="text-[#6B4A2B] underline underline-offset-2 hover:text-zinc-950 cursor-pointer"
            >
              {t('Forgot Password?', 'نسيت كلمة المرور؟')}
            </button>
          </div>

          {forgotOpen && (
            <p className="text-xs text-zinc-800 bg-black/5 p-3 rounded-xl">
              {configured === false
                ? t(
                    'This workspace has not been claimed yet. Choose your email and a 6+ character password above to initialize admin access.',
                    'لم يتم إنشاء حساب المشرف بعد. اختر بريدك وكلمة مرور من 6 أحرف أو أكثر.'
                  )
                : t(
                    'Administrator credentials can be updated via ADMIN_EMAIL and ADMIN_PASSCODE in your server environment settings.',
                    'يمكن تغيير بيانات المشرف من خلال ADMIN_EMAIL و ADMIN_PASSCODE في إعدادات الخادم.'
                  )}
            </p>
          )}

          {!serverReachable && !error && (
            <p className="text-xs font-medium text-amber-800 bg-amber-500/15 p-3 rounded-xl">
              {serverMessage}
            </p>
          )}
          {error && (
            <p className="text-xs font-medium text-red-700 bg-red-500/10 p-3 rounded-xl">{error}</p>
          )}
          {statusProblem && (
            <p className="text-xs font-medium text-red-700 bg-red-500/10 p-3 rounded-xl">
              {t('The server answered with a problem: ', 'الخادم أرجع مشكلة: ')}
              {statusProblem}
            </p>
          )}
          {check && !check.ok && (
            <div className="rounded-xl bg-black/5 p-3 text-[11px] leading-relaxed text-zinc-800 space-y-1">
              <p className="font-semibold">{t('Connection test', 'فحص الاتصال')}</p>
              <p className="break-all">
                {t('Address: ', 'العنوان: ')}
                <span className="font-mono">{check.address}</span>
              </p>
              <p>
                {t('Result: ', 'النتيجة: ')}
                {check.summary}
              </p>
              <p>{check.hint}</p>

              <div className="pt-2 space-y-1.5">
                <label htmlFor="admin-api-address" className="block font-semibold">
                  {t('Your Supabase address', 'عنوان Supabase الخاص بك')}
                </label>
                <input
                  id="admin-api-address"
                  type="url"
                  value={addressInput}
                  onChange={(e) => {
                    setAddressInput(e.target.value);
                    setAddressError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      saveAddress();
                    }
                  }}
                  placeholder="https://abcdefghijk.supabase.co"
                  className="w-full h-10 rounded-lg bg-white/70 border border-stone-300/80 px-3 text-xs font-mono text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#B89468]"
                />
                {addressError && <p className="text-red-700">{addressError}</p>}
                <p className="text-zinc-600">
                  {t(
                    'Find it in Supabase: Project Settings > API > Project URL. You can paste it as it is.',
                    'تجده في Supabase: Project Settings > API > Project URL. الصقه كما هو.'
                  )}
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={saveAddress}
                    className="h-9 px-4 rounded-full bg-[#1B1916] text-white text-xs font-semibold cursor-pointer hover:bg-black"
                  >
                    {t('Save and test', 'حفظ وفحص')}
                  </button>
                  <button
                    type="button"
                    onClick={runCheck}
                    disabled={checking}
                    className="underline underline-offset-2 text-[#6B4A2B] cursor-pointer disabled:opacity-60"
                  >
                    {checking ? '...' : t('Check again', 'افحص مرة أخرى')}
                  </button>
                  {getLocalApiUrl() && (
                    <button
                      type="button"
                      onClick={removeSavedAddress}
                      className="underline underline-offset-2 text-zinc-600 cursor-pointer"
                    >
                      {t('Remove saved address', 'حذف العنوان المحفوظ')}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || configured === null}
            className="w-full h-14 rounded-full bg-[#1B1916] hover:bg-black text-white font-semibold text-sm tracking-[0.16em] inline-flex items-center justify-center gap-2 shadow-lg shadow-black/20 transition-colors disabled:opacity-60 cursor-pointer"
          >
            <span>
              {loading ? '...' : configured === false ? 'CLAIM & SIGN IN' : 'SIGN IN'}
            </span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-5 flex flex-col items-center">
          <span className="h-px w-32 bg-zinc-800/50" />
          <button
            type="button"
            onClick={onBackToStore}
            className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-zinc-900 hover:text-black cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t('Back to store', 'العودة إلى المتجر')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
