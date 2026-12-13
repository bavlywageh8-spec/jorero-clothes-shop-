import { getApiBase } from '../lib/apiConfig.ts';
import { MessageCircle, Send, X } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { isJsonResponse } from '../lib/staticStore';
import { CustomerProfile, Language, SupportChatMessage, SupportThread } from '../types';

interface SupportChatWidgetProps {
  lang: Language;
  customer: CustomerProfile | null;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** International format, digits only (for example 201001234567). Set in Admin > Settings. */
  whatsappNumber?: string;
}

export function SupportChatWidget({
  lang,
  customer,
  open: controlledOpen,
  onOpenChange,
  whatsappNumber,
}: SupportChatWidgetProps) {
  const isRtl = lang === 'ar';
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setOpen = (next: boolean | ((prev: boolean) => boolean)) => {
    const resolved = typeof next === 'function' ? next(open) : next;
    if (controlledOpen === undefined) {
      setInternalOpen(resolved);
    }
    onOpenChange?.(resolved);
  };
  const [thread, setThread] = useState<SupportThread | null>(null);
  const [threadToken, setThreadToken] = useState<string | null>(null);
  const [unreadReplyCount, setUnreadReplyCount] = useState(0);

  const [messageInput, setMessageInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const openRef = useRef(open);
  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    openRef.current = open;
    if (open) {
      setUnreadReplyCount(0);
    }
  }, [open]);

  useEffect(() => {
    if (open) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, thread?.messages.length]);

  useEffect(() => {
    if (!thread?.id || !threadToken) return;

    // With an external API (Supabase) there is no WebSocket, so ask for news every few seconds.
    const apiBase = getApiBase();
    if (apiBase) {
      let stopped = false;
      const poll = async () => {
        try {
          const res = await fetch(`/api/support/threads/${encodeURIComponent(thread.id)}`, {
            headers: { 'x-thread-token': threadToken },
          });
          if (!res.ok || stopped) return;
          const data = (await res.json()) as { thread?: SupportThread };
          const fresh = data.thread;
          if (!fresh) return;
          setThread((prev) => {
            if (!prev) return fresh;
            if (prev.messages.length === fresh.messages.length) return prev;
            const known = new Set(prev.messages.map((m) => m.id));
            const newAdmin = fresh.messages.filter((m) => !known.has(m.id) && m.sender === 'admin');
            if (newAdmin.length > 0 && !openRef.current) {
              setUnreadReplyCount((count) => count + newAdmin.length);
            }
            return fresh;
          });
        } catch {
          // Try again on the next round
        }
      };
      const timer = window.setInterval(poll, 4000);
      return () => {
        stopped = true;
        window.clearInterval(timer);
      };
    }

    let cancelled = false;

    const connect = () => {
      if (cancelled) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws/support`);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: 'auth:customer',
            threadId: thread.id,
            threadToken,
          })
        );
      };

      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data) as {
            type?: string;
            thread?: SupportThread;
            message?: SupportChatMessage;
          };

          if (payload.type === 'thread:init' && payload.thread) {
            setThread(payload.thread);
            return;
          }

          if (payload.type === 'thread:message' && payload.message) {
            const incoming = payload.message;
            setThread((prev) => {
              if (!prev) return payload.thread ?? null;
              if (prev.messages.some((m) => m.id === incoming.id)) {
                return prev;
              }
              return {
                ...prev,
                updatedAt: incoming.createdAt,
                messages: [...prev.messages, incoming],
              };
            });

            if (incoming.sender === 'admin' && !openRef.current) {
              setUnreadReplyCount((prev) => prev + 1);
            }
          }
        } catch {
          // Ignore malformed WS frames
        }
      };

      ws.onclose = (event) => {
        if (!cancelled && event.code !== 4003) {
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
  }, [thread?.id, threadToken]);

  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    const text = messageInput.trim();
    if (!text || sending) return;
    setErrorMsg(null);

    const clientMsgId = `c-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setMessageInput('');

    // First message creates the conversation automatically for any visitor or signed-in customer
    if (!thread || !threadToken) {
      setSending(true);
      try {
        const res = await fetch('/api/support/threads', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            senderName: customer?.name || undefined,
            senderEmail: customer?.email || undefined,
            subject: lang === 'en' ? 'Store Support Chat' : 'محادثة دعم المتجر',
            body: text,
            clientMsgId,
          }),
        });
        if (isJsonResponse(res)) {
          const json = await res.json();
          if (!res.ok) {
            throw new Error(json.error || 'Could not send message');
          }
          setThread(json.thread);
          setThreadToken(json.threadToken);
          return;
        }
      } catch (err) {
        if (err instanceof Error && err.message.includes('Could not send message')) {
          setErrorMsg(err.message);
          setMessageInput(text);
          setSending(false);
          return;
        }
      } finally {
        setSending(false);
      }

      const now = new Date().toISOString();
      const senderLabel = customer?.name || (lang === 'en' ? 'Guest' : 'زائر');
      setThread({
        id: `local-${Date.now()}`,
        senderName: senderLabel,
        senderEmail: customer?.email || 'visitor@jorero.studio',
        subject: lang === 'en' ? 'Store Support Chat' : 'محادثة دعم المتجر',
        createdAt: now,
        updatedAt: now,
        read: false,
        messages: [
          {
            id: clientMsgId,
            sender: 'customer',
            senderName: senderLabel,
            body: text,
            createdAt: now,
          },
          {
            id: `reply-${Date.now()}`,
            sender: 'admin',
            senderName: 'jorero Support',
            body:
              lang === 'en'
                ? 'Thank you for messaging jorero! We have received your inquiry and will be glad to help you right away.'
                : 'شكراً لتواصلك مع جوريرو! تم استلام رسالتك ويسعدنا مساعدتك في أي وقت.',
            createdAt: now,
          },
        ],
      });
      setThreadToken('local-static-thread');
      return;
    }

    if (threadToken === 'local-static-thread') {
      const now = new Date().toISOString();
      const senderLabel = customer?.name || (lang === 'en' ? 'Guest' : 'زائر');
      setThread((prev) =>
        prev
          ? {
              ...prev,
              updatedAt: now,
              messages: [
                ...prev.messages,
                {
                  id: clientMsgId,
                  sender: 'customer',
                  senderName: senderLabel,
                  body: text,
                  createdAt: now,
                },
              ],
            }
          : prev
      );
      return;
    }

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'customer:message',
          body: text,
          clientMsgId,
        })
      );
      return;
    }

    setSending(true);
    try {
      const res = await fetch(`/api/support/threads/${encodeURIComponent(thread.id)}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Thread-Token': threadToken,
        },
        body: JSON.stringify({ body: text, clientMsgId }),
      });
      if (isJsonResponse(res)) {
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || 'Failed to send');
        }
        if (json.thread) setThread(json.thread);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to send');
      setMessageInput(text);
    } finally {
      setSending(false);
    }
  };

  const labels = {
    trigger: lang === 'en' ? 'Support' : 'الدعم',
    title: lang === 'en' ? 'jorero Support' : 'دعم جوريرو',
    subtitle:
      lang === 'en'
        ? 'We are always happy to help you.'
        : 'يسعدنا دائماً مساعدتك في أي وقت.',
    kindGreeting:
      lang === 'en'
        ? "Welcome to jorero! Thank you for reaching out — we're here with care for anything you need, from sizing advice to order updates. Feel free to write to us anytime."
        : 'أهلاً بك في جوريرو! يسعدنا تواصلك معنا — نحن هنا دائماً لمساعدتك بكل ود في اختيار المقاس المناسب أو متابعة طلبك أو أي استفسار لديك.',
    inputPlaceholder: lang === 'en' ? 'Write a message...' : 'اكتب رسالتك هنا...',
    youLabel: lang === 'en' ? 'You' : 'أنت',
    supportLabel: lang === 'en' ? 'jorero Support' : 'فريق جوريرو',
    whatsappText: lang === 'en' ? 'Prefer WhatsApp? Chat with us' : 'تفضّل واتساب؟ تواصل معنا',
    whatsappMessage: lang === 'en' ? 'Hello jorero, I need help with my order.' : 'مرحباً جوريرو، أحتاج مساعدة بخصوص طلبي.',
  };

  return (
    <div
      className={`fixed bottom-[140px] md:bottom-12 ${isRtl ? 'left-5' : 'right-5'} z-40 flex flex-col ${
        isRtl ? 'items-start' : 'items-end'
      } gap-3`}
    >
      {open && (
        <section
          aria-label={labels.title}
          className="w-[calc(100vw-2.5rem)] sm:w-[370px] rounded-2xl bg-white dark:bg-[#111114] border border-stone-200 dark:border-zinc-800 shadow-2xl overflow-hidden flex flex-col max-h-[500px]"
        >
          {/* Chat Header */}
          <div className="px-4 py-3.5 bg-zinc-950 text-zinc-50 border-b border-zinc-800 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-brand text-lg font-semibold leading-none">jorero</span>
                <span className="text-xs font-medium text-[#C8A887]">{labels.trigger}</span>
              </div>
              <p className="text-[11px] text-zinc-400 mt-1 truncate">{labels.subtitle}</p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close support chat"
                className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Direct Chat Messages Stream (No Form Required) */}
          <div className="flex-1 min-h-[260px] max-h-[340px] overflow-y-auto p-4 space-y-3 bg-[#FAFAF8] dark:bg-[#0D0D10]">
            {/* Warm Kind Greeting Bubble */}
            <div className="flex flex-col items-start">
              <span className="text-[10px] text-zinc-400 mb-1 px-1">
                {labels.supportLabel}
              </span>
              <div className="max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed bg-white dark:bg-[#17171B] text-zinc-900 dark:text-zinc-100 border border-stone-200 dark:border-zinc-800">
                {labels.kindGreeting}
              </div>
            </div>

            {thread?.messages.map((msg) => {
              const isCustomer = msg.sender === 'customer';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isCustomer ? 'items-end' : 'items-start'}`}
                >
                  <span className="text-[10px] text-zinc-400 mb-1 px-1">
                    {isCustomer ? labels.youLabel : labels.supportLabel} · {msg.createdAt}
                  </span>
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap break-words ${
                      isCustomer
                        ? 'bg-[#C8A887] text-zinc-950 font-medium'
                        : 'bg-white dark:bg-[#17171B] text-zinc-900 dark:text-zinc-100 border border-stone-200 dark:border-zinc-800'
                    }`}
                  >
                    {msg.body}
                  </div>
                </div>
              );
            })}
            <div ref={listEndRef} />
          </div>

          {errorMsg && (
            <p className="px-4 py-1.5 text-[11px] text-red-500 dark:text-red-400">{errorMsg}</p>
          )}

          {/* WhatsApp lives inside the support chat */}
          {(whatsappNumber || '').replace(/\D/g, '') && (
            <a
              href={`https://wa.me/${(whatsappNumber || '').replace(/\D/g, '')}?text=${encodeURIComponent(
                labels.whatsappMessage
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mx-3 mb-2 h-10 rounded-xl bg-[#25D366] hover:bg-[#1FBE5B] text-zinc-950 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              {labels.whatsappText}
            </a>
          )}

          {/* Direct Message Composer */}
          <form
            onSubmit={handleSendMessage}
            className="p-3 border-t border-stone-200 dark:border-zinc-800 bg-white dark:bg-[#111114] flex items-center gap-2"
          >
            <input
              type="text"
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              placeholder={labels.inputPlaceholder}
              className="flex-1 h-10 px-3 rounded-xl bg-stone-50 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#C8A887]"
            />
            <button
              type="submit"
              disabled={sending || !messageInput.trim()}
              aria-label="Send message"
              className="w-10 h-10 rounded-xl bg-[#C8A887] text-zinc-950 flex items-center justify-center shrink-0 hover:bg-[#D6B99B] transition-colors cursor-pointer disabled:opacity-40"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}

      {/* Floating Support Chat Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={labels.title}
        className="relative h-12 px-4 rounded-full bg-zinc-950 dark:bg-[#C8A887] text-white dark:text-zinc-950 shadow-lg border border-zinc-800 dark:border-[#DFC3A6] inline-flex items-center gap-2 text-xs sm:text-sm font-semibold hover:opacity-95 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A887]"
      >
        <MessageCircle className="w-4 h-4 shrink-0" />
        <span>{labels.trigger}</span>
        {unreadReplyCount > 0 && (
          <span className="w-5 h-5 rounded-full bg-[#98B84A] text-zinc-950 text-[11px] font-bold inline-flex items-center justify-center tabular-nums">
            {unreadReplyCount}
          </span>
        )}
      </button>
    </div>
  );
}
