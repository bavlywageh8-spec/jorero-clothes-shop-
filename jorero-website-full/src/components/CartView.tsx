import { ArrowUpRight, Minus, Plus, Trash2, Truck, X } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { formatEgp, UI_COPY } from '../data/catalog';
import { CartItem, GarmentSize, Language, Product } from '../types';

interface CartViewProps {
  lang: Language;
  products: Product[];
  items: CartItem[];
  promoApplied: boolean;
  promoCode: string;
  promoDiscountPercent: number;
  freeShippingThresholdEgp: number;
  firstOrderFreeShipping?: boolean;
  onBackToStore: () => void;
  onUpdateQty: (productId: string, size: GarmentSize, delta: number) => void;
  onRemoveItem: (productId: string, size: GarmentSize) => void;
  onApplyPromo: (code: string) => boolean;
  onProceedToCheckout: () => void;
}

export function CartView({
  lang,
  products,
  items,
  promoApplied,
  promoCode,
  promoDiscountPercent,
  freeShippingThresholdEgp,
  firstOrderFreeShipping = false,
  onBackToStore,
  onUpdateQty,
  onRemoveItem,
  onApplyPromo,
  onProceedToCheckout,
}: CartViewProps) {
  const [promoInput, setPromoInput] = useState('');
  const [promoFeedback, setPromoFeedback] = useState<string | null>(null);
  const copy = UI_COPY[lang];

  const enrichedItems = items
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      return product ? { ...item, product } : null;
    })
    .filter((entry): entry is CartItem & { product: Product } => Boolean(entry));

  const totalUnits = enrichedItems.reduce((sum, i) => sum + i.quantity, 0);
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

  const handlePromoSubmit = (e: FormEvent) => {
    e.preventDefault();
    const ok = onApplyPromo(promoInput.trim());
    setPromoFeedback(
      ok
        ? null
        : lang === 'en'
        ? `Use code ${promoCode} for ${promoDiscountPercent}% off.`
        : `استخدم كود ${promoCode} للحصول على خصم ${promoDiscountPercent}٪.`
    );
  };

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-8 py-8 sm:py-12">
      {enrichedItems.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800/80 p-12 text-center space-y-4">
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
            {copy.cart.title}
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">{copy.cart.empty}</p>
          <button
            type="button"
            onClick={onBackToStore}
            className="px-6 h-11 rounded-xl bg-[#C8A887] hover:bg-[#D6B99B] text-zinc-950 font-semibold text-sm cursor-pointer"
          >
            {copy.cart.continueShopping}
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Your Cart Card matching Image 5 */}
            <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800/80 p-6">
              <div className="flex items-center justify-between pb-4 border-b border-stone-200 dark:border-zinc-800">
                <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
                  {lang === 'en'
                    ? `Your Cart (${totalUnits} ${totalUnits === 1 ? 'item' : 'items'})`
                    : `سلة التسوق (${totalUnits})`}
                </h1>
                <button
                  type="button"
                  onClick={onBackToStore}
                  aria-label="Close cart"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-500 hover:bg-stone-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="divide-y divide-stone-200 dark:divide-zinc-800">
                {enrichedItems.map(({ product, size, colorLabel, quantity }) => (
                  <div
                    key={`${product.id}-${size}`}
                    className="py-5 flex items-center gap-4"
                  >
                    <img
                      src={product.image}
                      alt={product.name[lang]}
                      referrerPolicy="no-referrer"
                      className="w-20 h-24 rounded-xl object-cover bg-[#1C1C20] shrink-0"
                    />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                            {product.name[lang]}
                          </h2>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                            {colorLabel || product.colorName[lang]} / {size}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => onRemoveItem(product.id, size)}
                          aria-label="Remove item"
                          className="text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-4">
                        <div className="flex items-center rounded-xl border border-stone-300 dark:border-zinc-700 h-9 px-1">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            onClick={() => onUpdateQty(product.id, size, -1)}
                            className="w-7 h-7 flex items-center justify-center text-zinc-600 dark:text-zinc-300 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center text-xs font-semibold tabular-nums">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            onClick={() => onUpdateQty(product.id, size, 1)}
                            className="w-7 h-7 flex items-center justify-center text-zinc-600 dark:text-zinc-300 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <span className="text-sm font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                          {formatEgp(product.priceEgp * quantity, lang)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Order Summary Card matching Image 5 */}
            <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800/80 p-6 space-y-5">
              <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
                {lang === 'en' ? 'Order Summary' : 'ملخص الطلب'}
              </h2>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                  <span>{copy.cart.subtotal}</span>
                  <span className="tabular-nums font-medium text-zinc-900 dark:text-zinc-100">
                    {formatEgp(subtotal, lang)}
                  </span>
                </div>

                {promoApplied && (
                  <div className="flex justify-between text-[#9A7148] dark:text-[#C8A887]">
                    <span>
                      {lang === 'en'
                        ? `Discount (${promoCode})`
                        : `الخصم (${promoCode})`}
                    </span>
                    <span className="tabular-nums">-{formatEgp(discount, lang)}</span>
                  </div>
                )}

                <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                  <span>{copy.cart.shipping}</span>
                  <span className="tabular-nums font-medium text-zinc-900 dark:text-zinc-100">
                    {shippingCost === 0 ? copy.cart.free : formatEgp(shippingCost, lang)}
                  </span>
                </div>

                <div className="pt-3 border-t border-stone-200 dark:border-zinc-800 flex justify-between text-base font-bold text-zinc-900 dark:text-zinc-50">
                  <span>{copy.cart.total}</span>
                  <span className="tabular-nums">{formatEgp(total, lang)}</span>
                </div>
              </div>

              {/* Free Shipping Info Box matching Image 5 */}
              <div className="rounded-xl border border-[#C8A887]/40 bg-[#C8A887]/10 p-3.5 flex items-center gap-3">
                <Truck className="w-5 h-5 text-[#9A7148] dark:text-[#C8A887] shrink-0" />
                <p className="text-xs text-zinc-700 dark:text-zinc-300">
                  {firstOrderFreeShipping
                    ? lang === 'en'
                      ? 'Free shipping applied on your first order'
                      : 'تم تفعيل الشحن المجاني على أول طلب لك'
                    : lang === 'en'
                    ? `Free shipping on orders over ${freeShippingThresholdEgp} EGP`
                    : `شحن مجاني للطلبات فوق ${freeShippingThresholdEgp} جنيه`}
                </p>
              </div>

              {/* Promo Input */}
              <form onSubmit={handlePromoSubmit} className="space-y-1.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder={copy.cart.promoLabel}
                    className="flex-1 h-10 px-3 rounded-xl bg-stone-50 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 text-xs focus:outline-none focus:ring-2 focus:ring-[#C8A887]"
                  />
                  <button
                    type="submit"
                    className="px-4 h-10 rounded-xl bg-zinc-900 dark:bg-zinc-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    {copy.cart.promoApply}
                  </button>
                </div>
                {promoFeedback && (
                  <p className="text-xs text-amber-600 dark:text-amber-400">{promoFeedback}</p>
                )}
              </form>
            </div>
          </div>

          {/* Bottom Checkout Bar matching Image 5 */}
          <div className="flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-5 pt-2">
            <div className="text-lg font-bold tabular-nums text-zinc-900 dark:text-zinc-50">
              {copy.cart.total}:{' '}
              <span className="text-[#9A7148] dark:text-[#DFC3A6]">
                {formatEgp(total, lang)}
              </span>
            </div>

            <button
              type="button"
              onClick={onProceedToCheckout}
              className="px-8 h-12 rounded-xl bg-[#D1B08E] hover:bg-[#C8A887] text-zinc-950 font-semibold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <span>{copy.cart.checkoutBtn}</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
