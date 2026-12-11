import crypto from 'crypto';

export interface SessionEntry {
  token: string;
  role: 'admin' | 'customer';
  email: string;
  name: string;
  uid?: string;
  createdAt: number;
}

/**
 * Login tokens are signed (HMAC) instead of being kept in memory, so they keep working
 * when the server restarts or runs as several copies (Supabase Edge Functions).
 * Set SESSION_SECRET to any long random text. Without it a secret is derived from
 * your other settings.
 */
const SESSION_SECRET: string =
  (process.env.SESSION_SECRET || '').trim() ||
  crypto
    .createHash('sha256')
    .update(
      `${process.env.ADMIN_PASSCODE || ''}|${process.env.DATABASE_URL || process.env.SUPABASE_DB_URL || process.env.SQL_PASSWORD || ''}|jorero-session`
    )
    .digest('hex');

const SESSION_TTL_MS = { admin: 12 * 60 * 60 * 1000, customer: 30 * 24 * 60 * 60 * 1000 };

function signSession(payload: Record<string, unknown>): string {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function createSessionToken(entry: Omit<SessionEntry, 'token' | 'createdAt'>): string {
  const now = Date.now();
  return signSession({ ...entry, iat: now, exp: now + SESSION_TTL_MS[entry.role] });
}

export function readSessionToken(token: string): SessionEntry | undefined {
  const dot = token.indexOf('.');
  if (dot < 1) return undefined;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return undefined;
  try {
    const data = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SessionEntry & {
      iat: number;
      exp: number;
    };
    if (!data.exp || data.exp < Date.now()) return undefined;
    if (data.role !== 'admin' && data.role !== 'customer') return undefined;
    return { token, role: data.role, email: data.email, name: data.name, uid: data.uid, createdAt: data.iat };
  } catch {
    return undefined;
  }
}

