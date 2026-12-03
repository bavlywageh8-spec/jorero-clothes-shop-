import { ArrowLeft, ArrowUpRight, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { Language } from '../types';

interface AdminLoginViewProps {
  lang: Language;
  onBackToStore: () => void;
  onAdminAuthenticated: (token: string, email: string) => void;
}

export function AdminLoginView({
  lang,
  onBackToStore,
  onAdminAuthenticated,
}: AdminLoginViewProps) {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetch('/api/admin/status')
      .then((res) => res.json())
      .then((data) => {
        if (mounted) {
          setConfigured(Boolean(data.configured));
        }
      })
      .catch(() => {
        if (mounted) setConfigured(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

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
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to sign in.');
        return;
      }
      onAdminAuthenticated(data.token, data.admin.email);
    } catch {
      setError('Connection failed. Please verify the server is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden flex items-center justify-center px-4 py-16 bg-[#E8E2D9] dark:bg-[#0D0D10] transition-colors duration-200">
      {/* Sunlit architectural boutique background layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_22%_20%,rgba(255,250,242,0.85),transparent_55%),radial-gradient(circle_at_82%_75%,rgba(200,168,135,0.28),transparent_50%)] dark:bg-[radial-gradient(circle_at_22%_20%,rgba(200,168,135,0.12),transparent_55%),radial-gradient(circle_at_82%_75%,rgba(40,40,46,0.5),transparent_55%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20 dark:opacity-10 bg-[linear-gradient(125deg,transparent_0%,transparent_38%,rgba(140,120,95,0.22)_38%,rgba(140,120,95,0.22)_41%,transparent_41%,transparent_54%,rgba(140,120,95,0.16)_54%,rgba(140,120,95,0.16)_57%,transparent_57%)]"
      />

      {/* Centered Frosted Glass Card matching Image 2 */}
      <div className="relative z-10 w-full max-w-[440px] mt-10 rounded-3xl backdrop-blur-xl bg-[#F7F4EE]/88 dark:bg-[#141418]/90 border border-white/70 dark:border-zinc-800 shadow-[0_24px_70px_-16px_rgba(24,24,27,0.22)] px-7 sm:px-10 pt-14 pb-8">
        {/* Top Overlapping Circular Brand Emblem */}
        <div className="w-24 h-24 rounded-full bg-white dark:bg-zinc-900 border border-stone-200/80 dark:border-zinc-700 shadow-lg -mt-26 mx-auto flex flex-col items-center justify-center">
          <span className="font-brand text-[26px] leading-none font-semibold text-zinc-900 dark:text-zinc-50">
            jorero
          </span>
          <span className="mt-1 text-[8px] font-semibold tracking-[0.22em] text-zinc-600 dark:text-zinc-400">
            ADMINISTRATION
          </span>
        </div>

        {/* Private Workspace Divider */}
        <div className="mt-6 flex items-center justify-center gap-3">
          <span className="h-px flex-1 bg-zinc-400/50 dark:bg-zinc-700" />
          <span className="text-[10px] font-semibold tracking-[0.22em] text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
            {configured === false
              ? lang === 'en'
                ? 'FIRST-RUN SETUP'
                : 'إعداد المشرف'
              : 'PRIVATE WORKSPACE'}
          </span>
          <span className="h-px flex-1 bg-zinc-400/50 dark:bg-zinc-700" />
        </div>

        {/* Editorial Welcome Heading */}
        <div className="mt-4 text-center">
          <h1 className="font-brand text-4xl font-medium tracking-tight text-zinc-900 dark:text-zinc-50">
            Welcome <span className="italic">back.</span>
          </h1>
          <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-400">
            {configured === false
              ? lang === 'en'
                ? 'Claim your administrator credentials to unlock this workspace.'
                : 'أنشئ بيانات المشرف لفتح لوحة التحكم.'
              : lang === 'en'
              ? 'Sign in with your authorized administrator account.'
              : 'سجل الدخول بحساب المسؤول المصرح به.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          {/* Email Field */}
          <div>
            <label
              htmlFor="admin-email"
              className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
            >
              {lang === 'en' ? 'Email' : 'البريد الإلكتروني'}
            </label>
            <div className="flex items-center h-11 rounded-xl bg-white/75 dark:bg-zinc-900/90 border border-stone-300/80 dark:border-zinc-700 focus-within:ring-2 focus-within:ring-[#C8A887] px-3.5">
              <Mail className="w-4 h-4 text-zinc-500 dark:text-zinc-400 shrink-0" strokeWidth={1.75} />
              <span className="mx-3 h-4 w-px bg-stone-300 dark:bg-zinc-700" aria-hidden="true" />
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jorero1@gmail.com"
                className="flex-1 bg-transparent text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none"
              />
            </div>
          </div>

          {/* Password Field */}
          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-1.5"
            >
              {lang === 'en' ? 'Password' : 'كلمة المرور'}
            </label>
            <div className="flex items-center h-11 rounded-xl bg-white/75 dark:bg-zinc-900/90 border border-stone-300/80 dark:border-zinc-700 focus-within:ring-2 focus-within:ring-[#C8A887] px-3.5">
              <Lock className="w-4 h-4 text-zinc-500 dark:text-zinc-400 shrink-0" strokeWidth={1.75} />
              <span className="mx-3 h-4 w-px bg-stone-300 dark:bg-zinc-700" aria-hidden="true" />
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={lang === 'en' ? 'Your password' : 'كلمة المرور'}
                className="flex-1 bg-transparent text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Remember me & Forgot Password */}
          <div className="flex items-center justify-between text-xs pt-0.5">
            <label className="inline-flex items-center gap-2 text-zinc-800 dark:text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-stone-400 accent-zinc-900 dark:accent-[#C8A887]"
              />
              <span>{lang === 'en' ? 'Remember me' : 'تذكرني'}</span>
            </label>

            <button
              type="button"
              onClick={() => setForgotOpen((prev) => !prev)}
              className="text-zinc-700 dark:text-zinc-300 underline underline-offset-2 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
            >
              {lang === 'en' ? 'Forgot Password?' : 'نسيت كلمة المرور؟'}
            </button>
          </div>

          {forgotOpen && (
            <p className="text-xs text-zinc-600 dark:text-zinc-400 bg-black/5 dark:bg-white/5 p-3 rounded-xl">
              {configured === false
                ? 'This workspace has not been claimed yet. Choose your email and a 6+ character password above to initialize admin access.'
                : 'Administrator credentials can be updated via ADMIN_EMAIL and ADMIN_PASSCODE in your environment secrets.'}
            </p>
          )}

          {error && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading || configured === null}
            className="w-full h-12 mt-2 rounded-full bg-[#1C1B18] hover:bg-[#2E2C27] dark:bg-[#C8A887] dark:hover:bg-[#D6B99B] text-white dark:text-zinc-950 font-semibold text-xs tracking-[0.12em] inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
          >
            <span>
              {loading
                ? '...'
                : configured === false
                ? 'CLAIM & SIGN IN'
                : 'SIGN IN'}
            </span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-stone-300/70 dark:border-zinc-800 text-center">
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{lang === 'en' ? 'Back to store' : 'العودة إلى المتجر'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
