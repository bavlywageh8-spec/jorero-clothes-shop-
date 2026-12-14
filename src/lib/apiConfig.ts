declare global {
  interface Window {
    JORERO_CONFIG?: { apiUrl?: string };
  }
}

const LOCAL_KEY = 'jorero-api-url';

/** Address typed on the admin login page. It only exists in this browser. */
export function getLocalApiUrl(): string {
  try {
    return (window.localStorage.getItem(LOCAL_KEY) || '').trim();
  } catch {
    return '';
  }
}

export function saveLocalApiUrl(url: string): void {
  try {
    window.localStorage.setItem(LOCAL_KEY, url);
  } catch {
    // Ignore storage problems
  }
}

export function clearLocalApiUrl(): void {
  try {
    window.localStorage.removeItem(LOCAL_KEY);
  } catch {
    // Ignore storage problems
  }
}

/** The address every visitor gets: public/config.js first, then the VITE_API_URL build setting. */
export function getPublicApiBase(): string {
  const fromFile = (typeof window !== 'undefined' ? window.JORERO_CONFIG?.apiUrl : '') || '';
  const fromBuild = (import.meta.env.VITE_API_URL as string | undefined) || '';
  return (fromFile.trim() || fromBuild.trim()).replace(/\/+$/, '');
}

/**
 * Address of the jorero server (for example the Supabase function):
 *   https://YOUR-REF.supabase.co/functions/v1
 * Order: the address saved on the admin login page (this browser only),
 * then public/config.js, then the VITE_API_URL build setting.
 * Empty means "the server is on the same address as the shop".
 */
export function getApiBase(): string {
  return (getLocalApiUrl() || getPublicApiBase()).replace(/\/+$/, '');
}

/** True when the address works only in this browser and customers still do not have it. */
export function isApiOnlyLocal(): boolean {
  return Boolean(getLocalApiUrl()) && !getPublicApiBase();
}

/**
 * Turns whatever the owner pasted into the right address.
 *   https://abc.supabase.co                      -> https://abc.supabase.co/functions/v1
 *   https://abc.supabase.co/functions/v1/api     -> https://abc.supabase.co/functions/v1
 * Returns null when it is not a web address.
 */
export function normalizeApiUrl(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(url.protocol) || !url.hostname.includes('.')) return null;
  if (url.hostname.endsWith('.supabase.co')) return `${url.origin}/functions/v1`;
  const path = url.pathname.replace(/\/api(\/.*)?$/, '').replace(/\/+$/, '');
  return `${url.origin}${path}`;
}

/** Link that opens public/config.js for editing in the owner's GitHub repo (when on github.io). */
export function githubConfigEditLink(): string | null {
  if (typeof window === 'undefined' || !window.location.hostname.endsWith('.github.io')) return null;
  const owner = window.location.hostname.split('.')[0];
  const repo = window.location.pathname.split('/')[1] || `${owner}.github.io`;
  return `https://github.com/${owner}/${repo}/edit/main/public/config.js`;
}

export interface ApiTestResult {
  ok: boolean;
  address: string;
  summary: string;
  hint: string;
}

/** Calls /api/health and explains in plain words what is wrong when it fails. */
export async function testApi(t: (en: string, ar: string) => string): Promise<ApiTestResult> {
  const base = getApiBase();
  const address = base || t('(not set)', '(غير محدد)');
  const notSetHint = t(
    'No server address is set yet. Paste your Supabase address in the box below and press Save and test.',
    'لم يتم تحديد عنوان الخادم بعد. الصق عنوان Supabase في الخانة أدناه ثم اضغط حفظ وفحص.'
  );

  let res: Response;
  try {
    res = await fetch(`${base}/api/health`);
  } catch {
    return {
      ok: false,
      address,
      summary: t('The browser could not connect.', 'تعذر على المتصفح الاتصال.'),
      hint: base
        ? t(
            '1) In Supabase open Edge Functions > api and turn OFF "Verify JWT". 2) Make sure the function is deployed and named exactly api. 3) Check the address in public/config.js.',
            '1) في Supabase افتح Edge Functions > api وأوقف "Verify JWT". 2) تأكد أن الدالة منشورة وباسم api بالضبط. 3) راجع العنوان في public/config.js.'
          )
        : notSetHint,
    };
  }

  const type = res.headers.get('content-type') || '';
  let body: Record<string, unknown> | null = null;
  if (type.includes('application/json')) {
    try {
      body = (await res.json()) as Record<string, unknown>;
    } catch {
      body = null;
    }
  }

  if (res.ok && body?.ok === true) {
    return { ok: true, address, summary: t('Server connected.', 'الخادم متصل.'), hint: '' };
  }
  if (!body && !base) {
    return { ok: false, address, summary: `HTTP ${res.status}`, hint: notSetHint };
  }
  const message = String(body?.message || body?.error || body?.code || '').slice(0, 200);
  if (res.status === 401) {
    return {
      ok: false,
      address,
      summary: `HTTP 401 ${message}`.trim(),
      hint: t(
        'Supabase is blocking the request. Open Edge Functions > api and turn OFF "Verify JWT", then save.',
        'Supabase يمنع الطلب. افتح Edge Functions > api وأوقف "Verify JWT" ثم احفظ.'
      ),
    };
  }
  if (res.status === 404) {
    return {
      ok: false,
      address,
      summary: `HTTP 404 ${message}`.trim(),
      hint: t(
        'Function not found. In Supabase the function must be named exactly api, and the address must end with /functions/v1 (nothing after it).',
        'الدالة غير موجودة. يجب أن يكون اسمها api بالضبط، ويجب أن ينتهي العنوان بـ /functions/v1 بدون أي شيء بعده.'
      ),
    };
  }
  return {
    ok: false,
    address,
    summary: `HTTP ${res.status} ${message}`.trim(),
    hint: t(
      'The function was found but it failed. In Supabase open Edge Functions > api > Logs and read the first red line. Also check the secrets (DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSCODE, SESSION_SECRET).',
      'تم العثور على الدالة لكنها فشلت. في Supabase افتح Edge Functions > api > Logs واقرأ أول سطر أحمر. وراجع الأسرار (DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSCODE, SESSION_SECRET).'
    ),
  };
}
