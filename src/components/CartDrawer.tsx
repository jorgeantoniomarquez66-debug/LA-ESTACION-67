import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Bike,
  MessageSquareText,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { formatDeliveryFee, formatLps, type DeliveryOrder } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { ProductArtwork } from './ProductArtwork';
import { OrderConfirmedView } from './OrderConfirmedView';

interface CartDrawerProps {
  onGoToCatalog: () => void;
  onOpenRegistration?: () => void;
  onTrackOrders?: () => void;
}

export function CartDrawer({
  onGoToCatalog,
  onOpenRegistration,
  onTrackOrders,
}: CartDrawerProps) {
  const {
    user,
    activeCustomerUid,
    authBusy,
    customerProfile,
    productPhotos,
    storeSettings,
    cart,
    cartSubtotal,
    cartDeliveryFee,
    cartTotal,
    updateCartQty,
    removeFromCart,
    placeCatalogOrder,
  } = useStore();

  const [customerName, setCustomerName] = useState(
    customerProfile?.fullName || user?.displayName || '',
  );
  const [address, setAddress] = useState(customerProfile?.address || '');
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<DeliveryOrder | null>(null);

  useEffect(() => {
    if (customerProfile) {
      setCustomerName((prev) => prev || customerProfile.fullName);
      setAddress((prev) =>
        prev ||
        (customerProfile.reference
          ? `${customerProfile.address} (${customerProfile.reference})`
          : customerProfile.address),
      );
    } else if (user?.displayName) {
      setCustomerName((prev) => prev || user.displayName || '');
    }
  }, [customerProfile, user]);

  async function handleConfirm(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const created = await placeCatalogOrder(
        customerName || customerProfile?.fullName || user?.displayName || 'Cliente',
        address || customerProfile?.address || '',
      );
      if (created) {
        setReceipt(created);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } finally {
      setSubmitting(false);
    }
  }

  const trimmedCartMessage = storeSettings.cartMessage.trim();
  const isFreeDelivery = cartDeliveryFee <= 0;
  const minOrderForDelivery = storeSettings.minOrderForDelivery;
  const remainingForMinOrder =
    minOrderForDelivery > 0 ? Math.max(0, minOrderForDelivery - cartSubtotal) : 0;
  const meetsMinOrder = remainingForMinOrder <= 0;
  const minOrderProgressPct =
    minOrderForDelivery > 0
      ? Math.min(100, Math.round((cartSubtotal / minOrderForDelivery) * 100))
      : 100;

  return (
    <div className="w-full max-w-3xl mx-auto space-y-5 pb-4">
      {/* Refined Deep-Emerald Inline Cart Header (bottom tabs stay visible) */}
      <section className="relative overflow-hidden bg-gradient-to-r from-[#08351A] via-[#0D6B33] to-[#0E9F4A] text-white rounded-3xl px-5 py-5 sm:px-6 flex items-center justify-between gap-3 shadow-[0_14px_32px_-14px_rgba(6,36,18,0.45)] ring-1 ring-[#FDE047]/30">
        <div className="min-w-0">
          <h1 className="font-display text-2xl sm:text-3xl font-bold leading-tight">
            {receipt ? 'Pedido Confirmado' : 'Tu Carrito'}
          </h1>
          <p className="text-xs sm:text-sm text-[#FEF08A] font-medium mt-1 inline-flex items-center gap-1.5 flex-wrap">
            <Bike className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {storeSettings.deliveryFee <= 0
                ? 'Envío gratis en moto'
                : `Envío en moto ${formatLps(storeSettings.deliveryFee)}`}
              {minOrderForDelivery > 0 && ` · Mínimo ${formatLps(minOrderForDelivery)}`}
              {' · '}Entrega aprox. {storeSettings.deliveryTimeLabel}
            </span>
          </p>
        </div>

        <div className="w-12 h-12 rounded-2xl bg-white/12 ring-1 ring-[#FDE047]/40 text-[#FDE047] flex items-center justify-center shrink-0">
          <ShoppingCart className="w-6 h-6" aria-hidden="true" />
        </div>

        <div
          aria-hidden="true"
          className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#FDE047] via-[#FACC15]/50 to-transparent"
        />
      </section>

      {receipt ? (
        <OrderConfirmedView
          order={receipt}
          onTrackOrders={() => {
            setReceipt(null);
            onTrackOrders?.();
          }}
          onContinueShopping={() => {
            setReceipt(null);
            onGoToCatalog();
          }}
        />
      ) : cart.length === 0 ? (
        <section className="surface-card py-12 text-center space-y-4 rounded-3xl p-6">
          {trimmedCartMessage && (
            <div className="bg-gradient-to-r from-[#FFFBEB] to-[#FEF3C7]/75 border border-[#D97706]/30 rounded-2xl px-4 py-3 text-left flex items-start gap-2.5">
              <MessageSquareText
                className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold text-[#0A2E17] leading-snug">
                {trimmedCartMessage}
              </p>
            </div>
          )}

          <p className="font-display text-xl font-bold text-[#0A2E17]">
            Todavía no agregas productos
          </p>
          <p className="text-sm sm:text-base text-[#3A5643]">
            Toca el botón verde <strong>+ Agregar</strong> en cualquier producto del catálogo.
          </p>
          <button
            type="button"
            onClick={onGoToCatalog}
            className="btn-emerald min-h-[50px] px-6 py-3 text-white text-base font-bold rounded-xl"
          >
            Ver productos
          </button>
        </section>
      ) : (
        <>
          {/* Gerente's Custom Storefront Message for Cart */}
          {trimmedCartMessage && (
            <section className="bg-gradient-to-r from-[#FFFBEB] to-[#FEF3C7]/80 border border-[#D97706]/30 rounded-2xl p-4 flex items-start gap-2.5 shadow-[0_6px_18px_-10px_rgba(180,83,9,0.22)]">
              <MessageSquareText
                className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold text-[#0A2E17] leading-snug">{trimmedCartMessage}</p>
            </section>
          )}

          {/* Step 1: Review items with tactile buttons */}
          <section className="surface-card rounded-3xl p-5 space-y-2">
            <p className="text-xs font-bold text-[#0D7A3A]">Paso 1 · Tus productos</p>
            <ul className="divide-y divide-[#EFEAD8]">
              {cart.map(({ product, quantity }) => (
                <li
                  key={product.id}
                  className="py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-b from-[#FAF5E6] to-[#F1FAF3] ring-1 ring-[#0A2E17]/10 flex items-center justify-center overflow-hidden shrink-0">
                      <ProductArtwork
                        iconKey={product.iconKey}
                        photoUrl={productPhotos[product.id]}
                        alt={product.name}
                        className={productPhotos[product.id] ? 'w-14 h-14' : 'w-11 h-11'}
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-sm sm:text-base font-bold text-[#0A2E17] truncate">
                        {product.name}
                      </p>
                      <p className="font-mono text-sm font-bold text-[#0D7A3A] tabular-nums">
                        {formatLps(product.price)} c/u
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 ml-auto shrink-0">
                    <button
                      type="button"
                      onClick={() => updateCartQty(product.id, -1)}
                      aria-label={`Restar ${product.name}`}
                      className="w-10 h-10 rounded-xl border border-[#DFD7BF] bg-white flex items-center justify-center hover:bg-[#FEF08A] transition-colors"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-7 text-center font-mono text-base font-bold tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(product.id, 1)}
                      disabled={quantity >= product.stock}
                      aria-label={`Sumar ${product.name}`}
                      className="btn-emerald w-10 h-10 rounded-xl text-white flex items-center justify-center disabled:opacity-40"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFromCart(product.id)}
                      aria-label={`Eliminar ${product.name}`}
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-[#5B6B60] hover:bg-[#FEF2F2] hover:text-[#C81E1E] transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/* Step 2: Delivery inputs */}
          <form
            id="checkout-form"
            onSubmit={handleConfirm}
            className="surface-card rounded-3xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#0D7A3A]">Paso 2 · ¿A dónde lo llevamos?</p>
              {customerProfile ? (
                <span className="text-xs font-semibold text-[#0D7A3A]">
                  Datos de tu registro cargados
                </span>
              ) : (
                onOpenRegistration && (
                  <button
                    type="button"
                    onClick={onOpenRegistration}
                    className="text-xs font-bold text-[#C81E1E] underline hover:text-[#991B1B]"
                  >
                    Registrar mi dirección
                  </button>
                )
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="cart-name" className="block text-sm font-bold text-[#0A2E17]">
                ¿Cuál es tu nombre?
              </label>
              <input
                id="cart-name"
                type="text"
                maxLength={80}
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Ej. Doña María López"
                className="w-full min-h-[50px] px-4 py-3 bg-white border border-[#DFD7BF] rounded-xl text-base text-[#0A2E17] focus:border-[#0E9F4A] focus:ring-2 focus:ring-[#0E9F4A]/15 focus:outline-none transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="cart-dir" className="block text-sm font-bold text-[#0A2E17]">
                Barrio, Colonia o punto de entrega
              </label>
              <input
                id="cart-dir"
                type="text"
                maxLength={160}
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Ej. Barrio Naco, frente a la escuela"
                className="w-full min-h-[50px] px-4 py-3 bg-white border border-[#DFD7BF] rounded-xl text-base text-[#0A2E17] focus:border-[#0E9F4A] focus:ring-2 focus:ring-[#0E9F4A]/15 focus:outline-none transition-all"
              />
            </div>
          </form>

          {/* Price Summary + Confirm Order CTA */}
          <section className="surface-card rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="space-y-2 text-base">
              <div className="flex justify-between text-[#3A5643]">
                <span>Productos</span>
                <span className="font-mono font-semibold tabular-nums text-[#0A2E17]">
                  {formatLps(cartSubtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#3A5643]">
                <span>Envío en moto ({storeSettings.deliveryTimeLabel})</span>
                <span
                  className={`font-mono tabular-nums ${
                    isFreeDelivery ? 'font-bold text-[#0D7A3A]' : 'font-semibold text-[#0A2E17]'
                  }`}
                >
                  {formatDeliveryFee(cartDeliveryFee)}
                </span>
              </div>
            </div>

            <div className="bg-gradient-to-r from-[#08351A] to-[#0D7A3A] text-white rounded-2xl px-4 py-3.5 flex justify-between items-center font-bold text-lg shadow-sm ring-1 ring-[#FDE047]/30">
              <span>Total a pagar</span>
              <span className="font-mono text-xl text-[#FDE047] tabular-nums">
                {formatLps(cartTotal)}
              </span>
            </div>

            {!meetsMinOrder && minOrderForDelivery > 0 && (
              <div className="bg-[#FEF3C7] border border-[#D97706]/40 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-start gap-2.5">
                  <AlertCircle
                    className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="space-y-0.5">
                    <p className="text-sm font-bold text-[#0A2E17]">
                      Compra mínima para envío: {formatLps(minOrderForDelivery)}
                    </p>
                    <p className="text-xs text-[#78350F] leading-snug">
                      Te faltan{' '}
                      <strong className="font-mono">{formatLps(remainingForMinOrder)}</strong> en
                      productos para activar el envío a domicilio.
                    </p>
                  </div>
                </div>

                <div className="w-full h-2.5 rounded-full bg-white/90 overflow-hidden border border-[#D97706]/25">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#0D7A3A] to-[#16A34A] transition-all duration-300"
                    style={{ width: `${minOrderProgressPct}%` }}
                  />
                </div>

                <button
                  type="button"
                  onClick={onGoToCatalog}
                  className="text-xs font-bold text-[#0D7A3A] underline hover:text-[#08351A]"
                >
                  + Seguir agregando productos del catálogo
                </button>
              </div>
            )}

            <button
              type="submit"
              form="checkout-form"
              disabled={submitting || authBusy || !meetsMinOrder}
              className="btn-gold w-full min-h-[54px] py-3.5 px-4 text-[#0A2E17] text-base font-bold rounded-2xl disabled:opacity-50 whitespace-nowrap"
            >
              {submitting
                ? 'Enviando tu pedido...'
                : !meetsMinOrder
                  ? `Agrega ${formatLps(remainingForMinOrder)} más para envío`
                  : activeCustomerUid || user
                    ? 'Confirmar mi pedido'
                    : 'Entrar con Google y confirmar'}
            </button>
          </section>
        </>
      )}
    </div>
  );
}
