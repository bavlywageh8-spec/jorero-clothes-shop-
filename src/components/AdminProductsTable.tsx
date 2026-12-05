import { Check, Star, Trash2, X } from 'lucide-react';
import { ChangeEvent, useMemo, useRef, useState } from 'react';
import { formatEgp } from '../data/catalog';
import { Product } from '../types';

interface AdminProductsTableProps {
  products: Product[];
  adminToken: string;
  searchQuery: string;
  onSaved: () => Promise<void> | void;
  onDelete: (id: string) => Promise<void> | void;
}

interface Draft {
  price: string;
  discount: string;
  stock: string;
  isNew: boolean;
  image: string | null; // new photo as a small data URL, null = unchanged
}

const baseOf = (p: Product) => p.originalPriceEgp ?? p.priceEgp;

const initialDraft = (p: Product): Draft => ({
  price: String(baseOf(p)),
  discount: String(p.discountPercent ?? 0),
  stock: String(p.stock ?? 0),
  isNew: p.isNewArrival,
  image: null,
});

const isWhole = (value: string) => /^\d+$/.test(value.trim());

function validate(d: Draft) {
  const price = Number(d.price);
  const discount = Number(d.discount);
  return {
    price: isWhole(d.price) && price > 0,
    discount: isWhole(d.discount) && discount >= 0 && discount <= 90,
    stock: isWhole(d.stock),
  };
}

/** Shrinks a chosen photo so it is small enough to store (max 900px, JPEG). */
async function fileToDataUrl(file: File, maxSide = 900, quality = 0.85): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('That file is not a valid image.'));
      el.src = objectUrl;
    });
    const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Image processing is not available in this browser.');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

const numberInput =
  'h-10 rounded-full bg-transparent border px-4 text-sm tabular-nums text-center text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#C8A887]';

export function AdminProductsTable({
  products,
  adminToken,
  searchQuery,
  onSaved,
  onDelete,
}: AdminProductsTableProps) {
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const fileInputs = useRef<Record<string, HTMLInputElement | null>>({});

  const draftOf = (p: Product): Draft => drafts[p.id] ?? initialDraft(p);

  const isDirty = (p: Product) => {
    const d = drafts[p.id];
    if (!d) return false;
    const i = initialDraft(p);
    return (
      d.price.trim() !== i.price ||
      d.discount.trim() !== i.discount ||
      d.stock.trim() !== i.stock ||
      d.isNew !== i.isNew ||
      d.image !== null
    );
  };

  const dirtyProducts = useMemo(
    () => products.filter(isDirty),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [products, drafts]
  );
  const hasInvalid = dirtyProducts.some((p) => {
    const v = validate(draftOf(p));
    return !v.price || !v.discount || !v.stock;
  });

  const update = (p: Product, patch: Partial<Draft>) => {
    setSavedNotice(false);
    setError(null);
    setDrafts((prev) => ({ ...prev, [p.id]: { ...(prev[p.id] ?? initialDraft(p)), ...patch } }));
  };

  const handlePhoto = async (p: Product, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
      setError('Please choose a PNG, JPG or WebP photo.');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setError('That photo is too large. Please choose one under 12 MB.');
      return;
    }
    try {
      update(p, { image: await fileToDataUrl(file) });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read that photo.');
    }
  };

  const handleSave = async () => {
    if (hasInvalid || dirtyProducts.length === 0) return;
    setSaving(true);
    setError(null);
    const failed: string[] = [];
    const remaining: Record<string, Draft> = { ...drafts };

    for (const p of dirtyProducts) {
      const d = draftOf(p);
      const i = initialDraft(p);
      const body: Record<string, unknown> = {};
      if (d.price.trim() !== i.price || d.discount.trim() !== i.discount) {
        body.priceEgp = Number(d.price);
        body.discountPercent = Number(d.discount);
      }
      if (d.stock.trim() !== i.stock) body.stock = Number(d.stock);
      if (d.isNew !== i.isNew) body.isNewArrival = d.isNew;
      if (d.image) body.image = d.image;

      try {
        const res = await fetch(`/api/admin/products/${encodeURIComponent(p.id)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify(body),
        });
        if (res.ok) {
          delete remaining[p.id];
        } else {
          let message = `${p.name.en}: could not be saved.`;
          try {
            const data = await res.json();
            if (data?.error) message = `${p.name.en}: ${data.error}`;
          } catch {
            // keep default message
          }
          failed.push(message);
        }
      } catch {
        failed.push(`${p.name.en}: connection failed.`);
      }
    }

    setDrafts(remaining);
    setSaving(false);
    if (failed.length > 0) {
      setError(failed.join('  '));
    } else {
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 3500);
    }
    await onSaved();
  };

  const stockPill = (stock: number) => {
    if (stock <= 0)
      return { label: 'Out of stock', dot: 'bg-red-500', cls: 'border-red-500/40 text-red-500' };
    if (stock <= 5)
      return { label: 'Low stock', dot: 'bg-amber-400', cls: 'border-amber-400/40 text-amber-500' };
    return { label: 'In stock', dot: 'bg-emerald-400', cls: 'border-emerald-400/40 text-emerald-500' };
  };

  const rows = products.filter((p) =>
    searchQuery ? p.name.en.toLowerCase().includes(searchQuery.toLowerCase()) : true
  );
  const detailsProduct = products.find((p) => p.id === detailsId) || null;

  return (
    <div className="space-y-3">
      {(error || savedNotice) && (
        <p
          role="status"
          className={`rounded-xl px-4 py-2.5 text-xs font-medium ${
            error
              ? 'bg-red-500/10 text-red-600 dark:text-red-400'
              : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
          }`}
        >
          {error || 'All changes saved. The storefront is updated.'}
        </p>
      )}

      <div className="rounded-2xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800 overflow-x-auto">
        <table className="w-full min-w-[980px] text-left text-sm">
          <thead className="border-b border-stone-200 dark:border-zinc-800 text-[11px] font-semibold uppercase tracking-wider text-[#9A7148] dark:text-[#C8A887]">
            <tr>
              <th className="py-3.5 px-5">Photo</th>
              <th className="py-3.5 px-3">Product</th>
              <th className="py-3.5 px-3">Category</th>
              <th className="py-3.5 px-3 text-center">Price (EGP)</th>
              <th className="py-3.5 px-3 text-center">Discount (%)</th>
              <th className="py-3.5 px-3 text-center">Stock</th>
              <th className="py-3.5 px-3">Visibility</th>
              <th className="py-3.5 px-5">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200 dark:divide-zinc-800/80">
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="py-10 text-center text-sm text-zinc-500">
                  No products found.
                </td>
              </tr>
            )}
            {rows.map((p) => {
              const d = draftOf(p);
              const v = validate(d);
              const dirty = isDirty(p);
              const pill = stockPill(isWhole(d.stock) ? Number(d.stock) : 0);
              const finalPrice =
                v.price && v.discount && Number(d.discount) > 0
                  ? Math.round((Number(d.price) * (100 - Number(d.discount))) / 100)
                  : null;
              const border = (ok: boolean) =>
                ok ? 'border-stone-300 dark:border-zinc-600' : 'border-red-500';

              return (
                <tr
                  key={p.id}
                  className={`align-middle ${dirty ? 'bg-[#C8A887]/[0.07]' : ''}`}
                >
                  <td className="py-4 px-5">
                    <div className="flex flex-col items-center gap-2 w-[88px]">
                      <img
                        src={d.image || p.image}
                        alt={p.name.en}
                        referrerPolicy="no-referrer"
                        className="w-16 h-16 rounded-xl object-cover bg-[#1C1C20] border border-stone-200 dark:border-zinc-700"
                      />
                      <input
                        ref={(el) => {
                          fileInputs.current[p.id] = el;
                        }}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        aria-label={`Change photo for ${p.name.en}`}
                        onChange={(e) => handlePhoto(p, e)}
                      />
                      <button
                        type="button"
                        onClick={() => fileInputs.current[p.id]?.click()}
                        className="px-3.5 h-8 rounded-full border border-stone-300 dark:border-zinc-600 text-xs font-medium hover:border-[#C8A887] hover:text-[#9A7148] dark:hover:text-[#C8A887] cursor-pointer"
                      >
                        Change
                      </button>
                    </div>
                  </td>

                  <td className="py-4 px-3 max-w-[210px]">
                    <p className="font-semibold text-zinc-900 dark:text-zinc-50">{p.name.en}</p>
                    <p className="mt-1 inline-flex items-center gap-1 text-xs text-[#9A7148] dark:text-[#C8A887]">
                      <Star className="w-3 h-3 fill-current" />
                      <span className="tabular-nums">
                        {p.rating.toFixed(1)} · {p.reviewsCount} Reviews
                      </span>
                    </p>
                    <div className="mt-2">
                      <button
                        type="button"
                        aria-pressed={d.isNew}
                        onClick={() => update(p, { isNew: !d.isNew })}
                        className={`inline-flex items-center gap-1.5 px-3.5 h-8 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                          d.isNew
                            ? 'bg-[#C8A887] text-zinc-950'
                            : 'border border-stone-300 dark:border-zinc-600 text-zinc-500 dark:text-zinc-400'
                        }`}
                      >
                        <span>New</span>
                        {d.isNew && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                      </button>
                    </div>
                  </td>

                  <td className="py-4 px-3 capitalize text-zinc-600 dark:text-zinc-300">
                    {p.category}
                  </td>

                  <td className="py-4 px-3 text-center">
                    <input
                      type="number"
                      min={1}
                      step={1}
                      aria-label={`Price for ${p.name.en}`}
                      value={d.price}
                      onChange={(e) => update(p, { price: e.target.value })}
                      className={`${numberInput} w-28 ${border(v.price)}`}
                    />
                    {finalPrice !== null && (
                      <p className="mt-1.5 text-[11px] text-[#9A7148] dark:text-[#C8A887] tabular-nums">
                        Sells for {formatEgp(finalPrice, 'en')}
                      </p>
                    )}
                  </td>

                  <td className="py-4 px-3 text-center">
                    <div className="inline-flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        max={90}
                        step={1}
                        aria-label={`Discount percent for ${p.name.en}`}
                        value={d.discount}
                        onChange={(e) => update(p, { discount: e.target.value })}
                        className={`${numberInput} w-24 ${border(v.discount)}`}
                      />
                      <span className="text-sm text-zinc-500">%</span>
                    </div>
                  </td>

                  <td className="py-4 px-3 text-center">
                    <input
                      type="number"
                      min={0}
                      step={1}
                      aria-label={`Stock for ${p.name.en}`}
                      value={d.stock}
                      onChange={(e) => update(p, { stock: e.target.value })}
                      className={`${numberInput} w-24 ${border(v.stock)}`}
                    />
                  </td>

                  <td className="py-4 px-3">
                    <span
                      className={`inline-flex items-center gap-2 px-3 h-8 rounded-full border text-xs font-medium whitespace-nowrap ${pill.cls}`}
                    >
                      <span className={`w-2 h-2 rounded-full ${pill.dot}`} />
                      {pill.label}
                    </span>
                  </td>

                  <td className="py-4 px-5">
                    <div className="flex flex-col gap-2 w-28">
                      <button
                        type="button"
                        onClick={() => setDetailsId(p.id)}
                        className="h-9 rounded-full border border-stone-300 dark:border-zinc-600 text-xs font-medium hover:border-[#C8A887] cursor-pointer"
                      >
                        Details
                      </button>
                      {confirmDeleteId === p.id ? (
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={async () => {
                              await onDelete(p.id);
                              setConfirmDeleteId(null);
                              setDrafts((prev) => {
                                const next = { ...prev };
                                delete next[p.id];
                                return next;
                              });
                            }}
                            className="flex-1 h-9 rounded-full bg-red-500 text-white text-xs font-semibold cursor-pointer"
                          >
                            Sure?
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            aria-label="Cancel delete"
                            className="w-9 h-9 rounded-full border border-stone-300 dark:border-zinc-600 flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(p.id)}
                          aria-label={`Delete ${p.name.en}`}
                          className="h-9 rounded-full border border-red-500/50 text-red-500 text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-red-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Save bar: only visible while there are unsaved edits */}
      {dirtyProducts.length > 0 && (
        <div
          role="region"
          aria-label="Unsaved changes"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 w-[min(680px,calc(100vw-2rem))] rounded-2xl bg-zinc-900 dark:bg-[#1A1A1F] text-white border border-zinc-700 shadow-2xl shadow-black/40 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
        >
          <p className="text-sm">
            <span className="inline-block w-2 h-2 rounded-full bg-[#C8A887] me-2" />
            <span className="font-semibold tabular-nums">{dirtyProducts.length}</span>{' '}
            {dirtyProducts.length === 1 ? 'product has' : 'products have'} unsaved changes
            {hasInvalid && (
              <span className="block text-xs text-red-400 mt-0.5">
                Fix the red fields first: price above 0, discount 0–90, stock 0 or more.
              </span>
            )}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setDrafts({});
                setError(null);
              }}
              disabled={saving}
              className="px-4 h-10 rounded-full border border-zinc-600 text-sm font-medium hover:bg-white/10 disabled:opacity-50 cursor-pointer"
            >
              Discard
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || hasInvalid}
              className="px-5 h-10 rounded-full bg-[#C8A887] hover:bg-[#D6B99B] text-zinc-950 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </div>
      )}

      {/* Details dialog */}
      {detailsProduct && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setDetailsId(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${detailsProduct.name.en} details`}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800 p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">
                  {detailsProduct.name.en}
                </h3>
                <p className="text-sm text-zinc-500" dir="rtl">
                  {detailsProduct.name.ar}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailsId(null)}
                aria-label="Close details"
                className="w-9 h-9 rounded-full border border-stone-300 dark:border-zinc-700 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex gap-4">
              <img
                src={detailsProduct.image}
                alt={detailsProduct.name.en}
                referrerPolicy="no-referrer"
                className="w-32 h-40 rounded-xl object-cover bg-[#1C1C20]"
              />
              <dl className="flex-1 grid grid-cols-2 gap-x-4 gap-y-2 text-sm content-start">
                <dt className="text-zinc-500">Category</dt>
                <dd className="capitalize">{detailsProduct.category}</dd>
                <dt className="text-zinc-500">For</dt>
                <dd className="capitalize">{detailsProduct.audience}</dd>
                <dt className="text-zinc-500">Selling price</dt>
                <dd className="tabular-nums">{formatEgp(detailsProduct.priceEgp, 'en')}</dd>
                <dt className="text-zinc-500">Normal price</dt>
                <dd className="tabular-nums">
                  {formatEgp(detailsProduct.originalPriceEgp ?? detailsProduct.priceEgp, 'en')}
                </dd>
                <dt className="text-zinc-500">Discount</dt>
                <dd className="tabular-nums">{detailsProduct.discountPercent ?? 0}%</dd>
                <dt className="text-zinc-500">Stock</dt>
                <dd className="tabular-nums">{detailsProduct.stock ?? 0}</dd>
                <dt className="text-zinc-500">Sizes</dt>
                <dd>{detailsProduct.sizes.join(', ')}</dd>
                <dt className="text-zinc-500">Material</dt>
                <dd>{detailsProduct.material.en}</dd>
              </dl>
            </div>
            <p className="text-sm text-zinc-600 dark:text-zinc-300">
              {detailsProduct.description.en}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
