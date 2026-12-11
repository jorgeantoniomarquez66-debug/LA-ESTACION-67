import { useMemo, useState } from 'react';
import { ChevronRight, MessageSquareText, Minus, Plus, Search, ZoomIn } from 'lucide-react';
import {
  formatLps,
  resolveCategoryLabel,
  type ProductCategory,
} from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { ProductArtwork } from './ProductArtwork';
import { ProductDetailModal } from './ProductDetailModal';
import { PromoCarousel } from './PromoCarousel';

interface CatalogSectionProps {
  onOpenCart: () => void;
}

type CatalogFilter = ProductCategory | 'todos';

export function CatalogSection({ onOpenCart }: CatalogSectionProps) {
  const {
    products,
    productPhotos,
    productsLoading,
    categories,
    visibleCategories,
    hideOutOfStock,
    storeSettings,
    cart,
    customerProfile,
    addToCart,
    updateCartQty,
  } = useStore();

  const [selectedCategory, setSelectedCategory] = useState<CatalogFilter>('todos');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);

  const filterOptions = useMemo<{ id: CatalogFilter; label: string }[]>(() => {
    return [
      { id: 'todos', label: 'Todos' },
      ...visibleCategories.map((c) => ({ id: c.id, label: c.name })),
    ];
  }, [visibleCategories]);

  const effectiveSelectedCategory = useMemo<CatalogFilter>(() => {
    if (selectedCategory === 'todos') return 'todos';
    const stillVisible = visibleCategories.some((c) => c.id === selectedCategory);
    return stillVisible ? selectedCategory : 'todos';
  }, [selectedCategory, visibleCategories]);

  const visibleCategoryIds = useMemo(
    () => new Set(visibleCategories.map((c) => c.id)),
    [visibleCategories],
  );

  const selectedProduct = useMemo(
    () => (selectedProductId ? products.find((p) => p.id === selectedProductId) ?? null : null),
    [products, selectedProductId],
  );

  const visibleProducts = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return products.filter((p) => {
      if (p.vidrio || !p.active) return false;
      if (hideOutOfStock && p.stock <= 0) return false;
      // If Gerente explicitly hid a category tab, respect it unless searching by name
      if (
        !query &&
        visibleCategoryIds.size > 0 &&
        categories.some((c) => c.id === p.category) &&
        !visibleCategoryIds.has(p.category)
      ) {
        return false;
      }
      if (effectiveSelectedCategory !== 'todos' && p.category !== effectiveSelectedCategory) {
        return false;
      }
      if (query && !p.name.toLowerCase().includes(query) && !p.unit.toLowerCase().includes(query)) {
        return false;
      }
      return true;
    });
  }, [
    products,
    hideOutOfStock,
    effectiveSelectedCategory,
    searchTerm,
    categories,
    visibleCategoryIds,
  ]);

  const getCartQty = (productId: string) =>
    cart.find((c) => c.product.id === productId)?.quantity ?? 0;

  const firstName = customerProfile?.fullName?.trim().split(' ')[0];

  function handleSelectCategoryFromPromo(catId: string) {
    if (catId === 'todos' || visibleCategoryIds.has(catId)) {
      setSelectedCategory(catId);
    } else {
      setSelectedCategory('todos');
    }
    document.getElementById('catalogo-productos')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Search Bar + Swipeable Promo Carousel + Dynamic Category Tabs */}
      <section className="space-y-4 sm:space-y-5">
        <div className="space-y-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A2E17] leading-tight tracking-tight">
              {firstName ? `Hola ${firstName}, ¿qué necesitas hoy?` : 'Hola, ¿qué necesitas hoy?'}
            </h1>
            <p className="text-xs sm:text-sm text-[#3A5643] font-medium mt-1">
              <span className={storeSettings.deliveryFee <= 0 ? 'text-[#0D7A3A] font-bold' : 'font-semibold text-[#0A2E17]'}>
                {storeSettings.deliveryFee <= 0
                  ? 'Envío gratis en moto'
                  : `Envío en moto ${formatLps(storeSettings.deliveryFee)}`}
              </span>
              {storeSettings.minOrderForDelivery > 0 && (
                <>
                  <span aria-hidden="true" className="mx-1.5 text-[#0A2E17]/30">
                    ·
                  </span>
                  <span className="font-semibold text-[#0A2E17]">
                    Compra mínima {formatLps(storeSettings.minOrderForDelivery)}
                  </span>
                </>
              )}
              <span aria-hidden="true" className="mx-1.5 text-[#0A2E17]/30">
                ·
              </span>
              Entrega aprox. {storeSettings.deliveryTimeLabel}
            </p>
          </div>

          {storeSettings.catalogMessage.trim().length > 0 && (
            <div className="bg-gradient-to-r from-[#FFFBEB] to-[#FEF3C7]/75 border border-[#D97706]/30 rounded-2xl px-4 py-3 flex items-start gap-2.5 shadow-[0_4px_14px_-8px_rgba(180,83,9,0.22)]">
              <MessageSquareText
                className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-xs sm:text-sm font-semibold text-[#0A2E17] leading-snug">
                {storeSettings.catalogMessage.trim()}
              </p>
            </div>
          )}
        </div>

        <div className="relative">
          <span
            aria-hidden="true"
            className="w-8 h-8 rounded-xl bg-[#FEF3C7] text-[#0D7A3A] flex items-center justify-center absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
          >
            <Search className="w-4 h-4" />
          </span>
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Busca papel, soda, huevos, pan, snacks..."
            aria-label="Buscar producto"
            className="w-full min-h-[52px] pl-13 pr-4 py-3 bg-[#FFFDF9] border border-[#DFD7BF] rounded-2xl text-base font-medium text-[#0A2E17] placeholder:text-[#5B7061] shadow-[0_2px_10px_-4px_rgba(10,46,23,0.08)] focus:border-[#0E9F4A] focus:ring-2 focus:ring-[#0E9F4A]/15 focus:outline-none transition-all"
          />
        </div>

        {/* Swipeable Promotional Banners Carousel */}
        <PromoCarousel onSelectCategory={handleSelectCategoryFromPromo} />

        {/* Dynamic Ordered Category Tabs */}
        <div
          role="tablist"
          aria-label="Filtrar por categoría"
          className="flex items-center gap-2 overflow-x-auto pb-1.5 -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {filterOptions.map((opt) => {
            const active = effectiveSelectedCategory === opt.id;
            return (
              <button
                key={opt.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setSelectedCategory(opt.id)}
                className={`min-h-[42px] px-4 py-2 text-sm font-bold rounded-xl transition-all whitespace-nowrap shrink-0 ${
                  active
                    ? 'btn-emerald text-white'
                    : 'bg-[#FFFDF9] text-[#0A2E17] border border-[#E5DEC9] hover:border-[#0E9F4A]/50 hover:text-[#0D7A3A] shadow-[0_1px_2px_rgba(10,46,23,0.04)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Product Grid */}
      <section id="catalogo-productos" className="space-y-4 scroll-mt-20">
        <div className="flex items-baseline justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0A2E17]">
              {effectiveSelectedCategory === 'todos'
                ? 'Catálogo de Productos'
                : resolveCategoryLabel(effectiveSelectedCategory, categories)}
            </h2>
          </div>

          {(effectiveSelectedCategory !== 'todos' || searchTerm.trim() !== '') && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('todos');
                setSearchTerm('');
              }}
              className="inline-flex items-center gap-0.5 text-sm font-bold text-[#0D7A3A] hover:underline whitespace-nowrap shrink-0"
            >
              Ver todo
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {productsLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5 items-stretch">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="surface-card rounded-2xl p-3 sm:p-4 animate-pulse space-y-3 flex flex-col justify-between"
              >
                <div className="aspect-square w-full bg-[#F1EBDC] rounded-xl" />
                <div className="space-y-2">
                  <div className="h-3.5 w-3/4 bg-[#F1EBDC] rounded" />
                  <div className="h-5 w-1/2 bg-[#F1EBDC] rounded" />
                </div>
                <div className="h-11 w-full bg-[#F1EBDC] rounded-xl" />
              </div>
            ))}
          </div>
        ) : visibleProducts.length === 0 ? (
          <div className="surface-card rounded-2xl sm:rounded-3xl p-8 text-center space-y-3">
            <p className="text-base sm:text-lg font-bold text-[#0A2E17]">
              No encontramos productos con esa búsqueda.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('todos');
                setSearchTerm('');
              }}
              className="btn-emerald min-h-[46px] px-5 py-2.5 text-white text-sm font-bold rounded-xl"
            >
              Mostrar todos los productos
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5 items-stretch">
            {visibleProducts.map((product) => {
              const qtyInCart = getCartQty(product.id);
              const isOut = product.stock <= 0;
              const photoUrl = productPhotos[product.id];

              return (
                <article
                  key={product.id}
                  className={`group h-full rounded-2xl overflow-hidden flex flex-col justify-between ${
                    isOut
                      ? 'surface-card opacity-75'
                      : 'surface-card-interactive hover:-translate-y-0.5'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedProductId(product.id)}
                    aria-label={`Ver detalles y descripción de ${product.name}`}
                    className="w-full flex-1 flex flex-col text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0E9F4A]"
                  >
                    {/* Crisp 1:1 Square Photo Stage */}
                    <div className="relative aspect-square w-full shrink-0 bg-gradient-to-b from-[#FAF5E6] via-[#FFFDF9] to-[#F1FAF3] flex items-center justify-center overflow-hidden border-b border-[#0A2E17]/8">
                      {photoUrl ? (
                        <img
                          src={photoUrl}
                          alt={product.name}
                          loading="lazy"
                          decoding="async"
                          draggable={false}
                          className="w-full h-full object-cover object-center transition-transform duration-200 ease-out group-hover:scale-[1.03]"
                        />
                      ) : (
                        <ProductArtwork
                          iconKey={product.iconKey}
                          className="w-[62%] h-[62%] max-w-[132px] max-h-[132px] transition-transform duration-200 ease-out group-hover:scale-[1.05]"
                        />
                      )}
                      <span
                        aria-hidden="true"
                        className="absolute bottom-2 right-2 w-8 h-8 rounded-full bg-white/95 backdrop-blur-sm text-[#0A2E17] ring-1 ring-[#0A2E17]/12 shadow-sm flex items-center justify-center group-hover:bg-[#FDE047] transition-colors"
                      >
                        <ZoomIn className="w-4 h-4" />
                      </span>
                    </div>

                    <div className="w-full flex-1 flex flex-col justify-between px-3 pt-3 sm:px-4 sm:pt-3.5 gap-2">
                      <div className="space-y-1">
                        <p className="text-[11px] sm:text-xs text-[#4C6453] truncate">
                          {product.unit}
                          <span aria-hidden="true" className="mx-1 text-[#0A2E17]/30">
                            ·
                          </span>
                          <span
                            className={
                              isOut ? 'text-[#C81E1E] font-bold' : 'text-[#0D7A3A] font-semibold'
                            }
                          >
                            {isOut ? 'Agotado' : 'Disponible'}
                          </span>
                        </p>

                        <h3 className="text-sm sm:text-[15px] font-bold text-[#0A2E17] leading-snug line-clamp-2 min-h-[2.6rem]">
                          {product.name}
                        </h3>
                      </div>

                      <p className="font-mono text-lg sm:text-2xl font-bold text-[#0D7A3A] tabular-nums tracking-tight">
                        {formatLps(product.price)}
                      </p>
                    </div>
                  </button>

                  <div className="p-3 sm:p-4 pt-2.5">
                    {qtyInCart > 0 ? (
                      <div className="flex items-center justify-between gap-1 bg-[#ECFDF5] border border-[#0E9F4A]/30 rounded-xl p-1 shadow-[inset_0_1px_2px_rgba(10,46,23,0.04)]">
                        <button
                          type="button"
                          onClick={() => updateCartQty(product.id, -1)}
                          aria-label={`Quitar una unidad de ${product.name}`}
                          className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-lg bg-white text-[#0A2E17] border border-[#0A2E17]/10 hover:bg-[#FEF08A] transition-colors shrink-0"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="font-mono text-sm sm:text-base font-bold text-[#0A2E17] tabular-nums">
                          {qtyInCart}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(product.id, 1)}
                          disabled={qtyInCart >= product.stock}
                          aria-label={`Agregar otra unidad de ${product.name}`}
                          className="btn-emerald w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-lg text-white disabled:opacity-40 shrink-0"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isOut}
                        onClick={() => addToCart(product)}
                        className={`w-full min-h-[44px] py-2.5 px-3 text-sm sm:text-[15px] font-bold rounded-xl whitespace-nowrap ${
                          isOut
                            ? 'bg-[#ECE7DA] text-[#5B6B60] cursor-not-allowed'
                            : 'btn-emerald text-white'
                        }`}
                      >
                        {isOut ? 'Agotado' : '+ Agregar'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {cart.length > 0 && (
          <div className="hidden md:flex justify-end pt-3">
            <button
              type="button"
              onClick={onOpenCart}
              className="btn-emerald min-h-[48px] inline-flex items-center gap-2 px-6 py-3 text-white text-base font-bold rounded-xl whitespace-nowrap"
            >
              Ver mi carrito
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        )}
      </section>

      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          photoUrl={productPhotos[selectedProduct.id]}
          qtyInCart={getCartQty(selectedProduct.id)}
          onClose={() => setSelectedProductId(null)}
          onAddToCart={addToCart}
          onUpdateCartQty={updateCartQty}
          onOpenCart={onOpenCart}
        />
      )}
    </div>
  );
}
