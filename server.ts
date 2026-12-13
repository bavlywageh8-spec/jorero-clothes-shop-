import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';
import {
  appendSupportMessageRecord,
  countCustomers,
  createAdminRecord,
  createCustomerRecord,
  createOrderRecord,
  createOrderReviewRecord,
  createProductRecord,
  createSupportThreadRecord,
  deleteProductRecord,
  findCustomerByEmail,
  findOrderById,
  GarmentSize,
  getClaimedAdmin,
  getProductRecord,
  getStoreSettings,
  getSupportThreadWithSecret,
  hashThreadToken,
  listOrderReviews,
  listOrders,
  listProducts,
  listSupportThreads,
  markSupportThreadRead,
  ProductDto,
  type ProductUpdates,
  SupportChatMessageDto,
  updateCustomerProfileRecord,
  updateOrderStatusStep,
  updateProductRecord,
  updateStoreSettings,
} from './src/db/repository.ts';
import { getOrCreateUser } from './src/db/users.ts';
import { verifyFirebaseIdToken } from './src/lib/firebase-verify.ts';
import { createSessionToken, readSessionToken, type SessionEntry } from './src/lib/sessionToken.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

function constantTimeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

const sessions = {
  get: (token: string) => readSessionToken(token),
  // Tokens are signed, so there is nothing stored to delete. They expire on their own.
  delete: (_token: string) => undefined,
};
const wsClients = new Map<WebSocket, { role: 'admin' | 'customer'; threadId?: string }>();

const monthlySales = [
  { month: 'Jan', revenue: 42000 },
  { month: 'Feb', revenue: 64500 },
  { month: 'Mar', revenue: 58200 },
  { month: 'Apr', revenue: 89400 },
  { month: 'May', revenue: 83100 },
  { month: 'Jun', revenue: 125680 },
];

function formatClockTime(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function sendWsJson(ws: WebSocket, payload: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

async function broadcastSupportThreadUpdate(
  threadId: string,
  eventType: 'thread:message' | 'thread:updated',
  message?: SupportChatMessageDto
) {
  try {
    const result = await getSupportThreadWithSecret(threadId);
    if (!result) return;
    for (const [client, meta] of wsClients.entries()) {
      if (meta.role === 'admin' || (meta.role === 'customer' && meta.threadId === threadId)) {
        sendWsJson(client, {
          type: eventType,
          threadId,
          thread: result.thread,
          ...(message ? { message } : {}),
        });
      }
    }
  } catch (err) {
    console.error('broadcastSupportThreadUpdate failed:', err);
  }
}

function getBearerToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  return auth.slice(7).trim() || null;
}

function requireRole(role: 'admin' | 'customer') {
  return (req: Request, res: Response, next: NextFunction) => {
    const token = getBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const session = sessions.get(token);
    if (!session || session.role !== role) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }
    (req as Request & { session?: SessionEntry }).session = session;
    next();
  };
}

/** Accepts a small uploaded photo (data URL) or a normal image path/URL. Returns null if not valid. */
function cleanImage(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const v = value.trim();
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(v) && v.length <= 1_800_000) {
    return v;
  }
  if (v.length > 0 && v.length <= 500 && /^(https?:\/\/|\.\/|\/)/.test(v)) return v;
  return null;
}

function cleanColors(value: unknown) {
  if (!Array.isArray(value) || value.length === 0 || value.length > 12) return null;
  const out: Array<{ name: { en: string; ar: string }; hex: string; image?: string }> = [];
  for (const item of value) {
    const en = typeof item?.name?.en === 'string' ? item.name.en.trim().slice(0, 30) : '';
    const ar = typeof item?.name?.ar === 'string' ? item.name.ar.trim().slice(0, 30) : '';
    const hex = typeof item?.hex === 'string' && /^#[0-9a-fA-F]{6}$/.test(item.hex) ? item.hex : null;
    if (!en || !hex) return null;
    const entry: { name: { en: string; ar: string }; hex: string; image?: string } = {
      name: { en, ar: ar || en },
      hex,
    };
    if (item.image !== undefined && item.image !== null && item.image !== '') {
      const img = cleanImage(item.image);
      if (!img) return null;
      entry.image = img;
    }
    out.push(entry);
  }
  return out;
}

function cleanSizeGuide(value: unknown): Record<string, number[]> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const out: Record<string, number[]> = {};
  for (const [size, row] of Object.entries(value as Record<string, unknown>)) {
    if (!['S', 'M', 'L', 'XL', 'XXL'].includes(size) || !Array.isArray(row) || row.length > 6) return null;
    const nums = row.map((n) => Number(n));
    if (nums.some((n) => !Number.isFinite(n) || n < 0 || n > 300)) return null;
    out[size] = nums;
  }
  return out;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function startServer(options: { edge?: boolean } = {}) {
  const app = express();
  // On Supabase the address can arrive with or without the function name in front
  // (".../api/admin/status" or "/admin/status"). Make both work.
  if (options.edge) {
    app.use((req, _res, next) => {
      const [path, query = ''] = (req.url || '/').split('?');
      let fixed = path;
      if (fixed.startsWith('/api/api/')) fixed = fixed.slice(4);
      else if (fixed !== '/api' && !fixed.startsWith('/api/')) fixed = `/api${fixed === '/' ? '' : fixed}`;
      req.url = query ? `${fixed}?${query}` : fixed;
      next();
    });
  }

  // Optional: allow the storefront to be hosted somewhere else (for example GitHub Pages).
  // Set CORS_ORIGIN to a comma separated list such as https://yourname.github.io
  const allowedOrigins = (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    const allowAll = allowedOrigins.length === 0 || allowedOrigins.includes('*');
    if (origin && (allowAll || allowedOrigins.includes(origin.replace(/\/+$/, '')))) {
      res.setHeader('Access-Control-Allow-Origin', allowAll ? '*' : origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader(
        'Access-Control-Allow-Headers',
        String(req.headers['access-control-request-headers'] || 'Content-Type, Authorization, x-thread-token')
      );
      res.setHeader('Access-Control-Max-Age', '86400');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    }
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  // Product photos uploaded from the admin page are sent as small data URLs.
  app.use(express.json({ limit: '3mb' }));

  // Public storefront catalog & settings backed by Cloud SQL PostgreSQL
  app.get('/api/storefront', async (_req, res) => {
    try {
      const [allProducts, settings, recentReviews] = await Promise.all([
        listProducts(),
        getStoreSettings(),
        listOrderReviews(),
      ]);
      res.json({
        products: allProducts,
        settings,
        reviews: recentReviews,
      });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to load storefront.',
      });
    }
  });

  // Public order placement persisted to PostgreSQL
  app.post('/api/orders', async (req, res) => {
    try {
      const { customerName, email, phone, address, paymentMethod, items, promoCode } = req.body ?? {};
      if (
        typeof customerName !== 'string' ||
        typeof phone !== 'string' ||
        typeof address !== 'string' ||
        !Array.isArray(items) ||
        items.length === 0 ||
        !customerName.trim() ||
        !phone.trim() ||
        !address.trim()
      ) {
        res.status(400).json({ error: 'Invalid order payload' });
        return;
      }

      const token = getBearerToken(req);
      const session = token ? sessions.get(token) : undefined;
      const [allProducts, settings] = await Promise.all([listProducts(), getStoreSettings()]);

      let subtotal = 0;
      const verifiedItems: Array<{
        productId: string;
        name: string;
        size: GarmentSize;
        quantity: number;
        priceEgp: number;
        image?: string;
      }> = [];

      for (const entry of items) {
        if (!entry || typeof entry.productId !== 'string' || typeof entry.quantity !== 'number') {
          res.status(400).json({ error: 'Invalid item entry' });
          return;
        }
        const product = allProducts.find((p) => p.id === entry.productId);
        if (!product || entry.quantity < 1 || entry.quantity > 20) {
          res.status(400).json({ error: 'Invalid product or quantity' });
          return;
        }
        const size: GarmentSize = ['S', 'M', 'L', 'XL', 'XXL'].includes(entry.size)
          ? entry.size
          : 'M';
        subtotal += product.priceEgp * entry.quantity;
        verifiedItems.push({
          productId: product.id,
          name: product.name.en,
          size,
          quantity: entry.quantity,
          priceEgp: product.priceEgp,
          image: product.image,
        });
      }

      const applyPromo =
        settings.promoEnabled &&
        typeof promoCode === 'string' &&
        promoCode.trim().toUpperCase() === settings.promoCode.toUpperCase();

      const discount = applyPromo
        ? Math.round((subtotal * settings.promoDiscountPercent) / 100)
        : 0;
      const afterDiscount = subtotal - discount;
      let isFirstOrderFreeShipping = false;
      if (session?.role === 'customer' && session.email) {
        const priorOrders = await listOrders(session.email);
        if (priorOrders.length === 0) {
          isFirstOrderFreeShipping = true;
        }
      }
      const shipping =
        isFirstOrderFreeShipping || afterDiscount >= settings.freeShippingThresholdEgp
          ? 0
          : 75;
      const totalEgp = afterDiscount + shipping;

      const createdAtLabel = new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      });

      const explicitEmail =
        typeof email === 'string' && isValidEmail(email.trim())
          ? email.trim().toLowerCase().slice(0, 120)
          : undefined;

      const newOrder = await createOrderRecord({
        userUid: session?.uid,
        customerEmail:
          session?.role === 'customer' ? session.email : explicitEmail,
        customerName: customerName.trim().slice(0, 80),
        phone: phone.trim().slice(0, 30),
        address: address.trim().slice(0, 200),
        paymentMethod: paymentMethod === 'card' ? 'card' : 'cod',
        totalEgp,
        createdAtLabel,
        items: verifiedItems,
      });

      res.status(201).json({ order: newOrder });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to create order.',
      });
    }
  });

  app.get('/api/orders/lookup/:id', async (req, res) => {
    try {
      const found = await findOrderById(decodeURIComponent(req.params.id));
      if (!found) {
        res.status(404).json({ error: 'Order not found' });
        return;
      }
      res.json({ order: found });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to look up order.',
      });
    }
  });

  // Order Review Endpoint (Stars required 1-5; reviewerName and reviewText optional)
  app.post('/api/reviews', async (req, res) => {
    try {
      const { orderId, stars, reviewerName, reviewText } = req.body ?? {};
      if (typeof stars !== 'number' || stars < 1 || stars > 5) {
        res.status(400).json({ error: 'Star rating between 1 and 5 is required.' });
        return;
      }
      const cleanOrderId =
        typeof orderId === 'string' && orderId.trim() ? orderId.trim().slice(0, 30) : '#JOR-ORDER';
      const cleanName =
        typeof reviewerName === 'string' && reviewerName.trim()
          ? reviewerName.trim().slice(0, 80)
          : undefined;
      const cleanText =
        typeof reviewText === 'string' && reviewText.trim()
          ? reviewText.trim().slice(0, 1000)
          : undefined;

      const review = await createOrderReviewRecord({
        orderId: cleanOrderId,
        stars: Math.round(stars),
        reviewerName: cleanName,
        reviewText: cleanText,
      });

      res.status(201).json({ review });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to submit review.',
      });
    }
  });

  app.get('/api/reviews', async (_req, res) => {
    try {
      const reviews = await listOrderReviews();
      res.json({ reviews });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to load reviews.',
      });
    }
  });

  // Social Sign-In (Google & Apple via Firebase Auth) verified on server + synced to PostgreSQL
  const handleSocialAuth = async (req: Request, res: Response) => {
    try {
      const { idToken } = req.body ?? {};
      if (typeof idToken !== 'string' || !idToken.trim()) {
        res.status(400).json({ error: 'Social ID token is required.' });
        return;
      }

      const decoded = await verifyFirebaseIdToken(idToken);
      const email = (decoded.email || '').trim().toLowerCase();
      if (!email) {
        res.status(400).json({ error: 'Account email unavailable from provider.' });
        return;
      }
      const displayName = (decoded.name || email.split('@')[0] || 'jorero Member').slice(0, 80);

      const userRow = await getOrCreateUser(decoded.uid, email, displayName);

      // Ensure customer profile row exists for unified profile/orders lookup
      let existingCustomer = await findCustomerByEmail(email);
      if (!existingCustomer) {
        existingCustomer = await createCustomerRecord({
          id: `cus-${decoded.uid.slice(0, 8)}`,
          name: userRow.name || displayName,
          email,
          phone: userRow.phone || '',
          address: userRow.address || '',
          passwordHash: hashPassword(crypto.randomBytes(24).toString('hex')),
          createdAt: new Date().toLocaleDateString('en-US', {
            month: 'short',
            day: '2-digit',
            year: 'numeric',
          }),
        });
      }

      const token = createSessionToken({
        role: 'customer',
        email,
        name: existingCustomer.name,
        uid: decoded.uid,
      });

      res.json({
        token,
        customer: {
          id: existingCustomer.id,
          name: existingCustomer.name,
          email: existingCustomer.email,
          phone: existingCustomer.phone,
          address: existingCustomer.address,
          createdAt: existingCustomer.createdAt,
        },
      });
    } catch (error) {
      console.error('Social Sign-In verification failed:', error);
      res.status(401).json({ error: 'Social Sign-In verification failed.' });
    }
  };

  app.post('/api/auth/google', handleSocialAuth);
  app.post('/api/auth/social', handleSocialAuth);

  // Customer Email/Password Auth backed by PostgreSQL
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { name, email, password, phone, address } = req.body ?? {};
      if (
        typeof name !== 'string' ||
        typeof email !== 'string' ||
        typeof password !== 'string' ||
        !name.trim() ||
        !isValidEmail(email.trim()) ||
        password.length < 6
      ) {
        res.status(400).json({ error: 'Valid name, email, and 6+ character password are required.' });
        return;
      }

      const normalizedEmail = email.trim().toLowerCase();
      const existing = await findCustomerByEmail(normalizedEmail);
      if (existing) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      const account = await createCustomerRecord({
        id: `cus-${crypto.randomUUID().slice(0, 8)}`,
        name: name.trim().slice(0, 80),
        email: normalizedEmail,
        phone: typeof phone === 'string' ? phone.trim().slice(0, 30) : '',
        address: typeof address === 'string' ? address.trim().slice(0, 200) : '',
        passwordHash: hashPassword(password),
        createdAt: 'Dec 03, 2026',
      });

      const token = createSessionToken({
        role: 'customer',
        email: account.email,
        name: account.name,
      });

      res.status(201).json({
        token,
        customer: {
          id: account.id,
          name: account.name,
          email: account.email,
          phone: account.phone,
          address: account.address,
          createdAt: account.createdAt,
        },
      });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Registration failed.',
      });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body ?? {};
      if (typeof email !== 'string' || typeof password !== 'string') {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }
      const normalizedEmail = email.trim().toLowerCase();
      const account = await findCustomerByEmail(normalizedEmail);
      if (!account || !verifyPassword(password, account.passwordHash)) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const token = createSessionToken({
        role: 'customer',
        email: account.email,
        name: account.name,
      });

      res.json({
        token,
        customer: {
          id: account.id,
          name: account.name,
          email: account.email,
          phone: account.phone,
          address: account.address,
          createdAt: account.createdAt,
        },
      });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Login failed.',
      });
    }
  });

  app.get('/api/auth/me', requireRole('customer'), async (req, res) => {
    try {
      const session = (req as Request & { session?: SessionEntry }).session!;
      const account = await findCustomerByEmail(session.email);
      if (!account) {
        res.status(404).json({ error: 'Account not found' });
        return;
      }
      const customerOrders = await listOrders(account.email);
      res.json({
        customer: {
          id: account.id,
          name: account.name,
          email: account.email,
          phone: account.phone,
          address: account.address,
          createdAt: account.createdAt,
        },
        orders: customerOrders,
      });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to load profile.',
      });
    }
  });

  app.put('/api/auth/profile', requireRole('customer'), async (req, res) => {
    try {
      const session = (req as Request & { session?: SessionEntry }).session!;
      const { name, phone, address } = req.body ?? {};
      const updates: { name?: string; phone?: string; address?: string } = {};
      if (typeof name === 'string' && name.trim()) updates.name = name.trim().slice(0, 80);
      if (typeof phone === 'string') updates.phone = phone.trim().slice(0, 30);
      if (typeof address === 'string') updates.address = address.trim().slice(0, 200);

      const updated = await updateCustomerProfileRecord(session.email, updates);
      if (!updated) {
        res.status(404).json({ error: 'Account not found' });
        return;
      }
      res.json({
        customer: {
          id: updated.id,
          name: updated.name,
          email: updated.email,
          phone: updated.phone,
          address: updated.address,
          createdAt: updated.createdAt,
        },
      });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to update profile.',
      });
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = getBearerToken(req);
    if (token) sessions.delete(token);
    res.json({ ok: true });
  });

  // Admin Auth Endpoints (env override or persistent DB first-run claim)
  app.get('/api/admin/status', async (_req, res) => {
    try {
      const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
      if (envPasscode.length > 0) {
        res.json({ configured: true });
        return;
      }
      const claimed = await getClaimedAdmin();
      res.json({ configured: claimed !== null });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to verify admin status.',
      });
    }
  });

  app.post('/api/admin/setup', async (req, res) => {
    try {
      const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
      const existingClaimed = await getClaimedAdmin();
      if (envPasscode.length > 0 || existingClaimed !== null) {
        res.status(409).json({ error: 'Admin account is already configured.' });
        return;
      }
      const { email, password } = req.body ?? {};
      if (
        typeof email !== 'string' ||
        typeof password !== 'string' ||
        !isValidEmail(email.trim()) ||
        password.length < 6
      ) {
        res.status(400).json({ error: 'Enter a valid email and a password of at least 6 characters.' });
        return;
      }
      const normalizedEmail = email.trim().toLowerCase();
      await createAdminRecord(normalizedEmail, hashPassword(password));

      const token = createSessionToken({
        role: 'admin',
        email: normalizedEmail,
        name: 'Administrator',
      });

      res.status(201).json({
        token,
        admin: { email: normalizedEmail },
      });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Admin setup failed.',
      });
    }
  });

  app.post('/api/admin/login', async (req, res) => {
    try {
      const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
      const envEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
      const { email, password } = req.body ?? {};

      if (typeof email !== 'string' || typeof password !== 'string') {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }

      const normalizedEmail = email.trim().toLowerCase();

      if (envPasscode.length > 0) {
        const emailOk = envEmail
          ? constantTimeEquals(normalizedEmail, envEmail)
          : isValidEmail(normalizedEmail);
        const passOk = constantTimeEquals(password, envPasscode);
        if (!emailOk || !passOk) {
          res.status(401).json({ error: 'Invalid administrator credentials.' });
          return;
        }
      } else {
        const claimed = await getClaimedAdmin();
        if (!claimed) {
          res.status(400).json({ error: 'Administrator account not configured yet.' });
          return;
        }
        if (
          !constantTimeEquals(normalizedEmail, claimed.email) ||
          !verifyPassword(password, claimed.passwordHash)
        ) {
          res.status(401).json({ error: 'Invalid administrator credentials.' });
          return;
        }
      }

      const token = createSessionToken({
        role: 'admin',
        email: normalizedEmail,
        name: 'Administrator',
      });

      res.json({
        token,
        admin: { email: normalizedEmail },
      });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Admin login failed.',
      });
    }
  });

  // Public Support Chat Endpoints backed by PostgreSQL + WebSocket broadcasts
  app.post('/api/support/threads', async (req, res) => {
    try {
      const { senderName, senderEmail, subject, body, clientMsgId } = req.body ?? {};
      if (typeof body !== 'string' || !body.trim()) {
        res.status(400).json({ error: 'Message text is required.' });
        return;
      }

      const nowLabel = formatClockTime();
      const shortId = crypto.randomUUID().slice(0, 6).toUpperCase();
      const threadId = `chat-${crypto.randomUUID().slice(0, 8)}`;
      const threadToken = crypto.randomBytes(24).toString('hex');
      const cleanName =
        typeof senderName === 'string' && senderName.trim()
          ? senderName.trim().slice(0, 80)
          : `Guest #${shortId.slice(0, 4)}`;
      const cleanEmail =
        typeof senderEmail === 'string' && isValidEmail(senderEmail.trim())
          ? senderEmail.trim().toLowerCase().slice(0, 120)
          : '';
      const cleanSubject =
        typeof subject === 'string' && subject.trim()
          ? subject.trim().slice(0, 120)
          : 'Live Support Chat';
      const cleanBody = body.trim().slice(0, 1000);
      const firstMsgId = `m-${crypto.randomUUID().slice(0, 8)}`;

      const newThread = await createSupportThreadRecord({
        id: threadId,
        senderName: cleanName,
        senderEmail: cleanEmail,
        subject: cleanSubject,
        threadToken,
        nowLabel,
        firstMsgId,
        body: cleanBody,
        clientMsgId: typeof clientMsgId === 'string' ? clientMsgId : undefined,
      });

      await broadcastSupportThreadUpdate(threadId, 'thread:message', newThread.messages[0]);

      res.status(201).json({
        thread: newThread,
        threadToken,
      });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to start support chat.',
      });
    }
  });

  app.get('/api/support/threads/:id', async (req, res) => {
    try {
      const threadId = req.params.id;
      const provided = (req.headers['x-thread-token'] as string | undefined) || '';
      const found = await getSupportThreadWithSecret(threadId);
      if (
        !found ||
        !found.tokenHash ||
        !provided ||
        !constantTimeEquals(hashThreadToken(provided), found.tokenHash)
      ) {
        res.status(403).json({ error: 'Forbidden' });
        return;
      }
      res.json({ thread: found.thread });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to load conversation.',
      });
    }
  });

  app.post('/api/support/threads/:id/messages', async (req, res) => {
    try {
      const threadId = req.params.id;
      const provided = (req.headers['x-thread-token'] as string | undefined) || '';
      const found = await getSupportThreadWithSecret(threadId);
      if (
        !found ||
        !found.tokenHash ||
        !provided ||
        !constantTimeEquals(hashThreadToken(provided), found.tokenHash)
      ) {
        res.status(403).json({ error: 'Forbidden' });
        return;
      }

      const { body, clientMsgId } = req.body ?? {};
      if (typeof body !== 'string' || !body.trim()) {
        res.status(400).json({ error: 'Message text is required.' });
        return;
      }

      const appended = await appendSupportMessageRecord({
        threadId,
        sender: 'customer',
        senderName: found.thread.senderName,
        body: body.trim().slice(0, 1000),
        nowLabel: formatClockTime(),
        clientMsgId: typeof clientMsgId === 'string' ? clientMsgId : undefined,
      });
      if (!appended) {
        res.status(404).json({ error: 'Conversation not found' });
        return;
      }

      await broadcastSupportThreadUpdate(threadId, 'thread:message', appended.message);
      res.status(201).json(appended);
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to send message.',
      });
    }
  });

  // Protected Admin Workspace Endpoints
  app.get('/api/admin/dashboard', requireRole('admin'), async (_req, res) => {
    try {
      const [allProducts, allOrders, threads, settings, customerCount, reviews] = await Promise.all([
        listProducts(),
        listOrders(),
        listSupportThreads(),
        getStoreSettings(),
        countCustomers(),
        listOrderReviews(),
      ]);

      const extraRevenue = allOrders
        .slice(0, Math.max(0, allOrders.length - 3))
        .reduce((s, o) => s + o.totalEgp, 0);

      res.json({
        kpis: {
          totalProducts: 244 + allProducts.length,
          totalOrders: 1244 + allOrders.length,
          totalRevenue: 125680 + extraRevenue,
          activeUsers: 8420 + customerCount,
        },
        monthlySales,
        products: allProducts,
        orders: allOrders,
        supportThreads: threads,
        reviews,
        settings,
      });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to load dashboard.',
      });
    }
  });

  app.post('/api/admin/products', requireRole('admin'), async (req, res) => {
    try {
      const { nameEn, nameAr, category, priceEgp, stock, materialEn } = req.body ?? {};
      if (
        typeof nameEn !== 'string' ||
        !nameEn.trim() ||
        typeof priceEgp !== 'number' ||
        priceEgp <= 0
      ) {
        res.status(400).json({ error: 'Valid product name and positive price required.' });
        return;
      }
      const validCat = ['hoodies', 'tees', 'outerwear', 'pants'].includes(category)
        ? (category as ProductDto['category'])
        : 'hoodies';
      const imageMap: Record<ProductDto['category'], string> = {
        hoodies: './src/assets/images/product_obsidian_hoodie_1796321206646.jpg',
        tees: './src/assets/images/product_sand_tee_1796321206518.jpg',
        outerwear: './src/assets/images/product_utility_jacket_1796321205983.jpg',
        pants: './src/assets/images/product_oatmeal_hoodie_1796321207617.jpg',
      };

      const slugBase = nameEn.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const created = await createProductRecord({
        id: `jrr-${crypto.randomUUID().slice(0, 6)}`,
        slug: `${slugBase}-${crypto.randomUUID().slice(0, 4)}`,
        category: validCat,
        audience: 'unisex',
        name: {
          en: nameEn.trim().slice(0, 80),
          ar: typeof nameAr === 'string' && nameAr.trim() ? nameAr.trim().slice(0, 80) : nameEn.trim(),
        },
        material: {
          en:
            typeof materialEn === 'string' && materialEn.trim()
              ? materialEn.trim()
              : '420 GSM Cotton',
          ar: 'قطن فاخر ٤٢٠ جرام',
        },
        description: {
          en: 'Studio edition essential crafted for balanced drape and everyday durability.',
          ar: 'قطعة استوديو أساسية مصممة للتوازن والمتانة اليومية.',
        },
        fitNote: {
          en: 'Relaxed studio cut. True to size.',
          ar: 'قصة مريحة. مناسب للمقاس المعتاد.',
        },
        priceEgp: Math.round(priceEgp),
        rating: 4.8,
        reviewsCount: 12,
        stock: typeof stock === 'number' && stock >= 0 ? Math.round(stock) : 25,
        isNewArrival: req.body?.isNewArrival !== false,
        isOffer: false,
        image: cleanImage(req.body?.image) ?? imageMap[validCat],
        layout: req.body?.layout === 'suit' ? 'suit' : 'standard',
        outfitRole:
          req.body?.outfitRole === 'top' || req.body?.outfitRole === 'bottom'
            ? req.body.outfitRole
            : null,
        isBestSeller: false,
        sizes: ['S', 'M', 'L', 'XL', 'XXL'],
        colorName: { en: 'Studio Neutral', ar: 'محايد' },
        colors: [
          { name: { en: 'Studio Neutral', ar: 'محايد' }, hex: '#141416' },
          { name: { en: 'Warm Sand', ar: 'رملي' }, hex: '#C8A887' },
        ],
      });

      res.status(201).json({ product: created });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to save product.',
      });
    }
  });

  // Full product details (extra photos, colour photos) for the product page
  app.get('/api/products/:id', async (req, res) => {
    try {
      const product = await getProductRecord(req.params.id);
      if (!product) {
        res.status(404).json({ error: 'Product not found' });
        return;
      }
      res.json({ product });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to load product.',
      });
    }
  });

  app.patch('/api/admin/products/:id', requireRole('admin'), async (req, res) => {
    try {
      const {
        priceEgp,
        discountPercent,
        stock,
        isOffer,
        isNewArrival,
        image,
        isBestSeller,
        layout,
        outfitRole,
        sku,
        tags,
        gallery,
        sizeGuide,
        colors,
      } = req.body ?? {};
      const current = await getProductRecord(req.params.id);
      if (!current) {
        res.status(404).json({ error: 'Product not found' });
        return;
      }

      const updates: ProductUpdates = {};

      // Price + discount are calculated together:
      //   priceEgp        = the normal price before any discount
      //   discountPercent = 0-90, the selling price is calculated from both
      if (typeof priceEgp === 'number' || typeof discountPercent === 'number') {
        const currentBase = current.originalPriceEgp ?? current.priceEgp;
        const base =
          typeof priceEgp === 'number' && Number.isFinite(priceEgp) && priceEgp > 0
            ? Math.round(priceEgp)
            : currentBase;
        const rawDiscount =
          typeof discountPercent === 'number' && Number.isFinite(discountPercent)
            ? discountPercent
            : current.discountPercent ?? 0;
        const discount = Math.min(90, Math.max(0, Math.round(rawDiscount)));
        if (discount > 0) {
          updates.priceEgp = Math.max(1, Math.round((base * (100 - discount)) / 100));
          updates.originalPriceEgp = base;
          updates.discountPercent = discount;
          updates.isOffer = true;
        } else {
          updates.priceEgp = base;
          updates.originalPriceEgp = null;
          updates.discountPercent = null;
          updates.isOffer = false;
        }
      }

      if (typeof stock === 'number' && Number.isFinite(stock) && stock >= 0) {
        updates.stock = Math.round(stock);
      }
      if (typeof isOffer === 'boolean' && updates.isOffer === undefined) updates.isOffer = isOffer;
      if (typeof isNewArrival === 'boolean') updates.isNewArrival = isNewArrival;
      if (typeof isBestSeller === 'boolean') updates.isBestSeller = isBestSeller;
      if (layout === 'suit' || layout === 'standard') updates.layout = layout;
      if (outfitRole === 'top' || outfitRole === 'bottom' || outfitRole === null) {
        updates.outfitRole = outfitRole;
      }
      if (typeof sku === 'string') updates.sku = sku.trim().slice(0, 40) || null;
      if (Array.isArray(tags)) {
        updates.tagsJson = tags
          .filter((x): x is string => typeof x === 'string')
          .map((x) => x.trim().slice(0, 30))
          .filter(Boolean)
          .slice(0, 12);
      }
      if (gallery !== undefined) {
        if (!Array.isArray(gallery) || gallery.length > 8) {
          res.status(400).json({ error: 'A product can have up to 8 extra photos.' });
          return;
        }
        const cleaned = gallery.map((g: unknown) => cleanImage(g));
        if (cleaned.some((g) => !g)) {
          res.status(400).json({ error: 'Each photo must be a PNG, JPG or WebP under about 1.3 MB.' });
          return;
        }
        updates.galleryJson = cleaned as string[];
      }
      if (sizeGuide !== undefined) {
        const guide = cleanSizeGuide(sizeGuide);
        if (!guide) {
          res.status(400).json({ error: 'Size measurements must be numbers between 0 and 300.' });
          return;
        }
        updates.sizeGuideJson = guide;
      }
      if (colors !== undefined) {
        const cleanedColors = cleanColors(colors);
        if (!cleanedColors) {
          res.status(400).json({ error: 'Colours need a name and a hex colour like #1A1A1A.' });
          return;
        }
        updates.colorsJson = cleanedColors;
      }

      if (image !== undefined) {
        const cleaned = cleanImage(image);
        if (!cleaned) {
          res.status(400).json({ error: 'Image must be a PNG, JPG or WebP under about 1.3 MB.' });
          return;
        }
        updates.image = cleaned;
      }

      const updated = await updateProductRecord(req.params.id, updates);
      if (!updated) {
        res.status(404).json({ error: 'Product not found' });
        return;
      }
      res.json({ product: updated });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to update product.',
      });
    }
  });

  app.delete('/api/admin/products/:id', requireRole('admin'), async (req, res) => {
    try {
      const removed = await deleteProductRecord(req.params.id);
      if (!removed) {
        res.status(404).json({ error: 'Product not found' });
        return;
      }
      res.json({ ok: true });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to delete product.',
      });
    }
  });

  app.patch('/api/admin/orders/:id', requireRole('admin'), async (req, res) => {
    try {
      const { statusStep } = req.body ?? {};
      if (typeof statusStep !== 'number' || ![1, 2, 3, 4].includes(statusStep)) {
        res.status(400).json({ error: 'Invalid status step' });
        return;
      }
      const updated = await updateOrderStatusStep(req.params.id, statusStep as 1 | 2 | 3 | 4);
      if (!updated) {
        res.status(404).json({ error: 'Order not found' });
        return;
      }
      res.json({ order: updated });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to update order.',
      });
    }
  });

  app.patch('/api/admin/messages/:id', requireRole('admin'), async (req, res) => {
    try {
      const updated = await markSupportThreadRead(req.params.id, Boolean(req.body?.read ?? true));
      if (!updated) {
        res.status(404).json({ error: 'Message not found' });
        return;
      }
      await broadcastSupportThreadUpdate(updated.id, 'thread:updated');
      res.json({ thread: updated });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to update message.',
      });
    }
  });

  app.post('/api/admin/support/:id/reply', requireRole('admin'), async (req, res) => {
    try {
      const { body, clientMsgId } = req.body ?? {};
      if (typeof body !== 'string' || !body.trim()) {
        res.status(400).json({ error: 'Reply text is required.' });
        return;
      }
      const appended = await appendSupportMessageRecord({
        threadId: req.params.id,
        sender: 'admin',
        senderName: 'jorero Support',
        body: body.trim().slice(0, 1000),
        nowLabel: formatClockTime(),
        clientMsgId: typeof clientMsgId === 'string' ? clientMsgId : undefined,
      });
      if (!appended) {
        res.status(404).json({ error: 'Conversation not found' });
        return;
      }
      await broadcastSupportThreadUpdate(req.params.id, 'thread:message', appended.message);
      res.status(201).json(appended);
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to send reply.',
      });
    }
  });

  app.put('/api/admin/settings', requireRole('admin'), async (req, res) => {
    try {
      const {
        promoEnabled,
        promoCode,
        promoDiscountPercent,
        freeShippingThresholdEgp,
        whatsappNumber,
        outfitBuilderEnabled,
      } = req.body ?? {};
      const updates: Partial<{
        promoEnabled: boolean;
        promoCode: string;
        promoDiscountPercent: number;
        freeShippingThresholdEgp: number;
        whatsappNumber: string;
        outfitBuilderEnabled: boolean;
      }> = {};
      if (typeof promoEnabled === 'boolean') updates.promoEnabled = promoEnabled;
      if (typeof promoCode === 'string' && promoCode.trim()) {
        updates.promoCode = promoCode.trim().toUpperCase().slice(0, 20);
      }
      if (
        typeof promoDiscountPercent === 'number' &&
        promoDiscountPercent >= 1 &&
        promoDiscountPercent <= 70
      ) {
        updates.promoDiscountPercent = Math.round(promoDiscountPercent);
      }
      if (typeof freeShippingThresholdEgp === 'number' && freeShippingThresholdEgp >= 0) {
        updates.freeShippingThresholdEgp = Math.round(freeShippingThresholdEgp);
      }
      if (typeof outfitBuilderEnabled === 'boolean') updates.outfitBuilderEnabled = outfitBuilderEnabled;
      if (typeof whatsappNumber === 'string') {
        const digits = whatsappNumber.replace(/\D/g, '');
        if (digits === '') {
          updates.whatsappNumber = '';
        } else if (digits.length >= 8 && digits.length <= 15) {
          updates.whatsappNumber = digits;
        } else {
          res.status(400).json({ error: 'WhatsApp number must be 8-15 digits with the country code.' });
          return;
        }
      }
      const saved = await updateStoreSettings(updates);
      res.json({ settings: saved });
    } catch (error: unknown) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to update settings.',
      });
    }
  });

  // Protected Admin Export Routes (Download ZIP and Database SQL)
  app.get('/api/admin/export-zip', requireRole('admin'), (_req, res) => {
    const zipPath = path.resolve(__dirname, 'jorero-website.zip');
    if (!fs.existsSync(zipPath)) {
      res.status(404).json({ error: 'Project archive not found' });
      return;
    }
    res.download(zipPath, 'jorero-website.zip');
  });

  app.get('/api/admin/export-sql', requireRole('admin'), (_req, res) => {
    const sqlPath = path.resolve(__dirname, 'database', 'schema.sql');
    if (!fs.existsSync(sqlPath)) {
      res.status(404).json({ error: 'SQL schema file not found' });
      return;
    }
    res.download(sqlPath, 'jorero-database-schema.sql');
  });

  // Health check (open https://YOUR-PROJECT.supabase.co/functions/v1/api/health to test)
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, time: new Date().toISOString() });
  });

  // On Supabase Edge Functions only the API is needed.
  if (options.edge) return app;

  // Vite dev middleware or static dist serving
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const reqUrl = new URL(request.url || '/', 'http://localhost');
    if (reqUrl.pathname === '/ws/support') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });

  wss.on('connection', (ws) => {
    ws.on('message', async (raw) => {
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        return;
      }

      if (data.type === 'auth:admin' && typeof data.token === 'string') {
        const session = sessions.get(data.token);
        if (!session || session.role !== 'admin') {
          sendWsJson(ws, { type: 'auth:error', error: 'Unauthorized' });
          ws.close(4001, 'Unauthorized');
          return;
        }
        wsClients.set(ws, { role: 'admin' });
        try {
          const threads = await listSupportThreads();
          sendWsJson(ws, { type: 'support:init', threads });
        } catch {
          sendWsJson(ws, { type: 'support:init', threads: [] });
        }
        return;
      }

      if (
        data.type === 'auth:customer' &&
        typeof data.threadId === 'string' &&
        typeof data.threadToken === 'string'
      ) {
        try {
          const found = await getSupportThreadWithSecret(data.threadId);
          if (
            !found ||
            !found.tokenHash ||
            !constantTimeEquals(hashThreadToken(data.threadToken), found.tokenHash)
          ) {
            sendWsJson(ws, { type: 'auth:error', error: 'Invalid thread session' });
            ws.close(4003, 'Forbidden');
            return;
          }
          wsClients.set(ws, { role: 'customer', threadId: found.thread.id });
          sendWsJson(ws, { type: 'thread:init', thread: found.thread });
        } catch {
          ws.close(4003, 'Forbidden');
        }
        return;
      }

      const meta = wsClients.get(ws);
      if (!meta) return;

      if (
        meta.role === 'customer' &&
        meta.threadId &&
        data.type === 'customer:message' &&
        typeof data.body === 'string' &&
        data.body.trim()
      ) {
        try {
          const found = await getSupportThreadWithSecret(meta.threadId);
          if (!found) return;
          const appended = await appendSupportMessageRecord({
            threadId: meta.threadId,
            sender: 'customer',
            senderName: found.thread.senderName,
            body: data.body.trim().slice(0, 1000),
            nowLabel: formatClockTime(),
            clientMsgId: typeof data.clientMsgId === 'string' ? data.clientMsgId : undefined,
          });
          if (appended) {
            await broadcastSupportThreadUpdate(meta.threadId, 'thread:message', appended.message);
          }
        } catch (err) {
          console.error('WS customer message failed:', err);
        }
      }

      if (
        meta.role === 'admin' &&
        data.type === 'admin:reply' &&
        typeof data.threadId === 'string' &&
        typeof data.body === 'string' &&
        data.body.trim()
      ) {
        try {
          const appended = await appendSupportMessageRecord({
            threadId: data.threadId,
            sender: 'admin',
            senderName: 'jorero Support',
            body: data.body.trim().slice(0, 1000),
            nowLabel: formatClockTime(),
            clientMsgId: typeof data.clientMsgId === 'string' ? data.clientMsgId : undefined,
          });
          if (appended) {
            await broadcastSupportThreadUpdate(data.threadId, 'thread:message', appended.message);
          }
        } catch (err) {
          console.error('WS admin reply failed:', err);
        }
      }
    });

    ws.on('close', () => {
      wsClients.delete(ws);
    });
  });

  const port = Number(process.env.PORT) || 3000;
  server.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

/** Used by the Supabase Edge Function (supabase/functions/api/index.ts) */
export async function createEdgeApp() {
  return startServer({ edge: true });
}

if (!process.env.JORERO_EDGE) {
  startServer();
}
