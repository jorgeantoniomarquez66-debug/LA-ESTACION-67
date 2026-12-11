import { Bike, CheckCircle2, MapPin, Navigation, ShoppingBag } from 'lucide-react';
import { formatDeliveryFee, formatLps, type DeliveryOrder } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { ProductArtwork } from './ProductArtwork';

interface OrderConfirmedViewProps {
  order: DeliveryOrder;
  onTrackOrders: () => void;
  onContinueShopping: () => void;
}

export function OrderConfirmedView({
  order,
  onTrackOrders,
  onContinueShopping,
}: OrderConfirmedViewProps) {
  const { products, customerProfile, storeSettings } = useStore();

  const itemizedRows =
    order.orderType === 'catalogo' && order.itemIds.length > 0
      ? order.itemIds.map((id, idx) => {
          const prod = products.find((p) => p.id === id);
          const qty = order.itemQuantities[idx] ?? 1;
          const unitPrice = prod?.price ?? 0;
          return {
            id: `${id}-${idx}`,
            name: prod ? `${prod.name}` : id,
            unit: prod?.unit ?? 'Unidad',
            qty,
            lineTotal: unitPrice * qty,
            iconKey: prod?.iconKey ?? ('generico' as const),
          };
        })
      : [
          {
            id: order.id,
            name: order.itemsSummary,
            unit: 'Pedido especial',
            qty: order.itemCount,
            lineTotal: order.subtotal,
            iconKey: 'soda' as const,
          },
        ];

  return (
    <div className="rounded-3xl overflow-hidden bg-gradient-to-b from-[#08351A] via-[#0D7A3A] to-[#E7F5EC] ring-1 ring-[#0D7A3A]/25 shadow-[0_20px_44px_-16px_rgba(6,36,18,0.35)]">
      {/* Top Emerald Header + Crisp Gold Confirmation Banner */}
      <div className="px-5 pt-5 pb-4 space-y-4">
        <div className="flex items-center justify-between text-white">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-[#FDE047] text-[#0A2E17] flex items-center justify-center shrink-0 shadow-xs">
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight">
              La Estación <span className="text-[#FDE047]">67</span>
            </span>
          </div>
          <span className="font-mono text-xs font-bold text-[#FEF08A]">
            #{order.id.slice(0, 10).toUpperCase()}
          </span>
        </div>

        <div className="bg-gradient-to-br from-[#FEF08A] to-[#FDE047] rounded-2xl px-4 py-4 text-[#0A2E17] text-center space-y-1.5 shadow-sm ring-1 ring-white/50">
          <div className="flex items-center justify-center gap-2">
            <CheckCircle2 className="w-7 h-7 text-[#0D7A3A] shrink-0" aria-hidden="true" />
            <h3 className="font-display text-2xl font-bold leading-tight">
              ¡Pedido Confirmado!
            </h3>
          </div>
          <p className="text-sm font-semibold text-[#14532D] inline-flex items-center justify-center gap-1.5 flex-wrap">
            <Bike className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              Tus abarrotes van en camino · Entrega en {storeSettings.deliveryTimeLabel}
            </span>
          </p>
        </div>
      </div>

      {/* Cream Stacked Receipt Cards (Reference 3) */}
      <div className="px-4 pb-5 space-y-3.5">
        {/* Lista de Productos */}
        <div className="bg-[#FFFDF5] rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs">
          <div>
            <h4 className="font-display text-lg font-bold text-[#0A2E17] inline-block border-b-[3px] border-[#FDE047] pb-0.5">
              Lista de Productos
            </h4>
          </div>

          <ul className="space-y-2.5">
            {itemizedRows.map((row) => (
              <li
                key={row.id}
                className="flex items-center justify-between gap-3 py-1.5 border-b border-[#EFEAD8] last:border-b-0"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#FEF9E7] flex items-center justify-center shrink-0">
                    <ProductArtwork iconKey={row.iconKey} className="w-7 h-7" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm sm:text-base font-bold text-[#0A2E17] truncate">
                      {row.name}
                    </p>
                    <p className="text-xs text-[#355340]">
                      {row.qty} {row.qty === 1 ? 'unidad' : 'unidades'} · {row.unit}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-sm sm:text-base font-bold text-[#0A2E17] tabular-nums shrink-0">
                  {formatLps(row.lineTotal)}
                </span>
              </li>
            ))}

          </ul>
        </div>

        {/* Resumen de Precios + Dirección de Entrega */}
        <div className="bg-[#FFFDF5] rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
          <div className="space-y-2">
            <h4 className="font-display text-lg font-bold text-[#0A2E17]">
              Resumen de Precios
            </h4>
            <div className="space-y-1.5 text-sm sm:text-base">
              <div className="flex justify-between text-[#355340]">
                <span>Subtotal</span>
                <span className="font-mono font-semibold text-[#0A2E17] tabular-nums">
                  {formatLps(order.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#355340]">
                <span>Envío en moto</span>
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    order.deliveryFee <= 0 ? 'text-[#0D7A3A] font-bold' : 'text-[#0A2E17]'
                  }`}
                >
                  {formatDeliveryFee(order.deliveryFee)}
                </span>
              </div>
            </div>

            <div className="mt-2 bg-gradient-to-r from-[#08351A] to-[#0D7A3A] text-white rounded-xl px-4 py-3 flex items-center justify-between font-bold text-lg shadow-xs">
              <span>Total</span>
              <span className="font-mono text-xl text-[#FDE047] tabular-nums">
                {formatLps(order.total)}
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-[#EFEAD8] flex items-start gap-2.5">
            <MapPin className="w-5 h-5 text-[#EAB308] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-0.5 text-sm">
              <p className="font-bold text-[#0A2E17]">Dirección de Entrega</p>
              <p className="text-[#0A2E17] font-medium">
                {order.customerName}
                {customerProfile?.phone ? ` · ${customerProfile.phone}` : ''}
              </p>
              <p className="text-[#3A5643]">{order.address} · Barrio Naco, Cortés, Honduras</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={onContinueShopping}
              className="min-h-[48px] px-4 py-2.5 bg-white border border-[#0E9F4A]/50 text-[#0D7A3A] text-sm font-bold rounded-xl hover:bg-[#ECFDF5] transition-colors whitespace-nowrap"
            >
              Volver al catálogo
            </button>
            <button
              type="button"
              onClick={onTrackOrders}
              className="btn-gold min-h-[48px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-[#0A2E17] text-sm font-bold rounded-xl whitespace-nowrap"
            >
              <Navigation className="w-4 h-4" aria-hidden="true" />
              Seguir Pedido
            </button>
          </div>

          <p className="text-center text-xs text-[#355340] pt-1">
            ¡Gracias por tu compra! Productos frescos de Barrio Naco, Cortés.
          </p>
        </div>
      </div>
    </div>
  );
}
