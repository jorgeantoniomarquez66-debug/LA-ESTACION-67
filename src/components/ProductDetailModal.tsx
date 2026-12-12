import { useEffect, useRef } from 'react';
import { Minus, Plus, ShoppingBag, X } from 'lucide-react';
import {
  formatLps,
  getProductDescription,
  resolveCategoryLabel,
  type Product,
} from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { ProductArtwork } from './ProductArtwork';
import type { FlyToCartPayload } from './FlyToCartLayer';

interface ProductDetailModalProps {
  product: Product;
  photoUrl?: string;
  qtyInCart: number;
  onClose: () => void;
  onAddToCart: (product: Product) => void;
  onUpdateCartQty: (productId: string, delta: number) => void;
  onOpenCart: () => void;
  onProductFlyToCart?: (payload: FlyToCartPayload) => void;
}

export function ProductDetailModal({
  product,
  photoUrl,
  qtyInCart,
  onClose,
  onAddToCart,
  onUpdateCartQty,
  onOpenCart,
  onProductFlyToCart,
}: ProductDetailModalProps) {
  const { categories, notify } = useStore();
  const mediaRef = useRef<HTMLDivElement | null>(null);
  const isOut = product.stock <= 0;
  const description = getProductDescription(product, categories);
  const categoryLabel = resolveCategoryLabel(product.category, categories);

  function launchModalFlight() {
    if (!onProductFlyToCart || !mediaRef.current) return;
    const rect = mediaRef.current.getBoundingClientRect();
    onProductFlyToCart({
      photoUrl,
      iconKey: product.iconKey,
      name: product.name,
      sourceRect: {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
      },
    });
  }

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#061D0F]/70 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-detail-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-[#FFFDF9] rounded-t-3xl sm:rounded-3xl shadow-[0_28px_60px_-18px_rgba(4,20,10,0.55)] overflow-hidden max-h-[92dvh] flex flex-col ring-1 ring-[#FDE047]/30"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Crisp 1:1 Square Product Showcase */}
        <div
          ref={mediaRef}
          className="relative w-full aspect-square max-h-[340px] sm:max-h-[380px] bg-gradient-to-b from-[#FAF5E6] via-[#FFFDF9] to-[#F1FAF3] flex items-center justify-center overflow-hidden shrink-0 border-b border-[#0A2E17]/10"
        >
          <span
            aria-hidden="true"
            className="sm:hidden absolute top-2.5 left-1/2 -translate-x-1/2 z-10 w-10 h-1 rounded-full bg-[#0A2E17]/20"
          />

          {photoUrl ? (
            <img
              src={photoUrl}
              alt={product.name}
              decoding="async"
              draggable={false}
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <ProductArtwork
              iconKey={product.iconKey}
              className="w-44 h-44 sm:w-52 sm:h-52"
            />
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar vista ampliada"
            className="absolute top-3.5 right-3.5 w-11 h-11 rounded-full bg-white/95 backdrop-blur-sm hover:bg-[#FDE047] text-[#0A2E17] shadow-md flex items-center justify-center transition-colors ring-1 ring-[#0A2E17]/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Product Name, Prominent Price & Clean Description */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          <div className="space-y-1.5">
            <p className="text-xs sm:text-sm font-semibold text-[#3A5643]">
              {categoryLabel}
              <span aria-hidden="true" className="mx-1.5 text-[#0A2E17]/30">
                ·
              </span>
              {product.unit}
              <span aria-hidden="true" className="mx-1.5 text-[#0A2E17]/30">
                ·
              </span>
              <span className={isOut ? 'text-[#C81E1E] font-bold' : 'text-[#0D7A3A] font-bold'}>
                {isOut ? 'Agotado' : 'Disponible'}
              </span>
            </p>

            <h2
              id="product-detail-title"
              className="font-display text-2xl sm:text-3xl font-bold text-[#0A2E17] leading-tight"
            >
              {product.name}
            </h2>

            <div className="pt-1 flex items-center gap-3">
              <p className="font-mono text-3xl sm:text-4xl font-bold text-[#0D7A3A] tabular-nums tracking-tight">
                {formatLps(product.price)}
              </p>
              <span
                aria-hidden="true"
                className="h-5 w-[2px] rounded-full bg-[#FDE047]"
              />
              <span className="text-xs font-medium text-[#4C6453]">Precio por {product.unit.toLowerCase()}</span>
            </div>
          </div>

          <div className="bg-[#FAF7F0] border border-[#E5DEC9] rounded-2xl p-4 space-y-1.5">
            <p className="text-xs font-bold text-[#3A5643]">
              Descripción del producto
            </p>
            <p className="text-sm sm:text-base text-[#0A2E17] leading-relaxed">{description}</p>
          </div>
        </div>

        {/* Contiguous Touch-Friendly Purchase Footer */}
        <div className="p-4 sm:p-5 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:pb-5 bg-[#FFFDF9] border-t border-[#E5DEC9]">
          {qtyInCart > 0 ? (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="flex items-center justify-between gap-2 bg-[#ECFDF5] border border-[#0E9F4A]/30 rounded-2xl p-1.5 sm:w-44 shrink-0">
                <button
                  type="button"
                  onClick={() => onUpdateCartQty(product.id, -1)}
                  aria-label={`Quitar una unidad de ${product.name}`}
                  className="w-11 h-11 flex items-center justify-center rounded-xl bg-white border border-[#0A2E17]/10 text-[#0A2E17] hover:bg-[#FEF08A] transition-colors"
                >
                  <Minus className="w-5 h-5" />
                </button>
                <span className="font-mono text-xl font-bold text-[#0A2E17] tabular-nums">
                  {qtyInCart}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (qtyInCart >= product.stock) return;
                    launchModalFlight();
                    onUpdateCartQty(product.id, 1);
                    notify('success', `Agregado · ${product.name}`, undefined, {
                      durationMs: 1000,
                      compact: true,
                      replaceKey: 'cart-add',
                    });
                  }}
                  disabled={qtyInCart >= product.stock}
                  aria-label={`Agregar otra unidad de ${product.name}`}
                  className="btn-emerald w-11 h-11 flex items-center justify-center rounded-xl text-white disabled:opacity-40"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCart();
                }}
                className="btn-emerald flex-1 min-h-[54px] inline-flex items-center justify-center gap-2 px-5 py-3 text-white text-base sm:text-lg font-bold rounded-2xl"
              >
                <ShoppingBag className="w-5 h-5" aria-hidden="true" />
                Ver mi carrito
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={isOut}
              onClick={() => {
                if (isOut) return;
                launchModalFlight();
                onAddToCart(product);
              }}
              className={`w-full min-h-[54px] py-3.5 px-5 text-base sm:text-lg font-bold rounded-2xl ${
                isOut
                  ? 'bg-[#ECE7DA] text-[#5B6B60] cursor-not-allowed'
                  : 'btn-emerald text-white'
              }`}
            >
              {isOut
                ? 'Producto agotado por ahora'
                : `+ Agregar al carrito · ${formatLps(product.price)}`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
