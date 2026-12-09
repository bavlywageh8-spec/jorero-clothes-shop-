import { Plus, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { pickPhoto } from '../lib/imageUpload';
import { layoutOf, MEASURE_LABELS, sizeGuideFor } from '../lib/productExtras';
import { OutfitRole, Product, ProductLayout } from '../types';

interface AdminProductEditorProps {
  product: Product;
  adminToken: string;
  onClose: () => void;
  onSaved: () => Promise<void> | void;
}

interface ColorRow {
  nameEn: string;
  nameAr: string;
  hex: string;
  image?: string;
}

const input =
  'h-10 rounded-xl bg-stone-50 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 px-3 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#C8A887]';

/** Everything about one product that is not price/stock: page layout, photos, colours, measurements. */
export function AdminProductEditor({ product, adminToken, onClose, onSaved }: AdminProductEditorProps) {
  const [loading, setLoading] = useState(true);
  const [layout, setLayout] = useState<ProductLayout>(layoutOf(product));
  const [outfitRole, setOutfitRole] = useState<OutfitRole | ''>(product.outfitRole || '');
  const [sku, setSku] = useState(product.sku || '');
  const [tags, setTags] = useState((product.tags || []).join(', '));
  const [gallery, setGallery] = useState<string[]>(product.gallery || []);
  const [colors, setColors] = useState<ColorRow[]>(
    (product.colors || []).map((c) => ({ nameEn: c.name.en, nameAr: c.name.ar, hex: c.hex, image: c.image }))
  );
  const [guide, setGuide] = useState<Record<string, string[]>>(() => toStrings(sizeGuideFor(product)));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  const colorInputs = useRef<Record<number, HTMLInputElement | null>>({});

  // Load the full product (extra photos and colour photos are not in the product list).
  useEffect(() => {
    let alive = true;
    fetch(`/api/products/${encodeURIComponent(product.id)}`)
      .then(async (res) => {
        if (!res.ok) return;
        const { product: full } = (await res.json()) as { product: Product };
        if (!alive || !full) return;
        setGallery(full.gallery || []);
        setColors(
          (full.colors || []).map((c) => ({ nameEn: c.name.en, nameAr: c.name.ar, hex: c.hex, image: c.image }))
        );
        setGuide(toStrings(sizeGuideFor(full)));
      })
      .catch(() => undefined)
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [product.id]);

  const labels = MEASURE_LABELS[layout];

  const changeLayout = (next: ProductLayout) => {
    setLayout(next);
    const want = MEASURE_LABELS[next].length;
    const defaults = toStrings(sizeGuideFor({ ...product, layout: next, sizeGuide: undefined }));
    setGuide((prev) => {
      const out: Record<string, string[]> = {};
      for (const size of product.sizes) {
        const row = prev[size] || [];
        out[size] = Array.from({ length: want }, (_, i) => row[i] ?? defaults[size]?.[i] ?? '0');
      }
      return out;
    });
  };

  const addGalleryPhoto = async (file: File | undefined) => {
    try {
      const url = await pickPhoto(file);
      if (!url) return;
      if (gallery.length >= 8) {
        setError('A product can have up to 8 extra photos.');
        return;
      }
      setGallery((g) => [...g, url]);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read that photo.');
    }
  };

  const setColorPhoto = async (idx: number, file: File | undefined) => {
    try {
      const url = await pickPhoto(file);
      if (!url) return;
      setColors((rows) => rows.map((r, i) => (i === idx ? { ...r, image: url } : r)));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read that photo.');
    }
  };

  const save = async () => {
    setError(null);
    const sizeGuide: Record<string, number[]> = {};
    for (const size of product.sizes) {
      const nums = (guide[size] || []).map((v) => Number(v));
      if (nums.some((n) => !Number.isFinite(n) || n < 0 || n > 300)) {
        setError(`Measurements for ${size} must be numbers between 0 and 300.`);
        return;
      }
      sizeGuide[size] = nums;
    }
    if (colors.some((c) => !c.nameEn.trim() || !/^#[0-9a-fA-F]{6}$/.test(c.hex))) {
      setError('Every colour needs a name and a colour (like #1A1A1A).');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/admin/products/${encodeURIComponent(product.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          layout,
          outfitRole: outfitRole || null,
          sku,
          tags: tags.split(',').map((x) => x.trim()).filter(Boolean),
          gallery,
          sizeGuide,
          colors: colors.map((c) => ({
            name: { en: c.nameEn.trim(), ar: c.nameAr.trim() || c.nameEn.trim() },
            hex: c.hex,
            ...(c.image ? { image: c.image } : {}),
          })),
        }),
      });
      if (!res.ok) {
        let message = 'Could not save this product.';
        try {
          const body = await res.json();
          if (body?.error) message = body.error;
        } catch {
          // keep default
        }
        setError(message);
        return;
      }
      await onSaved();
      onClose();
    } catch {
      setError('Connection failed. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const section = 'rounded-2xl border border-stone-200 dark:border-zinc-800 p-4 sm:p-5 space-y-3';
  const heading = 'text-sm font-bold text-zinc-900 dark:text-zinc-50';
  const hint = 'text-xs text-zinc-500 dark:text-zinc-400';

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-start justify-center p-3 sm:p-6 overflow-y-auto" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${product.name.en} details`}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl my-auto rounded-2xl bg-white dark:bg-[#121215] border border-stone-200 dark:border-zinc-800"
      >
        <div className="flex items-start justify-between gap-4 p-5 border-b border-stone-200 dark:border-zinc-800">
          <div>
            <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">{product.name.en}</h3>
            <p className={hint}>Product page, photos, colours and measurements</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-full border border-stone-300 dark:border-zinc-700 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {loading && <p className={hint}>Loading photos…</p>}

          {/* Page layout */}
          <div className={section}>
            <h4 className={heading}>Product page layout</h4>
            <div className="grid sm:grid-cols-2 gap-3">
              {(
                [
                  { id: 'suit', title: 'Suit page', text: 'Two-piece sets. Colour first, 4 measurements (hoodie and pants).' },
                  { id: 'standard', title: 'Standard page', text: 'Single items. Size first, description tabs, 3 measurements.' },
                ] as const
              ).map((opt) => (
                <label
                  key={opt.id}
                  className={`rounded-xl border p-3 cursor-pointer ${
                    layout === opt.id ? 'border-[#C8A887] bg-[#C8A887]/10' : 'border-stone-200 dark:border-zinc-700'
                  }`}
                >
                  <input
                    type="radio"
                    name="layout"
                    checked={layout === opt.id}
                    onChange={() => changeLayout(opt.id)}
                    className="accent-[#C8A887] me-2"
                  />
                  <span className="text-sm font-semibold">{opt.title}</span>
                  <span className={`block mt-1 ${hint}`}>{opt.text}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Outfit builder + SKU + tags */}
          <div className={section}>
            <h4 className={heading}>Outfit builder, SKU and tags</h4>
            <div className="grid sm:grid-cols-3 gap-3">
              <label className="space-y-1.5">
                <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">Use in &ldquo;Build your fit&rdquo; as</span>
                <select
                  value={outfitRole}
                  onChange={(e) => setOutfitRole(e.target.value as OutfitRole | '')}
                  className={`${input} w-full dark:[color-scheme:dark]`}
                >
                  <option value="">Not used</option>
                  <option value="top">A top (t-shirt, hoodie, jacket)</option>
                  <option value="bottom">A bottom (pants)</option>
                </select>
              </label>
              <label className="space-y-1.5">
                <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">SKU</span>
                <input value={sku} onChange={(e) => setSku(e.target.value)} maxLength={40} className={`${input} w-full`} />
              </label>
              <label className="space-y-1.5">
                <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">Tags (comma separated)</span>
                <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Matching Set, Outfit Set" className={`${input} w-full`} />
              </label>
            </div>
          </div>

          {/* Extra photos */}
          <div className={section}>
            <div className="flex items-center justify-between">
              <h4 className={heading}>Extra photos ({gallery.length}/8)</h4>
              <button
                type="button"
                onClick={() => galleryInput.current?.click()}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-stone-300 dark:border-zinc-600 text-xs font-medium cursor-pointer hover:border-[#C8A887]"
              >
                <Plus className="w-3.5 h-3.5" /> Add photo
              </button>
              <input
                ref={galleryInput}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                aria-label="Add extra photo"
                onChange={(e) => {
                  addGalleryPhoto(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </div>
            <p className={hint}>The main photo is changed from the products table. These appear as small pictures next to it.</p>
            <div className="flex flex-wrap gap-3">
              {gallery.length === 0 && <p className={hint}>No extra photos yet.</p>}
              {gallery.map((src, i) => (
                <div key={i} className="relative">
                  <img src={src} alt={`Extra ${i + 1}`} className="w-20 h-24 rounded-lg object-cover bg-[#1C1C20] border border-stone-200 dark:border-zinc-700" />
                  <button
                    type="button"
                    aria-label={`Remove photo ${i + 1}`}
                    onClick={() => setGallery((g) => g.filter((_, k) => k !== i))}
                    className="absolute -top-2 -end-2 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Colours */}
          <div className={section}>
            <div className="flex items-center justify-between">
              <h4 className={heading}>Colours</h4>
              <button
                type="button"
                onClick={() => setColors((c) => [...c, { nameEn: '', nameAr: '', hex: '#1A1A1A' }])}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-stone-300 dark:border-zinc-600 text-xs font-medium cursor-pointer hover:border-[#C8A887]"
              >
                <Plus className="w-3.5 h-3.5" /> Add colour
              </button>
            </div>
            <p className={hint}>Add a photo to a colour and customers see it when they pick that colour.</p>
            <div className="space-y-2.5">
              {colors.map((c, i) => (
                <div key={i} className="flex flex-wrap items-center gap-2.5">
                  <input
                    type="color"
                    aria-label={`Colour ${i + 1}`}
                    value={/^#[0-9a-fA-F]{6}$/.test(c.hex) ? c.hex : '#1A1A1A'}
                    onChange={(e) => setColors((rows) => rows.map((r, k) => (k === i ? { ...r, hex: e.target.value } : r)))}
                    className="w-10 h-10 rounded-lg border border-stone-300 dark:border-zinc-700 bg-transparent cursor-pointer"
                  />
                  <input
                    value={c.nameEn}
                    placeholder="Name (English)"
                    aria-label={`Colour ${i + 1} name`}
                    onChange={(e) => setColors((rows) => rows.map((r, k) => (k === i ? { ...r, nameEn: e.target.value } : r)))}
                    className={`${input} w-36`}
                  />
                  <input
                    value={c.nameAr}
                    placeholder="الاسم بالعربي"
                    dir="rtl"
                    onChange={(e) => setColors((rows) => rows.map((r, k) => (k === i ? { ...r, nameAr: e.target.value } : r)))}
                    className={`${input} w-32`}
                  />
                  {c.image ? (
                    <img src={c.image} alt="" className="w-10 h-12 rounded-md object-cover border border-stone-200 dark:border-zinc-700" />
                  ) : (
                    <span className={hint}>no photo</span>
                  )}
                  <input
                    ref={(el) => {
                      colorInputs.current[i] = el;
                    }}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    aria-label={`Photo for colour ${i + 1}`}
                    onChange={(e) => {
                      setColorPhoto(i, e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => colorInputs.current[i]?.click()}
                    className="h-9 px-3 rounded-full border border-stone-300 dark:border-zinc-600 text-xs font-medium cursor-pointer hover:border-[#C8A887]"
                  >
                    {c.image ? 'Change photo' : 'Add photo'}
                  </button>
                  {c.image && (
                    <button
                      type="button"
                      onClick={() => setColors((rows) => rows.map((r, k) => (k === i ? { ...r, image: undefined } : r)))}
                      className="text-xs text-zinc-500 underline cursor-pointer"
                    >
                      remove photo
                    </button>
                  )}
                  {colors.length > 1 && (
                    <button
                      type="button"
                      aria-label={`Remove colour ${i + 1}`}
                      onClick={() => setColors((rows) => rows.filter((_, k) => k !== i))}
                      className="w-9 h-9 rounded-full border border-red-500/50 text-red-500 flex items-center justify-center cursor-pointer ms-auto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Size measurements */}
          <div className={section}>
            <h4 className={heading}>Size measurements (cm)</h4>
            <p className={hint}>Shown in the size guide under the product photos. The first column drives the ruler.</p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-zinc-500 text-start">
                    <th className="py-2 pe-3 text-start font-medium">Size</th>
                    {labels.map((l) => (
                      <th key={l.en} className="py-2 px-1.5 text-start font-medium whitespace-nowrap">
                        {l.en}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {product.sizes.map((size) => (
                    <tr key={size}>
                      <td className="py-1 pe-3 font-semibold">{size}</td>
                      {labels.map((l, ci) => (
                        <td key={l.en} className="py-1 px-1.5">
                          <input
                            type="number"
                            min={0}
                            max={300}
                            aria-label={`${size} ${l.en}`}
                            value={guide[size]?.[ci] ?? ''}
                            onChange={(e) =>
                              setGuide((g) => {
                                const row = [...(g[size] || [])];
                                row[ci] = e.target.value;
                                return { ...g, [size]: row };
                              })
                            }
                            className={`${input} w-20 tabular-nums text-center`}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-red-500/10 px-4 py-2.5 text-xs font-medium text-red-600 dark:text-red-400">
              {error}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 p-5 border-t border-stone-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-5 h-11 rounded-full border border-stone-300 dark:border-zinc-600 text-sm font-medium cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="px-6 h-11 rounded-full bg-[#C8A887] hover:bg-[#D6B99B] text-zinc-950 text-sm font-semibold cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save details'}
          </button>
        </div>
      </div>
    </div>
  );
}

function toStrings(guide: Record<string, number[]>): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const [size, row] of Object.entries(guide)) out[size] = row.map(String);
  return out;
}
