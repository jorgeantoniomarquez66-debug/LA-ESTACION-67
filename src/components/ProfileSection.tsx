import { useMemo, useState } from 'react';
import { PackageCheck, UserCheck } from 'lucide-react';
import { formatLps, type DeliveryOrder } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { CustomerRegistrationSection } from './CustomerRegistrationSection';
import { OrderConfirmedView } from './OrderConfirmedView';

interface ProfileSectionProps {
  onGoToCatalog: () => void;
}

function formatOrderDateTime(ms: number): string {
  return new Date(ms).toLocaleString('es-HN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ProfileSection({ onGoToCatalog }: ProfileSectionProps) {
  const { user, activeCustomerUid, customerProfile, orders } = useStore();

  const [editingProfile, setEditingProfile] = useState(false);
  const [inspectingOrder, setInspectingOrder] = useState<DeliveryOrder | null>(null);

  const myOrders = useMemo(() => {
    if (!activeCustomerUid) return [];
    return orders.filter((o) => o.customerUid === activeCustomerUid);
  }, [orders, activeCustomerUid]);

  if (editingProfile) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setEditingProfile(false)}
          className="min-h-[42px] px-4 py-2 text-sm font-bold text-[#0D7A3A] bg-[#DCFCE7] rounded-xl hover:bg-[#BBF7D0] transition-colors"
        >
          ← Volver a Mis Pedidos
        </button>
        <CustomerRegistrationSection
          onGoToCatalog={onGoToCatalog}
          onRegistered={() => setEditingProfile(false)}
        />
      </div>
    );
  }

  return (
    <div className="w-full max-w-3xl mx-auto space-y-5">
      {/* Compact Registered Customer Header */}
      <section className="relative overflow-hidden bg-gradient-to-r from-[#08351A] via-[#0D6B33] to-[#0E9F4A] text-white rounded-3xl p-5 sm:p-6 shadow-[0_14px_32px_-14px_rgba(6,36,18,0.45)] ring-1 ring-[#FDE047]/30">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div className="space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              {customerProfile?.fullName || user?.displayName || 'Mis Pedidos'}
            </h1>
            {customerProfile && (customerProfile.phone || customerProfile.address) && (
              <p className="text-sm text-[#FEF08A]">
                {[customerProfile.phone, customerProfile.address].filter(Boolean).join(' · ')}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setEditingProfile(true)}
              className="btn-gold min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 text-[#0A2E17] text-sm font-bold rounded-xl whitespace-nowrap"
            >
              <UserCheck className="w-4 h-4" aria-hidden="true" />
              Editar datos
            </button>
          </div>
        </div>
        <div
          aria-hidden="true"
          className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#FDE047] via-[#FACC15]/50 to-transparent"
        />
      </section>

      {/* Customer Orders History */}
      <section
        id="mis-pedidos"
        className="surface-card rounded-3xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <PackageCheck className="w-5 h-5 text-[#0E9F4A]" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-[#0A2E17]">Mis Pedidos</h2>
          </div>
          <span className="font-mono text-xs font-bold text-[#0D7A3A] tabular-nums">
            {myOrders.length} {myOrders.length === 1 ? 'pedido' : 'pedidos'}
          </span>
        </div>

        {inspectingOrder && (
          <div className="pb-2">
            <OrderConfirmedView
              order={inspectingOrder}
              onTrackOrders={() => setInspectingOrder(null)}
              onContinueShopping={onGoToCatalog}
            />
          </div>
        )}

        {myOrders.length === 0 ? (
          <div className="py-6 text-center space-y-3">
            <p className="text-sm text-[#355340]">Todavía no has realizado ningún pedido.</p>
            <button
              type="button"
              onClick={onGoToCatalog}
              className="min-h-[44px] px-5 py-2.5 bg-[#0E9F4A] text-white text-sm font-bold rounded-xl hover:bg-[#0D7A3A] transition-colors"
            >
              Ir al catálogo
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-[#ECE6D4]">
            {myOrders.map((order) => (
              <li
                key={order.id}
                className="py-3.5 first:pt-1 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#355340]">
                    <span className="font-mono font-bold text-[#0A2E17] tabular-nums">
                      {formatOrderDateTime(order.createdAtMs)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-[#5B6B60]">
                      #{order.id.slice(0, 10).toUpperCase()}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        order.status === 'entregado'
                          ? 'text-[#0D7A3A] font-bold'
                          : order.status === 'cancelado'
                            ? 'text-[#C81E1E] font-bold'
                            : 'text-[#B45309] font-bold'
                      }
                    >
                      {order.status === 'entregado'
                        ? 'Entregado'
                        : order.status === 'cancelado'
                          ? 'Cancelado'
                          : 'Pendiente / En camino'}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-[#0A2E17]">{order.itemsSummary}</p>
                  <p className="text-xs text-[#355340] truncate">{order.address}</p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono text-base font-bold text-[#0E9F4A] tabular-nums">
                    {formatLps(order.total)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setInspectingOrder(order)}
                    className="min-h-[40px] px-3.5 py-1.5 bg-[#FEF9C3] border border-[#CA8A04]/25 text-[#0A2E17] text-xs font-bold rounded-xl hover:bg-[#FDE047] transition-colors whitespace-nowrap"
                  >
                    Ver detalle
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
