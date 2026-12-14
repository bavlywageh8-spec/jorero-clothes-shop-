import {
  ArrowRight,
  CircleDollarSign,
  Download,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Moon,
  Package,
  Plus,
  Search,
  Send,
  Settings,
  ShoppingBag,
  Store,
  Sun,
  Tag,
  Trash2,
  Users,
} from 'lucide-react';
import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { formatEgp, normalizeProducts } from '../data/catalog';
import { getApiBase, githubConfigEditLink, isApiOnlyLocal } from '../lib/apiConfig.ts';
import { AdminProductsTable } from './AdminProductsTable';
import {
  AdminMessage,
  Language,
  OrderRecord,
  Product,
  StoreSettings,
  SupportChatMessage,
  SupportThread,
  ThemeMode,
} from '../types';

interface AdminDashboardViewProps {
  lang: Language;
  theme: ThemeMode;
  adminToken: string;
  adminEmail: string;
  onToggleTheme: () => void;
  onToggleLang: () => void;
  onBackToStore: () => void;
  onLogout: () => void;
  onStorefrontUpdated: () => void;
}

type AdminTab = 'dashboard' | 'products' | 'orders' | 'offers' | 'messages' | 'settings';

interface DashboardPayload {
  kpis: {
    totalProducts: number;
    totalOrders: number;
    totalRevenue: number;
    activeUsers: number;
  };
  monthlySales: Array<{ month: string; revenue: number }>;
  products: Product[];
  orders: OrderRecord[];
  messages: AdminMessage[];
  supportThreads: SupportThread[];
  settings: StoreSettings;
}

export function AdminDashboardView({
  lang,
  theme,
  adminToken,
  adminEmail,
  onToggleTheme,
  onToggleLang,
  onBackToStore,
  onLogout,
  onStorefrontUpdated,
}: AdminDashboardViewProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [replyInput, setReplyInput] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const [showAddProduct, setShowAddProduct] = useState(false);
  const [addProductError, setAddProductError] = useState<string | null>(null);
  const [newProdName, setNewProdName] = useState('');
  const [newProdCategory, setNewProdCategory] = useState<'hoodies' | 'tees' | 'outerwear' | 'pants'>('hoodies');
  const [newProdPrice, setNewProdPrice] = useState('1490');
  const [newProdStock, setNewProdStock] = useState('40');
  const [newProdMaterial, setNewProdMaterial] = useState('420 GSM Organic Cotton');

  const [promoCodeInput, setPromoCodeInput] = useState('MOOD15');
  const [promoDiscountInput, setPromoDiscountInput] = useState('15');
  const [promoEnabledInput, setPromoEnabledInput] = useState(true);
  const [shippingThresholdInput, setShippingThresholdInput] = useState('1000');
  const [whatsappInput, setWhatsappInput] = useState('');
  const [outfitEnabledInput, setOutfitEnabledInput] = useState(true);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/dashboard', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401 || res.status === 403) {
        onLogout();
        return;
      }
      const json: DashboardPayload = await res.json();
      setData({ ...json, products: normalizeProducts(json.products ?? []) });
      setSelectedThreadId((prev) => prev || json.supportThreads?.[0]?.id || null);
      setPromoCodeInput(json.settings.promoCode);
      setPromoDiscountInput(String(json.settings.promoDiscountPercent));
      setPromoEnabledInput(json.settings.promoEnabled);
      setShippingThresholdInput(String(json.settings.freeShippingThresholdEgp));
      setWhatsappInput(json.settings.whatsappNumber ?? '');
      setOutfitEnabledInput(json.settings.outfitBuilderEnabled !== false);
    } finally {
      setLoading(false);
    }
  }, [adminToken, onLogout]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // With an external API (Supabase) there is no WebSocket: refresh the messages every few seconds.
  useEffect(() => {
    const apiBase = getApiBase();
    if (!apiBase || !adminToken || activeTab !== 'messages') return;
    let stopped = false;
    const poll = async () => {
      try {
        const res = await fetch('/api/admin/dashboard', {
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        if (!res.ok || stopped) return;
        const json: DashboardPayload = await res.json();
        setData((prev) =>
          prev ? { ...prev, supportThreads: json.supportThreads, messages: json.messages ?? prev.messages } : prev
        );
      } catch {
        // Try again on the next round
      }
    };
    const timer = window.setInterval(poll, 6000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [adminToken, activeTab]);

  // Real-time WebSocket link for Admin Messages (only when the server is on the same address)
  useEffect(() => {
    if (!adminToken) return;
    if (getApiBase()) return;
    let cancelled = false;

    const connect = () => {
      if (cancelled) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws/support`);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(JSON.stringify({ type: 'auth:admin', token: adminToken }));
      };

      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data) as {
            type?: string;
            threads?: SupportThread[];
            thread?: SupportThread;
            threadId?: string;
            message?: SupportChatMessage;
          };

          if (payload.type === 'support:init' && Array.isArray(payload.threads)) {
            setData((prev) => (prev ? { ...prev, supportThreads: payload.threads! } : prev));
            return;
          }

          if (
            (payload.type === 'thread:message' || payload.type === 'thread:updated') &&
            payload.thread
          ) {
            const incomingThread = payload.thread;
            setData((prev) => {
              if (!prev) return prev;
              const existingIdx = prev.supportThreads.findIndex((t) => t.id === incomingThread.id);
              const nextThreads = [...prev.supportThreads];
              if (existingIdx === -1) {
                nextThreads.unshift(incomingThread);
              } else {
                const existing = nextThreads[existingIdx];
                // Merge idempotently
                const mergedMessages = [...existing.messages];
                for (const m of incomingThread.messages) {
                  if (!mergedMessages.some((em) => em.id === m.id)) {
                    mergedMessages.push(m);
                  }
                }
                const updatedThread = {
                  ...incomingThread,
                  messages: mergedMessages,
                };
                if (payload.type === 'thread:message') {
                  nextThreads.splice(existingIdx, 1);
                  nextThreads.unshift(updatedThread);
                } else {
                  nextThreads[existingIdx] = updatedThread;
                }
              }
              return { ...prev, supportThreads: nextThreads };
            });
            setSelectedThreadId((prev) => prev || incomingThread.id);
          }
        } catch {
          // Ignore malformed WS payloads
        }
      };

      ws.onclose = (event) => {
        if (!cancelled && event.code !== 4001) {
          reconnectTimerRef.current = window.setTimeout(connect, 2500);
        }
      };
    };

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [adminToken]);

  useEffect(() => {
    if (activeTab === 'messages') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeTab, selectedThreadId, data?.supportThreads]);

  const handleAddProduct = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/products', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        nameEn: newProdName,
        category: newProdCategory,
        priceEgp: Number(newProdPrice),
        stock: Number(newProdStock),
        materialEn: newProdMaterial,
        isNewArrival: true,
      }),
    });
    if (res.ok) {
      setNewProdName('');
      setAddProductError(null);
      setShowAddProduct(false);
      await loadDashboard();
      onStorefrontUpdated();
    } else {
      let message = 'Could not save this piece. Please try again.';
      try {
        const body = await res.json();
        if (body?.error) message = body.error;
      } catch {
        // keep default message
      }
      setAddProductError(message);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    const res = await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      await loadDashboard();
      onStorefrontUpdated();
    }
  };

  const handleToggleProductOffer = async (product: Product) => {
    const res = await fetch(`/api/admin/products/${encodeURIComponent(product.id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ isOffer: !product.isOffer }),
    });
    if (res.ok) {
      await loadDashboard();
      onStorefrontUpdated();
    }
  };

  const handleOrderStepChange = async (orderId: string, statusStep: number) => {
    const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ statusStep }),
    });
    if (res.ok) {
      await loadDashboard();
    }
  };

  const handleToggleThreadRead = async (thread: SupportThread, forcedRead?: boolean) => {
    const targetRead = forcedRead ?? !thread.read;
    const res = await fetch(`/api/admin/messages/${encodeURIComponent(thread.id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ read: targetRead }),
    });
    if (res.ok) {
      setData((prev) =>
        prev
          ? {
              ...prev,
              supportThreads: prev.supportThreads.map((t) =>
                t.id === thread.id ? { ...t, read: targetRead } : t
              ),
            }
          : prev
      );
    }
  };

  const handleSendAdminReply = async (e: FormEvent, threadId: string) => {
    e.preventDefault();
    const text = replyInput.trim();
    if (!text) return;
    const clientMsgId = `a-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setReplyInput('');

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'admin:reply',
          threadId,
          body: text,
          clientMsgId,
        })
      );
      return;
    }

    setSendingReply(true);
    try {
      const res = await fetch(`/api/admin/support/${encodeURIComponent(threadId)}/reply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ body: text, clientMsgId }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.thread) {
          setData((prev) =>
            prev
              ? {
                  ...prev,
                  supportThreads: prev.supportThreads.map((t) =>
                    t.id === json.thread.id ? json.thread : t
                  ),
                }
              : prev
          );
        }
      }
    } finally {
      setSendingReply(false);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSettingsSavedMsg(null);
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        promoEnabled: promoEnabledInput,
        promoCode: promoCodeInput,
        promoDiscountPercent: Number(promoDiscountInput),
        freeShippingThresholdEgp: Number(shippingThresholdInput),
        whatsappNumber: whatsappInput,
        outfitBuilderEnabled: outfitEnabledInput,
      }),
    });
    if (res.ok) {
      await loadDashboard();
      onStorefrontUpdated();
      setSettingsSavedMsg('Settings saved and synced to storefront.');
    } else {
      let message = 'Could not save settings.';
      try {
        const body = await res.json();
        if (body?.error) message = body.error;
      } catch {
        // keep default message
      }
      setSettingsSavedMsg(message);
    }
  };

  const handleDownloadFile = async (endpoint: string, filename: string) => {
    const res = await fetch(endpoint, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const unreadMessagesCount = data?.supportThreads?.filter((m) => !m.read).length ?? 0;

  const sidebarItems: Array<{
    id: AdminTab;
    label: string;
    icon: typeof LayoutDashboard;
    count?: number;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'orders', label: 'Orders', icon: ShoppingBag, count: data?.orders.length },
    { id: 'offers', label: 'Offers', icon: Tag },
    { id: 'messages', label: 'Messages', icon: MessageSquare, count: unreadMessagesCount },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const tabTitles: Record<AdminTab, string> = {
    dashboard: 'Dashboard',
    products: 'Products',
    orders: 'Orders',
    offers: 'Offers',
    messages: 'Messages',
    settings: 'Settings',
  };

  const chartSeries = data?.monthlySales || [];
  const maxRevenue = Math.max(...chartSeries.map((d) => d.revenue), 140000);
  const svgW = 540;
  const svgH = 210;
  const padL = 42;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const points = chartSeries.map((pt, idx) => {
    const x = padL + (chartSeries.length > 1 ? (idx / (chartSeries.length - 1)) * plotW : 0);
    const y = padT + plotH - (pt.revenue / maxRevenue) * plotH;
    return { ...pt, x, y };
  });

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPath =
    points.length > 0
      ? `M ${points[0].x},${padT + plotH} ` +
        points.map((p) => `L ${p.x},${p.y}`).join(' ') +
        ` L ${points[points.length - 1].x},${padT + plotH} Z`
      : '';

  const stepLabels = ['Order Placed', 'Processing', 'Shipped', 'Delivered'];

  return (
    <div
      dir="ltr"
      className="min-h-screen flex bg-[#FAFAF8] text-zinc-900 dark:bg-[#09090B] dark:text-zinc-100 transition-colors duration-200"
    >
      {/* Left Sidebar permanently docked on left matching Image 10 */}
      <aside className="w-56 shrink-0 hidden sm:flex flex-col justify-between bg-white dark:bg-[#0B0B0D] border-r border-stone-200 dark:border-zinc-800/80 p-5">
        <div>
          <div className="px-2 pb-6">
            <span className="font-brand text-[26px] font-semibold leading-none text-zinc-900 dark:text-zinc-50 block">
              jorero
            </span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 block">
              Admin Panel
            </span>
          </div>

          <nav aria-label="Admin navigation" className="space-y-1">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#C8A887]/18 text-[#8D643C] dark:text-[#DFC3A6]'
                      : 'text-zinc-600 dark:text-zinc-400 hover:bg-stone-100 dark:hover:bg-zinc-900 hover:text-zinc-900 dark:hover:text-zinc-100'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                    <span>{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && item.count > 0 && (
                    <span className="text-[11px] tabular-nums opacity-75">{item.count}</span>
                  )}
                </button>
              );
            })}

            <button
              type="button"
              onClick={onLogout}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-stone-100 dark:hover:bg-zinc-900 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer mt-2"
            >
              <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span>Logout</span>
            </button>
          </nav>
        </div>

        <div className="pt-4 border-t border-stone-200 dark:border-zinc-800/80 px-2 space-y-2">
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">{adminEmail}</p>
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-2 text-xs font-medium text-[#9A7148] dark:text-[#C8A887] hover:underline cursor-pointer"
          >
            <Store className="w-3.5 h-3.5" />
            <span>Back to Store</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace matching Image 10 */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Minimal Top Header matching Image 10 */}
        <header className="h-16 px-5 sm:px-8 border-b border-stone-200 dark:border-zinc-800/80 bg-white/70 dark:bg-[#09090B]/90 backdrop-blur-md flex items-center justify-between gap-4">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            {tabTitles[activeTab]}
          </h1>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {searchOpen && (
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter orders or items..."
                className="h-9 px-3 rounded-lg bg-stone-100 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none w-40 sm:w-52"
              />
            )}

            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Search admin"
              className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('messages')}
              aria-label="Admin messages"
              className="relative w-9 h-9 rounded-full flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
              {unreadMessagesCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#98B84A]" />
              )}
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle theme"
              className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onToggleLang}
              className="h-9 px-2.5 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800 whitespace-nowrap cursor-pointer"
            >
              {lang === 'en' ? 'A / EN' : 'EN / A'}
            </button>
          </div>
        </header>

        {/* Compact mobile tab strip */}
        <div className="sm:hidden flex items-center gap-1.5 px-4 py-2.5 border-b border-stone-200 dark:border-zinc-800 overflow-x-auto bg-white dark:bg-[#0B0B0D]">
          {sidebarItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === item.id
                  ? 'bg-[#C8A887]/20 text-[#9A7148] dark:text-[#DFC3A6]'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Main Content */}
        <main className="flex-1 p-5 sm:p-8 max-w-[1180px] w-full">
          {isApiOnlyLocal() && (
            <div className="mb-6 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-900 dark:text-amber-200 space-y-2">
              <p className="font-semibold">One more step so your customers see these products</p>
              <p>
                Your admin works because the address is saved in this browser only. Put the same address in the
                file <span className="font-mono">public/config.js</span> in your GitHub repo:
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <code className="rounded-lg bg-black/10 dark:bg-black/30 px-3 py-2 text-xs break-all">
                  {`window.JORERO_CONFIG = { apiUrl: "${getApiBase()}" };`}
                </code>
                <button
                  type="button"
                  onClick={() =>
                    navigator.clipboard
                      ?.writeText(`window.JORERO_CONFIG = { apiUrl: "${getApiBase()}" };`)
                      .catch(() => undefined)
                  }
                  className="h-9 px-4 rounded-full bg-amber-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Copy
                </button>
                {githubConfigEditLink() && (
                  <a
                    href={githubConfigEditLink() as string}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-9 px-4 rounded-full border border-amber-600 text-xs font-semibold inline-flex items-center"
                  >
                    Open the file on GitHub
                  </a>
                )}
              </div>
            </div>
          )}
          {loading || !data ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-28 rounded-2xl bg-stone-200/60 dark:bg-zinc-900 animate-pulse"
                />
              ))}
            </div>
          ) : activeTab === 'dashboard' ? (
            <div className="space-y-6">
              {/* 4 KPI Cards in single row matching Image 10 */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-2xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800/80 p-5">
                  <div className="flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    <Package className="w-4 h-4 text-[#89A842]" />
                    <span>Total Products</span>
                  </div>
                  <p className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-zinc-900 dark:text-zinc-50">
                    {data.kpis.totalProducts.toLocaleString('en-US')}
                  </p>
                </div>

                <div className="rounded-2xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800/80 p-5">
                  <div className="flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    <ShoppingBag className="w-4 h-4 text-[#89A842]" />
                    <span>Total Orders</span>
                  </div>
                  <p className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-zinc-900 dark:text-zinc-50">
                    {data.kpis.totalOrders.toLocaleString('en-US')}
                  </p>
                </div>

                <div className="rounded-2xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800/80 p-5">
                  <div className="flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    <CircleDollarSign className="w-4 h-4 text-[#89A842]" />
                    <span>Total Revenue</span>
                  </div>
                  <p className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-zinc-900 dark:text-zinc-50">
                    {data.kpis.totalRevenue.toLocaleString('en-US')}{' '}
                    <span className="text-xs sm:text-sm font-medium text-zinc-500 dark:text-zinc-400">
                      EGP
                    </span>
                  </p>
                </div>

                <div className="rounded-2xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800/80 p-5">
                  <div className="flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    <Users className="w-4 h-4 text-[#89A842]" />
                    <span>Active Users</span>
                  </div>
                  <p className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-zinc-900 dark:text-zinc-50">
                    {data.kpis.activeUsers.toLocaleString('en-US')}
                  </p>
                </div>
              </div>

              {/* Sales Overview & Recent Orders matching Image 10 */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800/80 p-6 flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                      Sales Overview
                    </h2>
                    {hoveredMonthIdx !== null && points[hoveredMonthIdx] && (
                      <span className="text-xs font-semibold tabular-nums text-[#89A842]">
                        {points[hoveredMonthIdx].month}:{' '}
                        {points[hoveredMonthIdx].revenue.toLocaleString('en-US')} EGP
                      </span>
                    )}
                  </div>

                  <div className="w-full overflow-x-auto">
                    <svg
                      viewBox={`0 0 ${svgW} ${svgH}`}
                      className="w-full h-52 overflow-visible"
                      role="img"
                      aria-label="Monthly sales chart from January to June"
                    >
                      <defs>
                        <linearGradient id="salesAreaGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#98B84A" stopOpacity="0.24" />
                          <stop offset="100%" stopColor="#98B84A" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>

                      {[0, 0.33, 0.66, 1].map((ratio, idx) => {
                        const y = padT + plotH - ratio * plotH;
                        const labelVal = Math.round((ratio * maxRevenue) / 1000);
                        return (
                          <g key={idx}>
                            <line
                              x1={padL}
                              y1={y}
                              x2={svgW - padR}
                              y2={y}
                              stroke="currentColor"
                              className="text-stone-200 dark:text-zinc-800"
                              strokeWidth="1"
                            />
                            <text
                              x={padL - 8}
                              y={y + 4}
                              textAnchor="end"
                              className="fill-zinc-400 dark:fill-zinc-500 text-[10px] tabular-nums"
                            >
                              {labelVal}k
                            </text>
                          </g>
                        );
                      })}

                      {areaPath && <path d={areaPath} fill="url(#salesAreaGrad)" />}

                      {polylinePoints && (
                        <polyline
                          fill="none"
                          stroke="#98B84A"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={polylinePoints}
                        />
                      )}

                      {points.map((pt, idx) => (
                        <g
                          key={pt.month}
                          onMouseEnter={() => setHoveredMonthIdx(idx)}
                          onMouseLeave={() => setHoveredMonthIdx(null)}
                          className="cursor-pointer"
                        >
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={hoveredMonthIdx === idx ? 5.5 : 4}
                            fill="#98B84A"
                            stroke="#09090B"
                            strokeWidth="1.5"
                          />
                          <text
                            x={pt.x}
                            y={svgH - 6}
                            textAnchor="middle"
                            className="fill-zinc-500 dark:fill-zinc-400 text-[11px]"
                          >
                            {pt.month}
                          </text>
                        </g>
                      ))}
                    </svg>
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800/80 p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                        Recent Orders
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('orders')}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#9A7148] dark:text-[#C8A887] hover:underline cursor-pointer"
                      >
                        <span>View All</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="divide-y divide-stone-200 dark:divide-zinc-800/80">
                      {data.orders
                        .filter((o) =>
                          searchQuery
                            ? o.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
                              o.customerName.toLowerCase().includes(searchQuery.toLowerCase())
                            : true
                        )
                        .slice(0, 4)
                        .map((order) => (
                          <div
                            key={order.id}
                            className="py-3.5 flex items-center justify-between gap-3"
                          >
                            <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                              {order.id}
                            </span>
                            <span className="text-sm font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                              {formatEgp(order.totalEgp, 'en')}
                            </span>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : activeTab === 'products' ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  Manage studio garments synced live with the storefront.
                </p>
                <button
                  type="button"
                  onClick={() => setShowAddProduct((prev) => !prev)}
                  className="inline-flex items-center gap-2 px-4 h-10 rounded-xl bg-[#C8A887] text-zinc-950 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Product</span>
                </button>
              </div>

              {showAddProduct && (
                <form
                  onSubmit={handleAddProduct}
                  className="rounded-2xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800 p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
                >
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium mb-1 text-zinc-600 dark:text-zinc-400">
                      Product Name
                    </label>
                    <input
                      type="text"
                      required
                      value={newProdName}
                      onChange={(e) => setNewProdName(e.target.value)}
                      placeholder="Charcoal Studio Crewneck"
                      className="w-full h-10 px-3 rounded-lg bg-stone-50 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1 text-zinc-600 dark:text-zinc-400">
                      Category
                    </label>
                    <select
                      value={newProdCategory}
                      onChange={(e) =>
                        setNewProdCategory(e.target.value as 'hoodies' | 'tees' | 'outerwear' | 'pants')
                      }
                      className="w-full h-10 px-3 rounded-lg bg-stone-50 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 text-sm"
                    >
                      <option value="hoodies">Hoodies</option>
                      <option value="tees">Tees</option>
                      <option value="outerwear">Outerwear</option>
                      <option value="pants">Pants</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1 text-zinc-600 dark:text-zinc-400">
                      Price (EGP)
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={newProdPrice}
                      onChange={(e) => setNewProdPrice(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg bg-stone-50 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 text-sm tabular-nums"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-10 px-4 rounded-lg bg-zinc-900 dark:bg-[#C8A887] text-white dark:text-zinc-950 text-xs font-semibold cursor-pointer"
                  >
                    Save Piece
                  </button>
                  {addProductError && (
                    <p className="sm:col-span-5 text-xs font-medium text-red-600 dark:text-red-400">
                      {addProductError}
                    </p>
                  )}
                </form>
              )}

              <AdminProductsTable
                products={data.products}
                adminToken={adminToken}
                searchQuery={searchQuery}
                onSaved={async () => {
                  await loadDashboard();
                  onStorefrontUpdated();
                }}
                onDelete={handleDeleteProduct}
              />
            </div>
          ) : activeTab === 'orders' ? (
            <div className="rounded-2xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-stone-200 dark:border-zinc-800 text-xs text-zinc-500 dark:text-zinc-400">
                  <tr>
                    <th className="py-3.5 px-5 font-medium">Order ID</th>
                    <th className="py-3.5 px-4 font-medium">Customer</th>
                    <th className="py-3.5 px-4 font-medium">Date</th>
                    <th className="py-3.5 px-4 font-medium">Status</th>
                    <th className="py-3.5 px-5 font-medium text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 dark:divide-zinc-800/80">
                  {data.orders
                    .filter((o) =>
                      searchQuery
                        ? o.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          o.customerName.toLowerCase().includes(searchQuery.toLowerCase())
                        : true
                    )
                    .map((order) => (
                      <tr key={order.id} className="hover:bg-stone-50 dark:hover:bg-zinc-900/40">
                        <td className="py-3.5 px-5 font-semibold tabular-nums">{order.id}</td>
                        <td className="py-3.5 px-4">{order.customerName}</td>
                        <td className="py-3.5 px-4 text-zinc-500 dark:text-zinc-400 tabular-nums">
                          {order.createdAt}
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            aria-label={`Status for ${order.id}`}
                            value={order.statusStep}
                            onChange={(e) =>
                              handleOrderStepChange(order.id, Number(e.target.value))
                            }
                            className="h-8 px-2.5 rounded-lg bg-stone-100 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 text-xs font-medium cursor-pointer"
                          >
                            {stepLabels.map((label, idx) => (
                              <option key={label} value={idx + 1}>
                                {label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3.5 px-5 text-right tabular-nums font-semibold">
                          {formatEgp(order.totalEgp, 'en')}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          ) : activeTab === 'offers' ? (
            <div className="space-y-4">
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Select which pieces appear under the storefront Offers section.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {data.products.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-2xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800 p-4 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={p.image}
                        alt={p.name.en}
                        referrerPolicy="no-referrer"
                        className="w-12 h-14 rounded-lg object-cover bg-[#1C1C20]"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{p.name.en}</p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                          {formatEgp(p.priceEgp, 'en')}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleProductOffer(p)}
                      className={`px-3.5 h-9 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                        p.isOffer
                          ? 'bg-[#C8A887] text-zinc-950'
                          : 'bg-stone-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300'
                      }`}
                    >
                      {p.isOffer ? 'Featured Offer' : 'Standard'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : activeTab === 'messages' ? (
            (() => {
              const threads = (data.supportThreads || []).filter((t) =>
                searchQuery
                  ? t.senderName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    t.senderEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    t.subject.toLowerCase().includes(searchQuery.toLowerCase())
                  : true
              );
              const activeThread =
                threads.find((t) => t.id === selectedThreadId) || threads[0] || null;

              return (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                  {/* Left Thread List */}
                  <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800 overflow-hidden flex flex-col max-h-[600px]">
                    <div className="px-5 py-3.5 border-b border-stone-200 dark:border-zinc-800 flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                        Customer Chats &amp; Inquiries
                      </span>
                      <span className="text-xs font-medium tabular-nums text-zinc-500 dark:text-zinc-400">
                        {threads.length}
                      </span>
                    </div>

                    <div className="divide-y divide-stone-200 dark:divide-zinc-800/80 overflow-y-auto flex-1">
                      {threads.length === 0 ? (
                        <p className="p-6 text-sm text-zinc-500 dark:text-zinc-400">
                          No customer messages yet.
                        </p>
                      ) : (
                        threads.map((thread) => {
                          const isSelected = activeThread?.id === thread.id;
                          const lastMsg = thread.messages[thread.messages.length - 1];
                          return (
                            <button
                              key={thread.id}
                              type="button"
                              onClick={() => {
                                setSelectedThreadId(thread.id);
                                if (!thread.read) {
                                  handleToggleThreadRead(thread, true);
                                }
                              }}
                              className={`w-full text-left p-4 transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-[#C8A887]/12 dark:bg-[#C8A887]/10'
                                  : 'hover:bg-stone-50 dark:hover:bg-zinc-900/50'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  {!thread.read && (
                                    <span className="w-2 h-2 rounded-full bg-[#98B84A] shrink-0" />
                                  )}
                                  <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                                    {thread.senderName}
                                  </span>
                                </div>
                                <span className="text-[11px] text-zinc-400 shrink-0">
                                  {thread.updatedAt}
                                </span>
                              </div>
                              <p className="mt-1 text-xs font-medium text-zinc-700 dark:text-zinc-300 truncate">
                                {thread.subject}
                              </p>
                              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 line-clamp-1">
                                {lastMsg ? `${lastMsg.sender === 'admin' ? 'You: ' : ''}${lastMsg.body}` : ''}
                              </p>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Right Active Conversation & Live Reply */}
                  <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800 flex flex-col h-[600px] overflow-hidden">
                    {activeThread ? (
                      <>
                        <div className="px-5 py-4 border-b border-stone-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                              <span className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
                                {activeThread.senderName}
                              </span>
                              {activeThread.senderEmail && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="truncate">{activeThread.senderEmail}</span>
                                </>
                              )}
                            </div>
                            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
                              {activeThread.subject}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleThreadRead(activeThread)}
                            className={`px-3 h-8 rounded-lg text-xs font-semibold shrink-0 cursor-pointer ${
                              activeThread.read
                                ? 'bg-stone-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300'
                                : 'bg-[#C8A887] text-zinc-950'
                            }`}
                          >
                            {activeThread.read ? 'Read' : 'Mark Read'}
                          </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-[#FAFAF8] dark:bg-[#0D0D10]">
                          {activeThread.messages.map((msg) => {
                            const isAdmin = msg.sender === 'admin';
                            return (
                              <div
                                key={msg.id}
                                className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}
                              >
                                <span className="text-[11px] text-zinc-400 mb-1 px-1">
                                  {isAdmin ? 'jorero Support' : msg.senderName} · {msg.createdAt}
                                </span>
                                <div
                                  className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                                    isAdmin
                                      ? 'bg-[#C8A887] text-zinc-950 font-medium'
                                      : 'bg-white dark:bg-[#17171B] text-zinc-900 dark:text-zinc-100 border border-stone-200 dark:border-zinc-800'
                                  }`}
                                >
                                  {msg.body}
                                </div>
                              </div>
                            );
                          })}
                          <div ref={chatEndRef} />
                        </div>

                        <form
                          onSubmit={(e) => handleSendAdminReply(e, activeThread.id)}
                          className="p-4 border-t border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#121215] flex items-center gap-2.5"
                        >
                          <input
                            type="text"
                            value={replyInput}
                            onChange={(e) => setReplyInput(e.target.value)}
                            placeholder={`Reply to ${activeThread.senderName}...`}
                            className="flex-1 h-10 px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#C8A887]"
                          />
                          <button
                            type="submit"
                            disabled={sendingReply || !replyInput.trim()}
                            className="h-10 px-4 rounded-xl bg-[#C8A887] hover:bg-[#D6B99B] text-zinc-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Send</span>
                          </button>
                        </form>
                      </>
                    ) : (
                      <div className="flex-1 flex items-center justify-center p-8 text-sm text-zinc-500 dark:text-zinc-400">
                        Select a conversation to view and reply.
                      </div>
                    )}
                  </div>
                </div>
              );
            })()
          ) : (
            <form
              onSubmit={handleSaveSettings}
              className="max-w-lg rounded-2xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800 p-6 space-y-5"
            >
              <div>
                <label className="block text-xs font-medium mb-1.5 text-zinc-700 dark:text-zinc-300">
                  Seasonal Promo Code
                </label>
                <input
                  type="text"
                  value={promoCodeInput}
                  onChange={(e) => setPromoCodeInput(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5 text-zinc-700 dark:text-zinc-300">
                  Promo Discount (%)
                </label>
                <input
                  type="number"
                  min={1}
                  max={70}
                  value={promoDiscountInput}
                  onChange={(e) => setPromoDiscountInput(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5 text-zinc-700 dark:text-zinc-300">
                  Free Shipping Threshold (EGP)
                </label>
                <input
                  type="number"
                  min={0}
                  value={shippingThresholdInput}
                  onChange={(e) => setShippingThresholdInput(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5 text-zinc-700 dark:text-zinc-300">
                  WhatsApp number (shown inside the support chat)
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  value={whatsappInput}
                  onChange={(e) => setWhatsappInput(e.target.value)}
                  placeholder="201001234567"
                  className="w-full h-10 px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 text-sm tabular-nums"
                />
                <p className="mt-1.5 text-[11px] text-zinc-500">
                  Country code first, digits only (Egypt: 20, then the number without the first 0). Leave empty to hide the WhatsApp button.
                </p>
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={outfitEnabledInput}
                  onChange={(e) => setOutfitEnabledInput(e.target.checked)}
                  className="accent-[#C8A887]"
                />
                <span>Show the &ldquo;Build your fit&rdquo; section on the home page</span>
              </label>

              <label className="inline-flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={promoEnabledInput}
                  onChange={(e) => setPromoEnabledInput(e.target.checked)}
                  className="accent-[#C8A887]"
                />
                <span>Enable seasonal promo code on storefront</span>
              </label>

              {settingsSavedMsg && (
                <p className="text-xs font-medium text-[#9A7148] dark:text-[#C8A887]">
                  {settingsSavedMsg}
                </p>
              )}

              <button
                type="submit"
                className="px-6 h-11 rounded-xl bg-[#C8A887] hover:bg-[#D6B99B] text-zinc-950 text-sm font-semibold cursor-pointer"
              >
                Save Store Settings
              </button>

              <div className="pt-5 border-t border-stone-200 dark:border-zinc-800 space-y-3">
                <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Website Archive &amp; SQL Schema
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => handleDownloadFile('/api/admin/export-zip', 'jorero-website.zip')}
                    className="inline-flex items-center gap-2 px-4 h-10 rounded-xl bg-zinc-900 dark:bg-zinc-800 text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Website ZIP</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleDownloadFile('/api/admin/export-sql', 'jorero-database-schema.sql')
                    }
                    className="inline-flex items-center gap-2 px-4 h-10 rounded-xl border border-stone-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs font-semibold hover:bg-stone-100 dark:hover:bg-zinc-800/70 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Database SQL</span>
                  </button>
                </div>
              </div>
            </form>
          )}
        </main>
      </div>
    </div>
  );
}
