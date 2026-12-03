import { ArrowUpRight, Check } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { formatEgp } from '../data/catalog';
import { CartItem, CustomerProfile, Language, OrderRecord, Product } from '../types';

interface CheckoutViewProps {
  lang: Language;
  products: Product[];
  items: CartItem[];
  customer: CustomerProfile | null;
  promoApplied: boolean;
  promoDiscountPercent: number;
  freeShippingThresholdEgp: number;
  firstOrderFreeShipping?: boolean;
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
  promoDiscountPercent,
  freeShippingThresholdEgp,
  firstOrderFreeShipping = false,
  onPlaceOrder,
  onOrderConfirmed,
  onBackToCart,
}: CheckoutViewProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [fullName, setFullName] = useState(customer?.name || '');
  const [email, setEmail] = useState(customer?.email || '');
  const [phone, setPhone] = useState(customer?.phone || '');
  const [address, setAddress] = useState(customer?.address || '');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'card'>('cod');
  const [submitting, setSubmitting] = useState(false);

  const enrichedItems = items
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      return product ? { ...item, product } : null;
    })
    .filter((entry): entry is CartItem & { product: Product } => Boolean(entry));

  const subtotal = enrichedItems.reduce(
    (sum, item) => sum + item.product.priceEgp * item.quantity,
    0
  );
  const discount = promoApplied ? Math.round((subtotal * promoDiscountPercent) / 100) : 0;
  const afterDiscount = subtotal - discount;
  const shippingCost =
    firstOrderFreeShipping ||
    afterDiscount >= freeShippingThresholdEgp ||
    afterDiscount === 0
      ? 0
      : 75;
  const total = afterDiscount + shippingCost;

  const handleShippingNext = (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim() || !address.trim()) return;
    setStep(2);
  };

  const handleConfirmOrder = async () => {
    setSubmitting(true);
    try {
      const order = await onPlaceOrder({
        customerName: fullName.trim(),
        email: email.trim() || undefined,
        phone: phone.trim(),
        address: address.trim(),
        paymentMethod,
      });
      onOrderConfirmed(order);
    } finally {
      setSubmitting(false);
    }
  };

  const steps = [
    { num: 1, label: lang === 'en' ? 'Shipping' : 'الشحن' },
    { num: 2, label: lang === 'en' ? 'Payment' : 'الدفع' },
    { num: 3, label: lang === 'en' ? 'Confirm' : 'تأكيد' },
  ];

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-8 py-8 sm:py-12">
      {/* 3-Step Progress Header matching Image 4 */}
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
                      : s.num === 3
                      ? 'border-[#4D8B4D]/80 text-[#4D8B4D]'
                      : 'border-stone-300 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {isDone ? <Check className="w-4 h-4" /> : s.num}
                </div>
                <span
                  className={`text-xs font-semibold ${
                    isCurrent
                      ? 'text-zinc-900 dark:text-zinc-50'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {s.label}
                </span>
              </div>

              {idx < steps.length - 1 && (
                <div className="flex-1 h-px bg-stone-300 dark:bg-zinc-800 mx-4 -mt-6" />
              )}
            </div>
          );
        })}
      </div>

      {/* Main 2-Column Checkout Layout matching Image 4 */}
      <div className="rounded-2xl overflow-hidden bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800/80 grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 p-6 sm:p-10">
          {step === 1 && (
            <form onSubmit={handleShippingNext} className="space-y-5">
              <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                {lang === 'en' ? 'Shipping Information' : 'بيانات الشحن'}
              </h1>

              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                  {lang === 'en' ? 'Full Name' : 'الاسم الكامل'}{' '}
                  <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Bavly Wageh"
                  className="w-full h-11 px-4 rounded-xl bg-stone-50 dark:bg-[#0D0D10] border border-stone-300 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#C8A887]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                  {lang === 'en' ? 'Email Address' : 'البريد الإلكتروني'}{' '}
                  <span className="text-zinc-400 font-normal">
                    ({lang === 'en' ? 'Optional' : 'اختياري'})
                  </span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full h-11 px-4 rounded-xl bg-stone-50 dark:bg-[#0D0D10] border border-stone-300 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#C8A887]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                  {lang === 'en' ? 'Phone Number' : 'رقم الهاتف'}{' '}
                  <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+20 100 000 0000"
                  className="w-full h-11 px-4 rounded-xl bg-stone-50 dark:bg-[#0D0D10] border border-stone-300 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#C8A887]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                  {lang === 'en' ? 'Address (Only in Egypt)' : 'العنوان (داخل مصر فقط)'}{' '}
                  <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. Cairo, Nasr City..."
                  className="w-full h-11 px-4 rounded-xl bg-stone-50 dark:bg-[#0D0D10] border border-stone-300 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#C8A887]"
                />
              </div>

              <div className="pt-2 flex items-center gap-3">
                <button
                  type="submit"
                  className="flex-1 h-12 rounded-xl bg-[#D1B08E] hover:bg-[#C8A887] text-zinc-950 font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>{lang === 'en' ? 'Continue to Payment' : 'المتابعة للدفع'}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                {lang === 'en' ? 'Payment Method' : 'طريقة الدفع'}
              </h1>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('cod')}
                  className={`w-full p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                    paymentMethod === 'cod'
                      ? 'border-[#C8A887] bg-[#C8A887]/10'
                      : 'border-stone-200 dark:border-zinc-800'
                  }`}
                >
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {lang === 'en' ? 'Cash on Delivery (COD)' : 'الدفع عند الاستلام'}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                    {lang === 'en'
                      ? 'Pay in cash when your jorero parcel arrives.'
                      : 'ادفع نقداً عند استلام طلبك.'}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={`w-full p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                    paymentMethod === 'card'
                      ? 'border-[#C8A887] bg-[#C8A887]/10'
                      : 'border-stone-200 dark:border-zinc-800'
                  }`}
                >
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {lang === 'en' ? 'Card on Delivery / Checkout' : 'بطاقة بنكية'}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                    {lang === 'en'
                      ? 'Encrypted payment processing across Egypt.'
                      : 'دفع آمن ومشفر بالكامل.'}
                  </p>
                </button>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-5 h-12 rounded-xl border border-stone-300 dark:border-zinc-700 text-sm font-medium cursor-pointer"
                >
                  {lang === 'en' ? 'Back' : 'رجوع'}
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="flex-1 h-12 rounded-xl bg-[#D1B08E] hover:bg-[#C8A887] text-zinc-950 font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{lang === 'en' ? 'Review & Confirm' : 'مراجعة وتأكيد'}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                {lang === 'en' ? 'Confirm Your Order' : 'تأكيد الطلب'}
              </h1>

              <div className="rounded-xl bg-stone-50 dark:bg-[#0D0D10] border border-stone-200 dark:border-zinc-800 p-4 space-y-1.5 text-sm">
                <p className="font-semibold text-zinc-900 dark:text-zinc-100">{fullName}</p>
                {email.trim() && (
                  <p className="text-zinc-600 dark:text-zinc-400">{email.trim()}</p>
                )}
                <p className="text-zinc-600 dark:text-zinc-400">{phone}</p>
                <p className="text-zinc-600 dark:text-zinc-400">{address}</p>
                <p className="text-xs text-[#9A7148] dark:text-[#C8A887] pt-1">
                  {paymentMethod === 'cod'
                    ? lang === 'en'
                      ? 'Cash on Delivery'
                      : 'الدفع عند الاستلام'
                    : lang === 'en'
                    ? 'Card Payment'
                    : 'الدفع بالبطاقة'}
                </p>
              </div>

              <div className="space-y-2 text-sm">
                {enrichedItems.map(({ product, size, quantity }) => (
                  <div
                    key={`${product.id}-${size}`}
                    className="flex justify-between text-zinc-700 dark:text-zinc-300"
                  >
                    <span>
                      {product.name[lang]} ({size}) × {quantity}
                    </span>
                    <span className="tabular-nums font-medium">
                      {formatEgp(product.priceEgp * quantity, lang)}
                    </span>
                  </div>
                ))}
                <div className="pt-3 border-t border-stone-200 dark:border-zinc-800 flex justify-between font-bold text-base text-zinc-900 dark:text-zinc-50">
                  <span>{lang === 'en' ? 'Total' : 'الإجمالي'}</span>
                  <span className="tabular-nums">{formatEgp(total, lang)}</span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-5 h-12 rounded-xl border border-stone-300 dark:border-zinc-700 text-sm font-medium cursor-pointer"
                >
                  {lang === 'en' ? 'Back' : 'رجوع'}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleConfirmOrder}
                  className="flex-1 h-12 rounded-xl bg-[#D1B08E] hover:bg-[#C8A887] text-zinc-950 font-semibold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  <span>
                    {submitting
                      ? '...'
                      : lang === 'en'
                      ? 'Confirm Order'
                      : 'تأكيد الطلب'}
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
            ← {lang === 'en' ? 'Return to Cart' : 'العودة للسلة'}
          </button>
        </div>

        {/* Right: Luxury Bag Studio Photo matching reference */}
        <div className="lg:col-span-5 relative min-h-[300px] lg:min-h-[460px] bg-[#0B0B0D] overflow-hidden border-t lg:border-t-0 lg:border-l border-zinc-800/80">
          <img
            src="./src/assets/images/checkout_jorero_bag_1796333646478.jpg"
            alt="jorero studio shopping bag"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/15"
          />
          <div
            aria-hidden="true"
            className="hidden lg:block absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#121215]/70 to-transparent"
          />
          <div className="relative z-10 h-full flex flex-col justify-end p-6">
            <p className="text-xs font-medium text-zinc-300 tabular-nums">
              {enrichedItems.length} {enrichedItems.length === 1 ? 'item' : 'items'} ·{' '}
              {formatEgp(total, lang)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
