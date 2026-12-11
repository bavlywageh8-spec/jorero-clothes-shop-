import { ArrowUpRight, Check, Lock, Tag, X } from 'lucide-react';
import { FormEvent, ReactNode, useState } from 'react';
import { formatEgp } from '../data/catalog';
import { CartItem, CustomerProfile, Language, OrderRecord, Product } from '../types';

/**
 * ONLINE PAYMENTS SWITCH
 * ----------------------
 * Keep this `false` until a real payment gateway (Paymob, Fawry, Kashier, Stripe...)
 * is connected. While it is false, Credit card and Apple Pay are shown but locked, no card
 * details are collected, and customers are asked to use Cash on Delivery.
 */
const ONLINE_PAYMENTS_ENABLED = false;

type PayOption = 'card' | 'applepay' | 'cod';

const fieldClass =
  'w-full h-12 rounded-xl bg-stone-50 dark:bg-[#0D0D10] border border-stone-300 dark:border-zinc-800 px-4 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-[#C8A887] focus:border-[#C8A887] disabled:opacity-60 disabled:cursor-not-allowed';

function deliveryRange(lang: Language): string {
  const fmt = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const from = new Date();
  from.setDate(from.getDate() + 3);
  const to = new Date();
  to.setDate(to.getDate() + 5);
  return `${fmt.format(from)} – ${fmt.format(to)}`;
}

interface FieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
  disabled?: boolean;
  autoComplete?: string;
  inputMode?: 'text' | 'numeric' | 'tel' | 'email';
  trailing?: ReactNode;
}

/** Label above the field, like the Shipping Information design. */
function Field({
  id,
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  required = false,
  disabled = false,
  autoComplete,
  inputMode,
  trailing,
}: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-2">
        {label}
        {required && <span className="text-[#C8A887]"> *</span>}
      </label>
      <div className="relative">
        <input
          id={id}
          type={type}
          value={value}
          required={required}
          disabled={disabled}
          placeholder={placeholder}
          autoComplete={autoComplete}
          inputMode={inputMode}
          onChange={(e) => onChange(e.target.value)}
          className={`${fieldClass} ${trailing ? 'pe-11' : ''}`}
        />
        {trailing && (
          <span className="pointer-events-none absolute end-4 top-1/2 -translate-y-1/2 text-zinc-400">
            {trailing}
          </span>
        )}
      </div>
    </div>
  );
}

function CheckRow({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <label className="flex items-center gap-3 text-sm text-zinc-700 dark:text-zinc-300 cursor-pointer">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 rounded accent-[#C8A887] cursor-pointer"
      />
      <span>{label}</span>
    </label>
  );
}

function MastercardBadge() {
  return (
    <span className="inline-flex items-center justify-center h-7 w-11 rounded-md bg-zinc-900 border border-zinc-700">
      <span className="w-3.5 h-3.5 rounded-full bg-[#EB001B]" />
      <span className="-ms-1.5 w-3.5 h-3.5 rounded-full bg-[#F79E1B] opacity-90" />
    </span>
  );
}

function VisaBadge() {
  return (
    <span className="inline-flex items-center justify-center h-7 w-11 rounded-md bg-[#1A1F71] text-white text-[11px] font-extrabold italic tracking-tight">
      VISA
    </span>
  );
}

interface PayRowProps {
  selected: boolean;
  onSelect: () => void;
  title: string;
  right?: ReactNode;
  children?: ReactNode;
}

function PayRow({ selected, onSelect, title, right, children }: PayRowProps) {
  return (
    <div className={selected ? 'bg-[#C8A887]/10' : ''}>
      <button
        type="button"
        role="radio"
        aria-checked={selected}
        onClick={onSelect}
        className="w-full flex items-center gap-3 px-4 py-4 text-start cursor-pointer"
      >
        <span
          className={`shrink-0 w-[18px] h-[18px] rounded-full border-2 flex items-center justify-center ${
            selected ? 'border-[#C8A887]' : 'border-stone-300 dark:border-zinc-600'
          }`}
        >
          {selected && <span className="w-2 h-2 rounded-full bg-[#C8A887]" />}
        </span>
        <span className="flex-1 text-sm font-semibold text-zinc-900 dark:text-zinc-100">{title}</span>
        {right && <span className="flex items-center gap-1.5">{right}</span>}
      </button>
      {selected && children && (
        <div className="px-4 pb-4 pt-1 bg-stone-50/80 dark:bg-[#0D0D10]/70 border-t border-stone-200 dark:border-zinc-800">
          <div className="pt-3 space-y-3">{children}</div>
        </div>
      )}
    </div>
  );
}

interface CheckoutViewProps {
  lang: Language;
  products: Product[];
  items: CartItem[];
  customer: CustomerProfile | null;
  promoApplied: boolean;
  promoCode: string;
  promoDiscountPercent: number;
  freeShippingThresholdEgp: number;
  firstOrderFreeShipping?: boolean;
  onApplyPromo: (code: string) => boolean;
  onRemovePromo: () => void;
  onPlaceOrder: (order: {
    customerName: string;
    email?: string;
    phone: string;
    address: string;
    paymentMethod: 'cod' | 'card';
  }) => Promise<OrderRecord>;
  onOrderConfirmed: (order: OrderRecord) => void;
  onBackToCart: () => void;
}

export function CheckoutView({
  lang,
  products,
  items,
  customer,
  promoApplied,
  promoCode,
  promoDiscountPercent,
  freeShippingThresholdEgp,
  firstOrderFreeShipping = false,
  onApplyPromo,
  onRemovePromo,
  onPlaceOrder,
  onOrderConfirmed,
  onBackToCart,
}: CheckoutViewProps) {
  const t = (en: string, ar: string) => (lang === 'en' ? en : ar);

  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Shipping Information
  const [fullName, setFullName] = useState(customer?.name || '');
  const [phone, setPhone] = useState(customer?.phone || '');
  const [address, setAddress] = useState(customer?.address || '');

  // Step 2: Payment
  const [payOption, setPayOption] = useState<PayOption>('cod');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [cardName, setCardName] = useState('');
  const [billingSame, setBillingSame] = useState(true);
  const [billingAddress, setBillingAddress] = useState('');

  // Step 3: Confirm (discount code lives here with the items)
  const [codeInput, setCodeInput] = useState('');
  const [codeMessage, setCodeMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const enrichedItems = items
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      return product ? { ...item, product } : null;
    })
    .filter((entry): entry is CartItem & { product: Product } => Boolean(entry));

  const subtotal = enrichedItems.reduce((sum, item) => sum + item.product.priceEgp * item.quantity, 0);
  const discount = promoApplied ? Math.round((subtotal * promoDiscountPercent) / 100) : 0;
  const afterDiscount = subtotal - discount;
  const shippingCost =
    firstOrderFreeShipping || afterDiscount >= freeShippingThresholdEgp || afterDiscount === 0 ? 0 : 75;
  const total = afterDiscount + shippingCost;
  const itemCount = enrichedItems.reduce((sum, item) => sum + item.quantity, 0);
  const shippingLabel = shippingCost === 0 ? t('Free', 'مجاني') : formatEgp(shippingCost, lang);

  const onlineLocked = payOption !== 'cod' && !ONLINE_PAYMENTS_ENABLED;

  const payLabel =
    payOption === 'cod'
      ? t('Cash on Delivery (COD)', 'الدفع عند الاستلام (COD)')
      : payOption === 'card'
      ? t('Credit card', 'بطاقة ائتمان')
      : 'Apple Pay';

  const goNext = (target: 2 | 3) => {
    setStep(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleShippingNext = (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim() || !address.trim()) return;
    goNext(2);
  };

  const handlePaymentNext = (e: FormEvent) => {
    e.preventDefault();
    if (onlineLocked) return;
    goNext(3);
  };

  const handleApplyCode = (e: FormEvent) => {
    e.preventDefault();
    const code = codeInput.trim();
    if (!code) return;
    if (onApplyPromo(code)) {
      setCodeInput('');
      setCodeMessage(null);
    } else {
      setCodeMessage(t('Enter a valid discount code', 'أدخل كود خصم صالح'));
    }
  };

  const handleConfirmOrder = async () => {
    if (onlineLocked) return;
    setSubmitting(true);
    setSubmitError(null);
    const fullAddress =
      address.trim() + (!billingSame && billingAddress.trim() ? ` | Billing: ${billingAddress.trim()}` : '');
    try {
      const order = await onPlaceOrder({
        customerName: fullName.trim(),
        email: customer?.email || undefined,
        phone: phone.trim(),
        address: fullAddress,
        paymentMethod: payOption === 'cod' ? 'cod' : 'card',
      });
      onOrderConfirmed(order);
    } catch {
      setSubmitError(
        t('We could not place your order. Please try again.', 'تعذر إتمام طلبك. يرجى المحاولة مرة أخرى.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const steps = [
    { num: 1, label: t('Shipping', 'الشحن') },
    { num: 2, label: t('Payment', 'الدفع') },
    { num: 3, label: t('Confirm', 'تأكيد') },
  ];

  const primaryBtn =
    'flex-1 h-12 rounded-xl bg-[#D1B08E] hover:bg-[#C8A887] text-zinc-950 font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';
  const secondaryBtn =
    'px-5 h-12 rounded-xl border border-stone-300 dark:border-zinc-700 text-sm font-medium text-zinc-800 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800/60 cursor-pointer';

  /* ---------- Order summary: ONLY on the last (Confirm) step ---------- */
  const summary = (
    <div className="space-y-5">
      <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">{t('Your order', 'طلبك')}</h2>
      <ul className="space-y-4">
        {enrichedItems.map(({ product, size, quantity, colorLabel }) => (
          <li key={`${product.id}-${size}-${colorLabel || ''}`} className="flex items-center gap-4">
            <div className="relative shrink-0">
              <img
                src={product.image}
                alt={product.name[lang]}
                referrerPolicy="no-referrer"
                className="w-16 h-20 rounded-xl object-cover bg-[#1C1C20] border border-stone-200 dark:border-zinc-800"
              />
              <span className="absolute -top-2 -end-2 min-w-5 h-5 px-1 rounded-full bg-[#C8A887] text-zinc-950 text-[11px] font-bold flex items-center justify-center">
                {quantity}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">{product.name[lang]}</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                {t('Size', 'المقاس')}: {size}
                {colorLabel ? ` · ${colorLabel}` : ''}
              </p>
            </div>
            <span className="text-sm font-medium tabular-nums text-zinc-900 dark:text-zinc-100">
              {formatEgp(product.priceEgp * quantity, lang)}
            </span>
          </li>
        ))}
      </ul>

      <div className="space-y-2">
        <form onSubmit={handleApplyCode} className="flex gap-2">
          <input
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder={t('Discount code', 'كود الخصم')}
            className={`${fieldClass} flex-1 min-w-0`}
          />
          <button
            type="submit"
            disabled={!codeInput.trim()}
            className="px-5 h-12 rounded-xl bg-[#D1B08E] hover:bg-[#C8A887] text-zinc-950 text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            {t('Apply', 'تطبيق')}
          </button>
        </form>
        {codeMessage && <p className="text-xs text-amber-600 dark:text-amber-400">{codeMessage}</p>}
        {promoApplied && (
          <span className="inline-flex items-center gap-2 px-3 h-9 rounded-lg bg-[#C8A887]/15 text-xs font-semibold text-[#9A7148] dark:text-[#DFC3A6]">
            <Tag className="w-3.5 h-3.5" />
            <span>{promoCode}</span>
            <button
              type="button"
              onClick={onRemovePromo}
              aria-label={t('Remove discount code', 'إزالة كود الخصم')}
              className="cursor-pointer hover:text-zinc-950 dark:hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </span>
        )}
      </div>

      <dl className="space-y-2 text-sm">
        <div className="flex justify-between text-zinc-700 dark:text-zinc-300">
          <dt>
            {t('Subtotal', 'المجموع الفرعي')} · {itemCount} {itemCount === 1 ? t('item', 'قطعة') : t('items', 'قطع')}
          </dt>
          <dd className="tabular-nums">{formatEgp(subtotal, lang)}</dd>
        </div>
        {discount > 0 && (
          <div className="flex justify-between text-zinc-700 dark:text-zinc-300">
            <dt className="inline-flex items-center gap-1.5">
              {t('Order discount', 'خصم الطلب')}
              <span className="text-xs text-zinc-500">({promoCode})</span>
            </dt>
            <dd className="tabular-nums">−{formatEgp(discount, lang)}</dd>
          </div>
        )}
        <div className="flex justify-between text-zinc-700 dark:text-zinc-300">
          <dt>{t('Shipping', 'الشحن')}</dt>
          <dd className="tabular-nums">{shippingLabel}</dd>
        </div>
        <div className="flex justify-between items-baseline pt-3 border-t border-stone-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-50">
          <dt className="text-base font-bold">{t('Total', 'الإجمالي')}</dt>
          <dd className="text-xl font-bold tabular-nums">{formatEgp(total, lang)}</dd>
        </div>
        {discount > 0 && (
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#9A7148] dark:text-[#C8A887]">
            <Tag className="w-3.5 h-3.5" />
            <span>
              {t('Total savings', 'إجمالي التوفير')} {formatEgp(discount, lang)}
            </span>
          </div>
        )}
      </dl>
    </div>
  );

  const ReviewRow = ({ label, value, onChange }: { label: string; value: string; onChange?: () => void }) => (
    <div className="flex items-start gap-4 px-4 py-3 text-sm">
      <span className="w-24 shrink-0 text-zinc-500 dark:text-zinc-400">{label}</span>
      <span className="flex-1 text-zinc-900 dark:text-zinc-100 break-words">{value}</span>
      {onChange && (
        <button
          type="button"
          onClick={onChange}
          className="shrink-0 text-xs font-semibold text-[#9A7148] dark:text-[#C8A887] hover:underline cursor-pointer"
        >
          {t('Change', 'تغيير')}
        </button>
      )}
    </div>
  );

  const reviewBox = (
    <div className="rounded-xl border border-stone-200 dark:border-zinc-800 divide-y divide-stone-200 dark:divide-zinc-800 bg-stone-50/60 dark:bg-[#0D0D10]/60">
      <ReviewRow label={t('Name', 'الاسم')} value={fullName.trim()} onChange={() => setStep(1)} />
      <ReviewRow label={t('Phone', 'الهاتف')} value={phone.trim()} onChange={() => setStep(1)} />
      <ReviewRow label={t('Ship to', 'الشحن إلى')} value={address.trim()} onChange={() => setStep(1)} />
      <ReviewRow
        label={t('Method', 'الطريقة')}
        value={`${t('Standard shipping', 'شحن عادي')} · ${deliveryRange(lang)}`}
      />
      {step === 3 && (
        <>
          <ReviewRow label={t('Payment', 'الدفع')} value={payLabel} onChange={() => setStep(2)} />
          <ReviewRow
            label={t('Billing', 'الفواتير')}
            value={
              billingSame || !billingAddress.trim()
                ? t('Same as shipping address', 'نفس عنوان الشحن')
                : billingAddress.trim()
            }
            onChange={() => setStep(2)}
          />
        </>
      )}
    </div>
  );

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-8 py-8 sm:py-12">
      {/* 3-step progress header */}
      <div className="flex items-center justify-center max-w-2xl mx-auto mb-10">
        {steps.map((s, idx) => {
          const isCurrent = step === s.num;
          const isDone = step > s.num;
          return (
            <div key={s.num} className="flex items-center flex-1 last:flex-none">
              <div className="flex flex-col items-center gap-2">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold border transition-colors ${
                    isCurrent
                      ? 'bg-[#D1B08E] border-[#D1B08E] text-zinc-950'
                      : isDone
                      ? 'bg-[#4D8B4D] border-[#4D8B4D] text-white'
                      : 'border-stone-300 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {isDone ? <Check className="w-4 h-4" /> : s.num}
                </div>
                <span
                  className={`text-xs font-semibold ${
                    isCurrent ? 'text-zinc-900 dark:text-zinc-50' : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {s.label}
                </span>
              </div>
              {idx < steps.length - 1 && (
                <div className={`flex-1 h-px mx-4 -mt-6 ${isDone ? 'bg-[#4D8B4D]' : 'bg-stone-300 dark:bg-zinc-800'}`} />
              )}
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl overflow-hidden bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800/80 grid grid-cols-1 lg:grid-cols-2">
        {/* Left: the step */}
        <div className={`p-6 sm:p-10 ${step === 3 ? 'order-2 lg:order-1' : ''}`}>
          {step === 1 && (
            <form onSubmit={handleShippingNext} className="space-y-5">
              <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                {t('Shipping Information', 'بيانات الشحن')}
              </h1>
              <Field
                id="co-name"
                label={t('Full Name', 'الاسم بالكامل')}
                value={fullName}
                onChange={setFullName}
                placeholder={t('e.g. Ahmed Hassan', 'مثال: أحمد حسن')}
                required
                autoComplete="name"
              />
              <Field
                id="co-phone"
                label={t('Phone Number', 'رقم الهاتف')}
                value={phone}
                onChange={setPhone}
                placeholder="01XXXXXXXXX"
                type="tel"
                required
                autoComplete="tel"
                inputMode="tel"
              />
              <Field
                id="co-address"
                label={t('Address (Only in Egypt)', 'العنوان (داخل مصر فقط)')}
                value={address}
                onChange={setAddress}
                placeholder={t('e.g. Cairo, Nasr City...', 'مثال: القاهرة، مدينة نصر...')}
                required
                autoComplete="street-address"
              />
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {t('Standard shipping', 'شحن عادي')} · {deliveryRange(lang)} · {shippingLabel}
              </p>
              <button type="submit" className={`w-full ${primaryBtn}`}>
                <span>{t('Continue to Payment', 'المتابعة للدفع')}</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handlePaymentNext} className="space-y-6">
              <div className="space-y-1">
                <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">{t('Payment', 'الدفع')}</h1>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  {t('All transactions are secure and encrypted.', 'جميع المعاملات آمنة ومشفرة.')}
                </p>
              </div>

              <div
                role="radiogroup"
                aria-label={t('Payment method', 'طريقة الدفع')}
                className="rounded-xl border border-stone-200 dark:border-zinc-800 overflow-hidden divide-y divide-stone-200 dark:divide-zinc-800"
              >
                <PayRow
                  selected={payOption === 'card'}
                  onSelect={() => setPayOption('card')}
                  title={t('Credit card', 'بطاقة ائتمان')}
                  right={
                    <>
                      <MastercardBadge />
                      <VisaBadge />
                    </>
                  }
                >
                  <Field
                    id="co-card-number"
                    label={t('Card number', 'رقم البطاقة')}
                    value={cardNumber}
                    onChange={(v) =>
                      setCardNumber(v.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim())
                    }
                    disabled={!ONLINE_PAYMENTS_ENABLED}
                    inputMode="numeric"
                    autoComplete="cc-number"
                    trailing={<Lock className="w-4 h-4" />}
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <Field
                      id="co-card-exp"
                      label={t('Expiration date (MM / YY)', 'تاريخ الانتهاء (شهر / سنة)')}
                      value={cardExpiry}
                      onChange={(v) => {
                        const digits = v.replace(/\D/g, '').slice(0, 4);
                        setCardExpiry(digits.length > 2 ? `${digits.slice(0, 2)} / ${digits.slice(2)}` : digits);
                      }}
                      disabled={!ONLINE_PAYMENTS_ENABLED}
                      inputMode="numeric"
                      autoComplete="cc-exp"
                    />
                    <Field
                      id="co-card-cvc"
                      label={t('Security code', 'رمز الأمان')}
                      value={cardCvc}
                      onChange={(v) => setCardCvc(v.replace(/\D/g, '').slice(0, 4))}
                      disabled={!ONLINE_PAYMENTS_ENABLED}
                      inputMode="numeric"
                      autoComplete="cc-csc"
                    />
                  </div>
                  <Field
                    id="co-card-name"
                    label={t('Name on card', 'الاسم على البطاقة')}
                    value={cardName}
                    onChange={setCardName}
                    disabled={!ONLINE_PAYMENTS_ENABLED}
                    autoComplete="cc-name"
                  />
                </PayRow>

                <PayRow selected={payOption === 'applepay'} onSelect={() => setPayOption('applepay')} title="Apple Pay" />

                <PayRow
                  selected={payOption === 'cod'}
                  onSelect={() => setPayOption('cod')}
                  title={t('Cash on Delivery (COD)', 'الدفع عند الاستلام (COD)')}
                >
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {t('Pay in cash when your jorero parcel arrives.', 'ادفع نقداً عند استلام طلبك.')}
                  </p>
                </PayRow>
              </div>

              {onlineLocked && (
                <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-700 dark:text-amber-300">
                  {t(
                    'Online payment is not available yet. Please choose Cash on Delivery to place your order.',
                    'الدفع الإلكتروني غير متاح حالياً. اختر الدفع عند الاستلام لإتمام طلبك.'
                  )}
                </p>
              )}

              <CheckRow
                checked={billingSame}
                onChange={setBillingSame}
                label={t('Billing address is the same as shipping', 'عنوان الفواتير هو نفسه عنوان الشحن')}
              />
              {!billingSame && (
                <Field
                  id="co-billing"
                  label={t('Billing address', 'عنوان الفواتير')}
                  value={billingAddress}
                  onChange={setBillingAddress}
                  required
                />
              )}

              <div className="flex items-center gap-3">
                <button type="button" onClick={() => setStep(1)} className={secondaryBtn}>
                  {t('Back', 'رجوع')}
                </button>
                <button type="submit" disabled={onlineLocked} className={primaryBtn}>
                  <span>{t('Continue to Confirm', 'المتابعة للتأكيد')}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                {t('Confirm Your Order', 'تأكيد الطلب')}
              </h1>
              {reviewBox}
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {t(
                  'Check your details and your items, then complete your order.',
                  'راجع بياناتك وقطعك ثم أتمم طلبك.'
                )}
              </p>
              {submitError && <p className="text-xs text-amber-600 dark:text-amber-400">{submitError}</p>}
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => setStep(2)} className={secondaryBtn}>
                  {t('Back', 'رجوع')}
                </button>
                <button
                  type="button"
                  disabled={submitting || onlineLocked}
                  onClick={handleConfirmOrder}
                  className={primaryBtn}
                >
                  <span>
                    {submitting
                      ? '...'
                      : payOption === 'cod'
                      ? t('Complete order', 'إتمام الطلب')
                      : t('Pay now', 'ادفع الآن')}
                  </span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onBackToCart}
            className="mt-6 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 cursor-pointer"
          >
            ← {t('Return to Cart', 'العودة للسلة')}
          </button>
        </div>

        {/* Right: bag photo on steps 1-2, the chosen items only on the Confirm step */}
        {step === 3 ? (
          <aside className="order-1 lg:order-2 p-6 sm:p-10 bg-stone-50 dark:bg-[#0D0D10] border-b lg:border-b-0 lg:border-s border-stone-200 dark:border-zinc-800/80">
            {summary}
          </aside>
        ) : (
          <aside className="relative min-h-[200px] lg:min-h-[460px] bg-[#0D0D10]">
            <img
              src="./src/assets/images/checkout_jorero_bag_1796333646478.jpg"
              alt="jorero studio shopping bag"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-[50%_58%]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b lg:bg-gradient-to-r rtl:lg:bg-gradient-to-l from-white dark:from-[#121215] via-transparent to-black/30"
            />
          </aside>
        )}
      </div>
    </div>
  );
}
