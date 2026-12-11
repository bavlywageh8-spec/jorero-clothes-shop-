import { Heart, Trash2, X } from 'lucide-react';
import { formatEgp, UI_COPY } from '../data/catalog';
import { GarmentSize, Language, Product } from '../types';

interface WishlistDrawerProps {
  open: boolean;
  lang: Language;
  products: Product[];
  wishlistIds: string[];
  onClose: () => void;
  onRemoveWishlist: (id: string) => void;
  onMoveToBag: (product: Product, size: GarmentSize) => void;
}

export function WishlistDrawer({
  open,
  lang,
  products,
  wishlistIds,
  onClose,
  onRemoveWishlist,
  onMoveToBag,
}: WishlistDrawerProps) {
  const copy = UI_COPY[lang];

  if (!open) return null;

  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={copy.wishlist.title}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md h-full bg-white dark:bg-[#121215] border-l border-stone-200 dark:border-zinc-800 flex flex-col"
      >
        <div className="px-6 py-5 border-b border-stone-200 dark:border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Heart className="w-5 h-5 text-zinc-800 dark:text-zinc-200" strokeWidth={1.75} />
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
              {copy.wishlist.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wishlist"
            className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-600 dark:text-zinc-400 hover:bg-stone-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {savedProducts.length === 0 ? (
            <div className="h-full flex items-center justify-center text-center">
              <p className="text-sm text-zinc-500 dark:text-zinc-400">{copy.wishlist.empty}</p>
            </div>
          ) : (
            <div className="divide-y divide-stone-200 dark:divide-zinc-800">
              {savedProducts.map((product) => (
                <div key={product.id} className="py-4 flex gap-3.5">
                  <img
                    src={product.image}
                    alt={product.name[lang]}
                    referrerPolicy="no-referrer"
                    className="w-20 h-24 rounded-xl object-cover bg-[#1C1C20] shrink-0"
                  />
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                          {product.name[lang]}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onRemoveWishlist(product.id)}
                          aria-label="Remove from wishlist"
                          className="text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 tabular-nums">
                        {formatEgp(product.priceEgp, lang)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onMoveToBag(product, 'M')}
                      className="mt-3 h-9 px-4 rounded-lg bg-[#C8A887] hover:bg-[#D6B99B] text-zinc-950 text-xs font-semibold self-start transition-colors cursor-pointer"
                    >
                      {copy.wishlist.moveToBag} (M)
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
