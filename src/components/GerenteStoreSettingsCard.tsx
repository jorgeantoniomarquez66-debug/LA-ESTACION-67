import { useEffect, useState, type FormEvent } from 'react';
import { Bike, Clock, MessageSquareText, Save, ShoppingBag } from 'lucide-react';
import { formatDeliveryFee, formatLps } from '../data/catalog';
import { useStore } from '../context/StoreContext';

export function GerenteStoreSettingsCard() {
  const { storeSettings, updateStoreSettings } = useStore();

  const [deliveryFee, setDeliveryFee] = useState(String(storeSettings.deliveryFee));
  const [minOrderForDelivery, setMinOrderForDelivery] = useState(
    String(storeSettings.minOrderForDelivery),
  );
  const [deliveryTimeLabel, setDeliveryTimeLabel] = useState(storeSettings.deliveryTimeLabel);
  const [catalogMessage, setCatalogMessage] = useState(storeSettings.catalogMessage);
  const [cartMessage, setCartMessage] = useState(storeSettings.cartMessage);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDeliveryFee(String(storeSettings.deliveryFee));
    setMinOrderForDelivery(String(storeSettings.minOrderForDelivery));
    setDeliveryTimeLabel(storeSettings.deliveryTimeLabel);
    setCatalogMessage(storeSettings.catalogMessage);
    setCartMessage(storeSettings.cartMessage);
  }, [
    storeSettings.deliveryFee,
    storeSettings.minOrderForDelivery,
    storeSettings.deliveryTimeLabel,
    storeSettings.catalogMessage,
    storeSettings.cartMessage,
  ]);

  const parsedFee = Math.max(0, Math.min(500, Math.round((Number(deliveryFee) || 0) * 100) / 100));
  const parsedMinOrder = Math.max(
    0,
    Math.min(10000, Math.round((Number(minOrderForDelivery) || 0) * 100) / 100),
  );
  const isFreeDelivery = parsedFee <= 0;
  const trimmedTime = deliveryTimeLabel.trim() || '25–35 min';
  const trimmedCatalogMsg = catalogMessage.trim();
  const trimmedCartMsg = cartMessage.trim();

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      await updateStoreSettings({
        deliveryFee: parsedFee,
        minOrderForDelivery: parsedMinOrder,
        deliveryTimeLabel: trimmedTime,
        catalogMessage: trimmedCatalogMsg,
        cartMessage: trimmedCartMsg,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="surface-card rounded-3xl overflow-hidden">
      <div className="bg-gradient-to-r from-[#08351A] via-[#0D6B33] to-[#0E9F4A] text-white px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#FDE047]/35">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FDE047] text-[#0A2E17] flex items-center justify-center shrink-0 shadow-xs">
            <Bike className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold leading-tight">
              Envío en Moto, Mínimo de Compra y Mensajes
            </h2>
            <p className="text-xs text-[#FEF08A]">
              Define el costo del envío, el monto mínimo para enviar, el tiempo de entrega y los
              avisos para clientes.
            </p>
          </div>
        </div>

        <span className="font-mono text-xs font-bold px-3 py-1.5 rounded-xl bg-white/12 ring-1 ring-[#FDE047]/35 text-[#FDE047] tabular-nums">
          {formatDeliveryFee(parsedFee)} ·{' '}
          {parsedMinOrder > 0 ? `Mín. ${formatLps(parsedMinOrder)}` : 'Sin mínimo'} · {trimmedTime}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5">
        {/* Delivery Price + Minimum Order + Estimated Time */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="store-delivery-fee"
              className="flex items-center gap-1.5 text-xs font-bold text-[#0A2E17]"
            >
              <Bike className="w-4 h-4 text-[#0D7A3A]" aria-hidden="true" />
              Precio del envío en moto (Lps)
            </label>
            <input
              id="store-delivery-fee"
              type="number"
              min={0}
              max={500}
              step="1"
              required
              value={deliveryFee}
              onChange={(e) => setDeliveryFee(e.target.value)}
              className="w-full min-h-[46px] px-3.5 py-2.5 bg-white border-2 border-[#D8D1BA] rounded-xl font-mono text-base font-bold text-[#0A2E17] tabular-nums focus:border-[#0D7A3A] focus:outline-none"
            />
            <p
              className={`text-xs font-semibold ${
                isFreeDelivery ? 'text-[#0D7A3A]' : 'text-[#355340]'
              }`}
            >
              {isFreeDelivery
                ? 'En 0 Lps se mostrará "Envío gratis" a tus clientes.'
                : `Los clientes verán: Envío ${formatDeliveryFee(parsedFee)}. Pon 0 para Envío gratis.`}
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="store-min-order"
              className="flex items-center gap-1.5 text-xs font-bold text-[#0A2E17]"
            >
              <ShoppingBag className="w-4 h-4 text-[#C81E1E]" aria-hidden="true" />
              Compra mínima para envío (Lps)
            </label>
            <input
              id="store-min-order"
              type="number"
              min={0}
              max={10000}
              step="1"
              required
              value={minOrderForDelivery}
              onChange={(e) => setMinOrderForDelivery(e.target.value)}
              className="w-full min-h-[46px] px-3.5 py-2.5 bg-white border-2 border-[#D8D1BA] rounded-xl font-mono text-base font-bold text-[#0A2E17] tabular-nums focus:border-[#0D7A3A] focus:outline-none"
            />
            <p className="text-xs text-[#355340]">
              {parsedMinOrder > 0
                ? `El carrito exigirá al menos ${formatLps(parsedMinOrder)} en productos para confirmar envío.`
                : 'En 0 Lps no se exige monto mínimo de compra.'}
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="store-delivery-time"
              className="flex items-center gap-1.5 text-xs font-bold text-[#0A2E17]"
            >
              <Clock className="w-4 h-4 text-[#0D7A3A]" aria-hidden="true" />
              Tiempo estimado de entrega
            </label>
            <input
              id="store-delivery-time"
              type="text"
              required
              maxLength={50}
              value={deliveryTimeLabel}
              onChange={(e) => setDeliveryTimeLabel(e.target.value)}
              placeholder="Ej. 25–35 min"
              className="w-full min-h-[46px] px-3.5 py-2.5 bg-white border-2 border-[#D8D1BA] rounded-xl text-base font-semibold text-[#0A2E17] focus:border-[#0D7A3A] focus:outline-none"
            />
            <p className="text-xs text-[#355340]">
              Se muestra en catálogo, carrito y comprobante de pedido.
            </p>
          </div>
        </div>

        {/* Custom Storefront Messages */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1 border-t border-[#ECE6D4]">
          <div className="space-y-1.5 pt-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="store-catalog-message"
                className="flex items-center gap-1.5 text-xs font-bold text-[#0A2E17]"
              >
                <MessageSquareText className="w-4 h-4 text-[#0D7A3A]" aria-hidden="true" />
                Mensaje visible en el Catálogo
              </label>
              <span className="font-mono text-[11px] text-[#5B6B60] tabular-nums">
                {catalogMessage.length}/160
              </span>
            </div>
            <input
              id="store-catalog-message"
              type="text"
              maxLength={160}
              value={catalogMessage}
              onChange={(e) => setCatalogMessage(e.target.value)}
              placeholder="Ej. Envíos rápidos a todo Barrio Naco · Productos frescos todos los días"
              className="w-full min-h-[46px] px-3.5 py-2.5 bg-white border-2 border-[#D8D1BA] rounded-xl text-sm text-[#0A2E17] focus:border-[#0D7A3A] focus:outline-none"
            />
            <p className="text-xs text-[#355340]">
              Aparece en la parte superior del catálogo. Déjalo vacío si prefieres ocultarlo.
            </p>
          </div>

          <div className="space-y-1.5 pt-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="store-cart-message"
                className="flex items-center gap-1.5 text-xs font-bold text-[#0A2E17]"
              >
                <MessageSquareText className="w-4 h-4 text-[#C81E1E]" aria-hidden="true" />
                Mensaje visible dentro del Carrito
              </label>
              <span className="font-mono text-[11px] text-[#5B6B60] tabular-nums">
                {cartMessage.length}/160
              </span>
            </div>
            <input
              id="store-cart-message"
              type="text"
              maxLength={160}
              value={cartMessage}
              onChange={(e) => setCartMessage(e.target.value)}
              placeholder="Ej. ¡Gracias por tu compra! Pago en efectivo al recibir tu pedido."
              className="w-full min-h-[46px] px-3.5 py-2.5 bg-white border-2 border-[#D8D1BA] rounded-xl text-sm text-[#0A2E17] focus:border-[#0D7A3A] focus:outline-none"
            />
            <p className="text-xs text-[#355340]">
              Reemplaza el antiguo aviso del carrito. Déjalo vacío si no deseas mostrar mensaje.
            </p>
          </div>
        </div>

        {/* Compact Live Preview */}
        <div className="bg-[#FBF9F3] border border-[#DED7BF] rounded-xl p-4 space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#355340]">
            Vista previa para clientes
          </p>
          <p className="text-sm font-semibold text-[#0A2E17]">
            <span className={isFreeDelivery ? 'text-[#0D7A3A] font-bold' : ''}>
              {isFreeDelivery
                ? 'Envío gratis en moto'
                : `Envío en moto ${formatDeliveryFee(parsedFee)}`}
            </span>
            {parsedMinOrder > 0 && ` · Compra mínima ${formatLps(parsedMinOrder)}`}
            {' · '}Entrega aprox. {trimmedTime}
          </p>
          {trimmedCatalogMsg && (
            <p className="text-xs text-[#0A2E17] bg-[#FEF3C7] border border-[#D97706]/30 rounded-lg px-3 py-2">
              <strong>Catálogo:</strong> {trimmedCatalogMsg}
            </p>
          )}
          {trimmedCartMsg && (
            <p className="text-xs text-[#0A2E17] bg-[#DCFCE7] border border-[#0D7A3A]/25 rounded-lg px-3 py-2">
              <strong>Carrito:</strong> {trimmedCartMsg}
            </p>
          )}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="btn-emerald min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-2.5 text-white text-sm font-bold rounded-xl disabled:opacity-50 whitespace-nowrap"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            {saving ? 'Guardando cambios...' : 'Guardar envíos y mensajes'}
          </button>
        </div>
      </form>
    </section>
  );
}
