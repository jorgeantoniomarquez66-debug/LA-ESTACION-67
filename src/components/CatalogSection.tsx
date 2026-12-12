import { useMemo, useState, type MouseEvent } from 'react';
import { ChevronRight, Cross, Flame, Minus, Plus, Tag } from 'lucide-react';
import {
  formatLps,
  resolveCategoryLabel,
  type Product,
  type ProductCategory,
} from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { ProductArtwork } from './ProductArtwork';
import { ProductDetailModal } from './ProductDetailModal';
import { PromoCarousel } from './PromoCarousel';
import type { FlyToCartPayload } from './FlyToCartLayer';

interface CatalogSectionProps {
  searchTerm: string;
  onClearSearch: () => void;
  onOpenCart: () => void;
  onProductFlyToCart?: (payload: FlyToCartPayload) => void;
}

type CatalogFilter = ProductCategory | 'todos';

export function CatalogSection({
  searchTerm,
  onClearSearch,
  onOpenCart,
  onProductFlyToCart,
}: CatalogSectionProps) {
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
    notify,
  } = useStore();

  const [selectedCategory, setSelectedCategory] = useState<CatalogFilter>('todos');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);

  const normalizeText = (value: string) =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();

  // Resolve quick-access category IDs (supports both built-in IDs and any custom Gerente-created equivalents)
  const quickButtons = useMemo(() => {
    const findId = (defaultId: string, matcher: (normName: string) => boolean) => {
      const match = visibleCategories.find(
        (c) => c.id === defaultId || matcher(normalizeText(c.name)),
      );
      return match?.id ?? defaultId;
    };

    return [
      {
        key: 'promociones' as const,
        id: findId('promociones', (n) => n.includes('promo')),
        label: 'PROMOCIONES',
        Icon: Tag,
        inactiveClass:
          'bg-[#FFFBEB] text-[#92400E] border-[#D97706]/35 hover:bg-[#FEF3C7]',
        activeClass:
          'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white border-[#B45309] shadow-sm',
      },
      {
        key: 'gas_y_agua' as const,
        id: findId('gas_y_agua', (n) => n.includes('gas') || n.includes('agua')),
        label: 'GAS Y AGUA',
        Icon: Flame,
        inactiveClass:
          'bg-[#F0F9FF] text-[#075985] border-[#0284C7]/30 hover:bg-[#E0F2FE]',
        activeClass:
          'bg-gradient-to-b from-[#0EA5E9] to-[#0284C7] text-white border-[#0369A1] shadow-sm',
      },
      {
        key: 'farmacia' as const,
        id: findId('farmacia', (n) => n.includes('farmac') || n.includes('medicin')),
        label: 'FARMACIA',
        Icon: Cross,
        inactiveClass:
          'bg-[#FEF2F2] text-[#991B1B] border-[#DC2626]/25 hover:bg-[#FEE2E2]',
        activeClass:
          'bg-gradient-to-b from-[#DC2626] to-[#B91C1C] text-white border-[#991B1B] shadow-sm',
      },
    ];
  }, [visibleCategories]);

  const quickButtonIds = useMemo(
    () => new Set(quickButtons.map((b) => b.id)),
    [quickButtons],
  );

  const filterOptions = useMemo<{ id: CatalogFilter; label: string }[]>(() => {
    return [
      { id: 'todos', label: 'Todos' },
      ...visibleCategories
        .filter((c) => !quickButtonIds.has(c.id))
        .map((c) => ({ id: c.id, label: c.name })),
    ];
  }, [visibleCategories, quickButtonIds]);

  const effectiveSelectedCategory = useMemo<CatalogFilter>(() => {
    if (selectedCategory === 'todos') return 'todos';
    if (quickButtonIds.has(selectedCategory)) return selectedCategory;
    const stillVisible = visibleCategories.some((c) => c.id === selectedCategory);
    return stillVisible ? selectedCategory : 'todos';
  }, [selectedCategory, visibleCategories, quickButtonIds]);

  const activeQuickButton = useMemo(
    () => quickButtons.find((b) => b.id === effectiveSelectedCategory) ?? null,
    [quickButtons, effectiveSelectedCategory],
  );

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
      if (
        !query &&
        visibleCategoryIds.size > 0 &&
        categories.some((c) => c.id === p.category) &&
        !visibleCategoryIds.has(p.category)
      ) {
        return false;
      }
      if (effectiveSelectedCategory !== 'todos') {
        if (activeQuickButton?.key === 'gas_y_agua') {
          const normName = normalizeText(p.name);
          const matchesGasAgua =
            p.category === effectiveSelectedCategory ||
            normName.includes('gas') ||
            normName.includes('chimbo') ||
            normName.includes('agua') ||
            normName.includes('botellon');
          if (!matchesGasAgua) return false;
        } else if (activeQuickButton?.key === 'farmacia') {
          const normName = normalizeText(p.name);
          const matchesFarmacia =
            p.category === effectiveSelectedCategory ||
            normName.includes('acetaminofen') ||
            normName.includes('ibuprofeno') ||
            normName.includes('panadol') ||
            normName.includes('alka') ||
            normName.includes('vitamina') ||
            normName.includes('curita') ||
            normName.includes('alcohol') ||
            normName.includes('suero') ||
            normName.includes('pastilla') ||
            normName.includes('jarabe');
          if (!matchesFarmacia) return false;
        } else if (p.category !== effectiveSelectedCategory) {
          return false;
        }
      }
      if (
        query &&
        !p.name.toLowerCase().includes(query) &&
        !p.unit.toLowerCase().includes(query) &&
        !p.barcode.toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });
  }, [
    products,
    hideOutOfStock,
    effectiveSelectedCategory,
    activeQuickButton,
    searchTerm,
    categories,
    visibleCategoryIds,
  ]);

  const getCartQty = (productId: string) =>
    cart.find((c) => c.product.id === productId)?.quantity ?? 0;

  function launchCardFlight(product: Product, event: MouseEvent<HTMLButtonElement>) {
    if (!onProductFlyToCart) return;
    const article = event.currentTarget.closest('article');
    const mediaEl = article?.querySelector('[data-product-media]') ?? event.currentTarget;
    const rect = mediaEl.getBoundingClientRect();
    onProductFlyToCart({
      photoUrl: productPhotos[product.id],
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

  function handleQuickAdd(product: Product, event: MouseEvent<HTMLButtonElement>) {
    if (product.stock <= 0) return;
    launchCardFlight(product, event);
    addToCart(product);
  }

  function handleQuickIncrement(product: Product, event: MouseEvent<HTMLButtonElement>) {
    const qty = getCartQty(product.id);
    if (qty >= product.stock) return;
    launchCardFlight(product, event);
    updateCartQty(product.id, 1);
    notify('success', `Agregado · ${product.name}`, undefined, {
      durationMs: 1000,
      compact: true,
      replaceKey: 'cart-add',
    });
  }

  const firstName = customerProfile?.fullName?.trim().split(' ')[0];
  const hasActiveFilter = effectiveSelectedCategory !== 'todos' || searchTerm.trim() !== '';

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Compact Greeting + Category Tabs (No promo carousel or fixed search bar) */}
      <section className="space-y-2.5 sm:space-y-3">
        <div className="flex items-end justify-between gap-2 pl-0.5 pr-14">
          <div className="min-w-0">
            <h1 className="font-display text-lg sm:text-2xl font-bold text-[#0A2E17] leading-tight tracking-tight truncate">
              {firstName ? `Hola ${firstName}, ¿qué necesitas hoy?` : 'Hola, ¿qué necesitas hoy?'}
            </h1>
            <p className="text-[11px] sm:text-xs text-[#3A5643] font-medium mt-0.5 truncate">
              <span
                className={
                  storeSettings.deliveryFee <= 0
                    ? 'text-[#0D7A3A] font-bold'
                    : 'font-semibold text-[#0A2E17]'
                }
              >
                {storeSettings.deliveryFee <= 0
                  ? 'Envío gratis'
                  : `Envío ${formatLps(storeSettings.deliveryFee)}`}
              </span>
              {storeSettings.minOrderForDelivery > 0 && (
                <>
                  <span aria-hidden="true" className="mx-1 text-[#0A2E17]/30">
                    ·
                  </span>
                  <span className="font-semibold text-[#0A2E17]">
                    Mín. {formatLps(storeSettings.minOrderForDelivery)}
                  </span>
                </>
              )}
              <span aria-hidden="true" className="mx-1 text-[#0A2E17]/30">
                ·
              </span>
              {storeSettings.deliveryTimeLabel}
            </p>
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('todos');
                onClearSearch();
              }}
              className="inline-flex items-center gap-0.5 text-xs sm:text-sm font-bold text-[#0D7A3A] hover:underline whitespace-nowrap shrink-0 pb-0.5"
            >
              Ver todo
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* 3 Quick-Access Buttons: PROMOCIONES, GAS Y AGUA, FARMACIA */}
        <div
          role="group"
          aria-label="Accesos rápidos de tienda"
          className="grid grid-cols-3 gap-1.5 sm:gap-2.5"
        >
          {quickButtons.map((btn) => {
            const isActive = effectiveSelectedCategory === btn.id;
            const Icon = btn.Icon;
            return (
              <button
                key={btn.key}
                type="button"
                aria-pressed={isActive}
                onClick={() =>
                  setSelectedCategory((prev) => (prev === btn.id ? 'todos' : btn.id))
                }
                className={`min-h-[42px] sm:min-h-[46px] px-1.5 sm:px-3 py-2 rounded-xl border text-[10.5px] sm:text-xs font-extrabold tracking-tight inline-flex items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap transition-all active:scale-[0.98] ${
                  isActive ? btn.activeClass : btn.inactiveClass
                }`}
              >
                <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{btn.label}</span>
              </button>
            );
          })}
        </div>

        {/* Dynamic Ordered Category Tabs */}
        <div
          role="tablist"
          aria-label="Filtrar por categoría"
          className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
                className={`min-h-[34px] sm:min-h-[40px] px-3 sm:px-4 py-1.5 text-xs sm:text-sm font-bold rounded-xl transition-all whitespace-nowrap shrink-0 ${
                  active
                    ? 'btn-emerald text-white'
                    : 'bg-[#FFFDF9] text-[#0A2E17] border border-[#E5DEC9] hover:border-[#0E9F4A]/50 hover:text-[#0D7A3A]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Promotions Showcase when PROMOCIONES button is tapped */}
      {activeQuickButton?.key === 'promociones' && (
        <PromoCarousel
          onSelectCategory={(categoryId) => {
            setSelectedCategory(categoryId || 'todos');
          }}
        />
      )}

      {/* Compact 3x3 Product Grid (9 products visible on mobile screen) */}
      <section
        id="catalogo-productos"
        aria-label={
          effectiveSelectedCategory === 'todos'
            ? 'Catálogo de Productos'
            : resolveCategoryLabel(effectiveSelectedCategory, categories)
        }
        className="space-y-3 scroll-mt-20"
      >
        {productsLoading ? (
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-3.5 lg:gap-4 items-stretch">
            {Array.from({ length: 9 }).map((_, idx) => (
              <div
                key={idx}
                className="surface-card rounded-xl sm:rounded-2xl p-2 sm:p-3 animate-pulse space-y-2 flex flex-col justify-between"
              >
                <div className="aspect-square w-full bg-[#F1EBDC] rounded-lg sm:rounded-xl" />
                <div className="h-3 w-4/5 bg-[#F1EBDC] rounded" />
                <div className="flex items-center justify-between gap-1">
                  <div className="h-4 w-12 bg-[#F1EBDC] rounded" />
                  <div className="w-7 h-7 bg-[#F1EBDC] rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        ) : visibleProducts.length === 0 ? (
          <div className="surface-card rounded-2xl sm:rounded-3xl p-8 text-center space-y-3">
            <p className="text-base sm:text-lg font-bold text-[#0A2E17]">
              {activeQuickButton?.key === 'promociones'
                ? 'Explora las promociones activas arriba o vuelve al catálogo completo.'
                : activeQuickButton
                  ? `Pronto agregaremos productos en ${activeQuickButton.label}.`
                  : 'No encontramos productos con esa búsqueda.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('todos');
                onClearSearch();
              }}
              className="btn-emerald min-h-[44px] px-5 py-2.5 text-white text-sm font-bold rounded-xl"
            >
              Mostrar todos los productos
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-3.5 lg:gap-4 items-stretch">
            {visibleProducts.map((product) => {
              const qtyInCart = getCartQty(product.id);
              const isOut = product.stock <= 0;
              const photoUrl = productPhotos[product.id];

              return (
                <article
                  key={product.id}
                  className={`group h-full rounded-xl sm:rounded-2xl overflow-hidden flex flex-col justify-between ${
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
                    <div
                      data-product-media
                      className="relative aspect-square w-full shrink-0 bg-gradient-to-b from-[#FAF5E6] via-[#FFFDF9] to-[#F1FAF3] flex items-center justify-center overflow-hidden border-b border-[#0A2E17]/8"
                    >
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
                          className="w-[66%] h-[66%] max-w-[110px] max-h-[110px] transition-transform duration-200 ease-out group-hover:scale-[1.05]"
                        />
                      )}
                      {isOut && (
                        <span className="absolute inset-x-0 bottom-0 bg-[#0A2E17]/75 text-white text-[10px] font-bold text-center py-0.5">
                          Agotado
                        </span>
                      )}
                    </div>

                    {/* Compact Title */}
                    <div className="w-full px-1.5 pt-1.5 pb-1 sm:px-3 sm:pt-2.5 sm:pb-1">
                      <h3 className="text-[11px] sm:text-xs md:text-sm font-bold text-[#0A2E17] leading-tight line-clamp-2 min-h-[2.4em]">
                        {product.name}
                      </h3>
                    </div>
                  </button>

                  {/* Compact Price + '+' Button Row (fixed height prevents layout jump) */}
                  <div className="px-1.5 pb-1.5 sm:px-3 sm:pb-3 pt-0.5">
                    {qtyInCart > 0 ? (
                      <div className="h-7 sm:h-9 flex items-center justify-between gap-1 bg-[#ECFDF5] border border-[#0E9F4A]/35 rounded-lg sm:rounded-xl px-0.5 sm:px-1">
                        <button
                          type="button"
                          onClick={() => updateCartQty(product.id, -1)}
                          aria-label={`Quitar una unidad de ${product.name}`}
                          className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded-md sm:rounded-lg bg-white text-[#0A2E17] border border-[#0A2E17]/12 hover:bg-[#FEF08A] transition-colors shrink-0"
                        >
                          <Minus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        </button>
                        <span className="font-mono text-xs sm:text-sm font-bold text-[#0A2E17] tabular-nums">
                          {qtyInCart}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => handleQuickIncrement(product, e)}
                          disabled={qtyInCart >= product.stock}
                          aria-label={`Agregar otra unidad de ${product.name}`}
                          className="btn-emerald w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded-md sm:rounded-lg text-white disabled:opacity-40 shrink-0"
                        >
                          <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="h-7 sm:h-9 flex items-center justify-between gap-1">
                        <p className="font-mono text-[11px] sm:text-sm md:text-[15px] font-bold text-[#0D7A3A] tabular-nums tracking-tight leading-none truncate">
                          {formatLps(product.price)}
                        </p>
                        <button
                          type="button"
                          disabled={isOut}
                          onClick={(e) => handleQuickAdd(product, e)}
                          aria-label={`Agregar ${product.name} al carrito`}
                          className={`w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center rounded-lg sm:rounded-xl shrink-0 ${
                            isOut
                              ? 'bg-[#ECE7DA] text-[#5B6B60] cursor-not-allowed'
                              : 'btn-emerald text-white'
                          }`}
                        >
                          <Plus className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {cart.length > 0 && (
          <div className="hidden md:flex justify-end pt-2">
            <button
              type="button"
              onClick={onOpenCart}
              className="btn-emerald min-h-[46px] inline-flex items-center gap-2 px-6 py-2.5 text-white text-sm font-bold rounded-xl whitespace-nowrap"
            >
              Ver mi carrito
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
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
          onProductFlyToCart={onProductFlyToCart}
        />
      )}
    </div>
  );
}
