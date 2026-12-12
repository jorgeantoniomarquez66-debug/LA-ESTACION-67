import { useMemo, useState } from 'react';
import {
  CalendarClock,
  ChevronDown,
  ChevronUp,
  MapPin,
  MessageCircle,
  Search,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { buildWhatsAppContactUrl, formatLps, type DeliveryOrder } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { OrderInvoiceShareModal } from './OrderInvoiceShareModal';

function formatDateTime(ms: number): string {
  return new Date(ms).toLocaleString('es-HN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

interface CustomerHistoryDirectoryProps {
  title?: string;
  subtitle?: string;
}

export function CustomerHistoryDirectory({
  title = 'Clientes registrados e historial de compras',
  subtitle = 'Cada cliente registrado aparece aquí con botón directo de WhatsApp para coordinar sus entregas.',
}: CustomerHistoryDirectoryProps) {
  const { registeredCustomers, orders } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedUid, setExpandedUid] = useState<string | null>(null);
  const [invoiceShareTarget, setInvoiceShareTarget] = useState<{
    order: DeliveryOrder;
    phone: string;
  } | null>(null);

  const ordersByCustomer = useMemo(() => {
    const map = new Map<string, DeliveryOrder[]>();
    for (const order of orders) {
      const list = map.get(order.customerUid) ?? [];
      list.push(order);
      map.set(order.customerUid, list);
    }
    for (const [, list] of map) {
      list.sort((a, b) => b.createdAtMs - a.createdAtMs);
    }
    return map;
  }, [orders]);

  const filteredCustomers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return registeredCustomers;
    return registeredCustomers.filter(
      (c) =>
        c.fullName.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q) ||
        c.reference.toLowerCase().includes(q),
    );
  }, [registeredCustomers, searchTerm]);

  return (
    <section className="bg-[#FFFDF8] border-2 border-[#D8D1BA] rounded-2xl overflow-hidden">
      <div className="px-5 sm:px-6 py-4 border-b border-[#E6DFCA] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#0D7A3A] shrink-0" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-[#0A2E17]">{title}</h2>
          </div>
          <p className="text-xs text-[#355340]">{subtitle}</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search
              className="w-4 h-4 text-[#5B6B60] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar cliente, WhatsApp o barrio..."
              aria-label="Buscar cliente registrado"
              className="w-full min-h-[40px] pl-9 pr-3 py-2 bg-white border border-[#D8D1BA] rounded-xl text-xs text-[#0A2E17] focus:border-[#0D7A3A] focus:outline-none"
            />
          </div>
          <span className="font-mono text-xs font-bold text-[#0D7A3A] tabular-nums whitespace-nowrap shrink-0">
            {registeredCustomers.length} {registeredCustomers.length === 1 ? 'cliente' : 'clientes'}
          </span>
        </div>
      </div>

      {registeredCustomers.length === 0 ? (
        <div className="p-8 text-center space-y-1.5">
          <p className="text-sm font-bold text-[#0A2E17]">Todavía no hay clientes registrados</p>
          <p className="text-xs text-[#355340]">
            Cada cliente que complete su registro al entrar con Google aparecerá aquí
            automáticamente con su WhatsApp y Barrio o Colonia.
          </p>
        </div>
      ) : filteredCustomers.length === 0 ? (
        <p className="p-6 text-sm text-[#355340]">
          No se encontraron clientes con &quot;{searchTerm}&quot;.
        </p>
      ) : (
        <ul className="divide-y divide-[#ECE6D4]">
          {filteredCustomers.map((customer) => {
            const customerOrders = ordersByCustomer.get(customer.uid) ?? [];
            const totalSpent = customerOrders.reduce(
              (sum, o) => (o.status === 'cancelado' ? sum : sum + o.total),
              0,
            );
            const isExpanded = expandedUid === customer.uid;
            const latestOrder =
              customerOrders.find((o) => o.status === 'pendiente') ?? customerOrders[0] ?? null;
            const customerWaUrl = buildWhatsAppContactUrl(
              customer.phone,
              `Hola ${customer.fullName}, te saludamos de Pulpería La Estación 67 para coordinar tu entrega en ${customer.address || 'Barrio Naco'}.`,
            );

            return (
              <li key={customer.uid} className="bg-[#FFFDF8]">
                <div className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FEF9E7]/50 transition-colors">
                  <button
                    type="button"
                    onClick={() => setExpandedUid(isExpanded ? null : customer.uid)}
                    aria-expanded={isExpanded}
                    className="min-w-0 flex-1 text-left space-y-1"
                  >
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                      <p className="text-base font-bold text-[#0A2E17]">{customer.fullName}</p>
                      {customer.phone && (
                        <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[#0D7A3A]">
                          <MessageCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                          {customer.phone}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-[#355340] flex items-center gap-1.5 truncate">
                      <MapPin className="w-3.5 h-3.5 text-[#0D7A3A] shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        {customer.address || 'Sin barrio registrado'}
                        {customer.reference ? ` · ${customer.reference}` : ''}
                      </span>
                    </p>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5B6B60]">
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <CalendarClock className="w-3.5 h-3.5 text-[#B45309] shrink-0" aria-hidden="true" />
                        Registrado: {formatDateTime(customer.createdAtMs)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#0A2E17] font-mono tabular-nums">
                        {customerOrders.length}{' '}
                        {customerOrders.length === 1 ? 'pedido' : 'pedidos'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-bold text-[#0D7A3A] tabular-nums">
                        {formatLps(totalSpent)}
                      </span>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    {latestOrder ? (
                      <button
                        type="button"
                        onClick={() =>
                          setInvoiceShareTarget({
                            order: latestOrder,
                            phone: latestOrder.customerPhone || customer.phone || '',
                          })
                        }
                        className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#16A34A] text-white text-xs font-bold rounded-xl hover:bg-[#15803D] shadow-xs transition-colors whitespace-nowrap"
                      >
                        <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        WhatsApp / Factura
                      </button>
                    ) : (
                      customerWaUrl && (
                        <a
                          href={customerWaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#16A34A] text-white text-xs font-bold rounded-xl hover:bg-[#15803D] shadow-xs transition-colors whitespace-nowrap"
                        >
                          <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          WhatsApp
                        </a>
                      )
                    )}
                    <button
                      type="button"
                      onClick={() => setExpandedUid(isExpanded ? null : customer.uid)}
                      aria-expanded={isExpanded}
                      className="min-h-[40px] inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#DFD7BF] bg-white text-xs font-bold text-[#0D7A3A] hover:bg-[#FEF9E7] transition-colors whitespace-nowrap"
                    >
                      <span className="hidden sm:inline">
                        {isExpanded ? 'Ocultar' : 'Historial'}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-5 sm:px-6 pb-5 pt-2 bg-[#F8F5EA] border-t border-[#ECE6D4] space-y-3">
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#0A2E17]">
                        <ShoppingBag className="w-4 h-4 text-[#0D7A3A]" aria-hidden="true" />
                        <span>Historial de compras de {customer.fullName}</span>
                      </div>
                      <span className="font-mono text-xs text-[#355340] tabular-nums">
                        Acumulado: <strong className="text-[#0D7A3A]">{formatLps(totalSpent)}</strong>
                      </span>
                    </div>

                    {customerOrders.length === 0 ? (
                      <p className="text-xs text-[#355340] bg-white border border-[#E5DEC6] rounded-xl px-4 py-3">
                        Este cliente ya creó su perfil pero aún no ha realizado pedidos.
                      </p>
                    ) : (
                      <ul className="space-y-2.5">
                        {customerOrders.map((order) => {
                          const orderPhone = order.customerPhone || customer.phone || '';
                          return (
                            <li
                              key={order.id}
                              className="bg-white border border-[#E5DEC6] rounded-xl px-4 py-3 space-y-1.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#355340]">
                                  <span className="font-mono font-bold text-[#0A2E17] tabular-nums">
                                    {formatDateTime(order.createdAtMs)}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono text-[11px] text-[#5B6B60]">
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
                                        : 'Pendiente'}
                                  </span>
                                </div>

                                <span className="font-mono text-sm font-bold text-[#0D7A3A] tabular-nums">
                                  {formatLps(order.total)}
                                </span>
                              </div>

                              <p className="text-sm font-bold text-[#0A2E17] leading-snug">
                                {order.itemsSummary}
                              </p>

                              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                                <p className="text-xs text-[#5B6B60]">
                                  {order.itemCount} {order.itemCount === 1 ? 'unidad' : 'unidades'}{' '}
                                  · {order.address}
                                </p>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setInvoiceShareTarget({ order, phone: orderPhone })
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#DCFCE7] border border-[#0D7A3A]/25 text-[11px] font-bold text-[#0D7A3A] hover:bg-[#BBF7D0] transition-colors whitespace-nowrap"
                                >
                                  <MessageCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                                  Enviar factura / WhatsApp
                                </button>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <OrderInvoiceShareModal
        order={invoiceShareTarget?.order ?? null}
        customerPhone={invoiceShareTarget?.phone}
        onClose={() => setInvoiceShareTarget(null)}
      />
    </section>
  );
}
