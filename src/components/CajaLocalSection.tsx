import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Barcode,
  Bluetooth,
  Camera,
  CameraOff,
  Check,
  MessageCircle,
  Minus,
  Plus,
  Printer,
  RotateCcw,
  ScanBarcode,
  Trash2,
  Truck,
  Users,
  X,
} from 'lucide-react';
import {
  buildWhatsAppContactUrl,
  formatLps,
  type DeliveryOrder,
  type PrintableReceipt,
  type Product,
} from '../data/catalog';
import { useStore, type PosTicketItem } from '../context/StoreContext';
import { AdminAccessGate } from './AdminAccessGate';
import { BluetoothPrinterModal } from './BluetoothPrinterModal';
import { CustomerHistoryDirectory } from './CustomerHistoryDirectory';
import { ThermalReceipt } from './ThermalReceipt';
import { getSavedPrinter, type SavedPrinterConfig } from '../utils/nativeBluetoothBridge';

interface BarcodeDetectorLike {
  detect: (source: HTMLVideoElement) => Promise<{ rawValue?: string }[]>;
}

function playScanBeep() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1040, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.12);
  } catch {
    // Ignore audio context restrictions
  }
}

interface CajaLocalSectionProps {
  onChangeRole?: () => void;
}

type VendorTab = 'pos' | 'pedidos' | 'clientes';

export function CajaLocalSection({ onChangeRole }: CajaLocalSectionProps) {
  const {
    user,
    products,
    orders,
    registeredCustomers,
    isCloudCatalogEmpty,
    notify,
    recordPosTicketSale,
    deliverOrder,
    cancelOrder,
  } = useStore();

  const [vendorTab, setVendorTab] = useState<VendorTab>('pos');
  const [scanInput, setScanInput] = useState('');
  const [ticketItems, setTicketItems] = useState<PosTicketItem[]>([]);
  const [cashInput, setCashInput] = useState('');
  const [charging, setCharging] = useState(false);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraNote, setCameraNote] = useState('');
  const [activeReceipt, setActiveReceipt] = useState<PrintableReceipt | null>(null);
  const [lastReceipt, setLastReceipt] = useState<PrintableReceipt | null>(null);
  const [printerModalOpen, setPrinterModalOpen] = useState(false);
  const [savedPrinter, setSavedPrinter] = useState<SavedPrinterConfig | null>(() =>
    getSavedPrinter(),
  );

  const scanFieldRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lastScannedAtRef = useRef<number>(0);

  const pendingOrders = useMemo(
    () => orders.filter((o) => o.status === 'pendiente'),
    [orders],
  );

  const customerPhoneByUid = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of registeredCustomers) {
      if (c.phone) map.set(c.uid, c.phone);
    }
    return map;
  }, [registeredCustomers]);

  const ticketTotal = useMemo(
    () => ticketItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [ticketItems],
  );

  const ticketUnitCount = useMemo(
    () => ticketItems.reduce((sum, item) => sum + item.quantity, 0),
    [ticketItems],
  );

  const parsedCash = Number(cashInput) || 0;
  const changeDue = parsedCash >= ticketTotal && ticketTotal > 0 ? parsedCash - ticketTotal : 0;

  const addProductToTicket = useCallback(
    (product: Product) => {
      if (product.stock <= 0) {
        notify('error', `${product.name} agotado`, 'No hay unidades disponibles en inventario.');
        return;
      }

      setTicketItems((prev) => {
        const existing = prev.find((line) => line.product.id === product.id);
        if (existing) {
          if (existing.quantity >= product.stock) {
            notify('info', 'Stock máximo alcanzado', `Solo hay ${product.stock} u. de ${product.name}.`);
            return prev;
          }
          return prev.map((line) =>
            line.product.id === product.id
              ? { ...line, product, quantity: line.quantity + 1 }
              : line,
          );
        }
        return [...prev, { product, quantity: 1 }];
      });
      playScanBeep();
    },
    [notify],
  );

  const resolveCodeAndAdd = useCallback(
    (rawCode: string): boolean => {
      const code = rawCode.trim().toLowerCase();
      if (!code) return false;
      const found =
        products.find((p) => p.barcode.toLowerCase() === code) ??
        products.find((p) => p.id.toLowerCase() === code) ??
        products.find((p) => p.name.toLowerCase().includes(code));

      if (!found) {
        notify('error', 'Código no encontrado', `Ningún producto coincide con "${rawCode.trim()}".`);
        return false;
      }

      addProductToTicket(found);
      notify('success', `Escaneado: ${found.name}`, `${formatLps(found.price)}`);
      return true;
    },
    [products, addProductToTicket, notify],
  );

  function handleScanSubmit(event: FormEvent) {
    event.preventDefault();
    if (!scanInput.trim()) return;
    resolveCodeAndAdd(scanInput);
    setScanInput('');
    scanFieldRef.current?.focus();
  }

  function updateTicketQty(productId: string, delta: number) {
    setTicketItems((prev) =>
      prev
        .map((line) => {
          if (line.product.id !== productId) return line;
          const liveStock = products.find((p) => p.id === productId)?.stock ?? line.product.stock;
          const nextQty = Math.min(liveStock, line.quantity + delta);
          return { ...line, quantity: nextQty };
        })
        .filter((line) => line.quantity > 0),
    );
  }

  function removeTicketLine(productId: string) {
    setTicketItems((prev) => prev.filter((line) => line.product.id !== productId));
  }

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // Camera barcode scanner effect
  useEffect(() => {
    if (!cameraActive) return;
    let cancelled = false;
    let timerId: number | null = null;

    async function startCamera() {
      setCameraNote('');
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraNote('Este dispositivo no permite acceder a la cámara desde el navegador.');
        setCameraActive(false);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        const DetectorCtor = (
          window as unknown as {
            BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike;
          }
        ).BarcodeDetector;

        if (!DetectorCtor) {
          setCameraNote(
            'Cámara activa. Si tu navegador no lee códigos automáticamente, usa un lector USB/Bluetooth o toca el producto abajo.',
          );
          return;
        }

        const detector = new DetectorCtor({
          formats: ['ean_13', 'ean_8', 'code_128', 'upc_a', 'qr_code'],
        });

        const scanLoop = async () => {
          if (cancelled || !videoRef.current) return;
          try {
            if (videoRef.current.readyState >= 2) {
              const results = await detector.detect(videoRef.current);
              const raw = results[0]?.rawValue;
              const now = Date.now();
              if (raw && now - lastScannedAtRef.current > 1400) {
                lastScannedAtRef.current = now;
                resolveCodeAndAdd(raw);
              }
            }
          } catch {
            // Keep scanning on transient frame errors
          }
          if (!cancelled) {
            timerId = window.setTimeout(scanLoop, 350);
          }
        };

        void scanLoop();
      } catch {
        setCameraNote('No se otorgó permiso de cámara. Puedes seguir usando lector USB o teclado.');
        setCameraActive(false);
      }
    }

    void startCamera();

    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [cameraActive, resolveCodeAndAdd]);

  async function handleCheckoutAndPrint() {
    if (ticketItems.length === 0) return;
    setCharging(true);
    try {
      const cashValue = parsedCash > 0 ? parsedCash : ticketTotal;
      const receipt = await recordPosTicketSale(ticketItems, cashValue);
      if (receipt) {
        setTicketItems([]);
        setCashInput('');
        setLastReceipt(receipt);
        setActiveReceipt(receipt);
      }
    } finally {
      setCharging(false);
    }
  }

  function buildOrderReceipt(order: DeliveryOrder): PrintableReceipt {
    const items =
      order.itemIds.length > 0 && order.orderType === 'catalogo'
        ? order.itemIds.map((id, idx) => {
            const prod = products.find((p) => p.id === id);
            const qty = order.itemQuantities[idx] ?? 1;
            const unitPrice = prod?.price ?? 0;
            return {
              name: prod?.name ?? id,
              quantity: qty,
              unitPrice,
              lineTotal: unitPrice * qty,
            };
          })
        : [
            {
              name: order.itemsSummary,
              quantity: order.itemCount,
              unitPrice: order.subtotal,
              lineTotal: order.subtotal,
            },
          ];

    return {
      ticketId: order.id.toUpperCase().slice(0, 14),
      dateLabel: new Date(order.createdAtMs).toLocaleString('es-HN', {
        dateStyle: 'short',
        timeStyle: 'short',
      }),
      cashierName: user?.displayName || user?.email || 'Vendedor Local',
      channelLabel: order.orderType === 'cerveza' ? 'Apartado Cerveza' : 'Delivery en Moto',
      customerName: order.customerName,
      address: order.address,
      items,
      subtotal: order.subtotal,
      deliveryFee: order.deliveryFee,
      total: order.total,
    };
  }

  async function handleDeliver(order: DeliveryOrder) {
    setBusyOrderId(order.id);
    try {
      await deliverOrder(order);
    } finally {
      setBusyOrderId(null);
    }
  }

  async function handleCancel(order: DeliveryOrder) {
    setBusyOrderId(order.id);
    try {
      await cancelOrder(order);
    } finally {
      setBusyOrderId(null);
    }
  }

  function handleSwitchVendorTab(next: VendorTab) {
    if (next !== 'pos' && cameraActive) {
      stopCamera();
    }
    setVendorTab(next);
  }

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#FAF7F0] text-[#0A2E17]">
      {/* Dedicated Vendedor Local Executive Header */}
      <header className="sticky top-0 z-30 header-executive text-white pt-safe">
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FEF08A] to-[#FACC15] text-[#0A2E17] flex items-center justify-center shrink-0 shadow-xs">
              <ScanBarcode className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="leading-tight truncate">
              <p className="font-display text-base sm:text-lg font-bold text-[#FDE047] truncate">
                Vendedor Local · POS
              </p>
              <p className="text-[11px] text-white/80 truncate">
                Pulpería La Estación 67 · Caja y Entregas
              </p>
            </div>
          </div>

          {onChangeRole && (
            <button
              type="button"
              onClick={() => {
                if (cameraActive) stopCamera();
                onChangeRole();
              }}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 bg-white/10 hover:bg-white/20 ring-1 ring-white/15 text-white text-xs sm:text-sm font-bold rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Cambiar perfil
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]">
        <AdminAccessGate sectionTitle="Panel Vendedor Local (POS)" requiredRole="staff">
          <div className="space-y-6">
            {/* Organized 3-Tab Vendedor Navigation */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div
                role="tablist"
                aria-label="Secciones de Vendedor Local"
                className="surface-card inline-flex flex-wrap gap-1.5 p-1.5 rounded-2xl"
              >
                <button
                  role="tab"
                  type="button"
                  aria-selected={vendorTab === 'pos'}
                  onClick={() => handleSwitchVendorTab('pos')}
                  className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-xl transition-all whitespace-nowrap ${
                    vendorTab === 'pos'
                      ? 'btn-emerald text-white'
                      : 'text-[#0A2E17] hover:bg-[#FAF7F0]'
                  }`}
                >
                  <Barcode className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Caja POS · Escáner e Impresora
                </button>

                <button
                  role="tab"
                  type="button"
                  aria-selected={vendorTab === 'pedidos'}
                  onClick={() => handleSwitchVendorTab('pedidos')}
                  className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-xl transition-all whitespace-nowrap ${
                    vendorTab === 'pedidos'
                      ? 'btn-emerald text-white'
                      : 'text-[#0A2E17] hover:bg-[#FAF7F0]'
                  }`}
                >
                  <Truck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Pedidos Delivery
                  <span
                    className={`font-mono text-xs px-2 py-0.5 rounded-md tabular-nums ${
                      vendorTab === 'pedidos'
                        ? 'bg-[#FDE047] text-[#0A2E17]'
                        : pendingOrders.length > 0
                          ? 'bg-[#C81E1E] text-white'
                          : 'bg-[#FAF7F0] text-[#3A5643]'
                    }`}
                  >
                    {pendingOrders.length}
                  </span>
                </button>

                <button
                  role="tab"
                  type="button"
                  aria-selected={vendorTab === 'clientes'}
                  onClick={() => handleSwitchVendorTab('clientes')}
                  className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-xl transition-all whitespace-nowrap ${
                    vendorTab === 'clientes'
                      ? 'btn-emerald text-white'
                      : 'text-[#0A2E17] hover:bg-[#FAF7F0]'
                  }`}
                >
                  <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Clientes
                  <span
                    className={`font-mono text-xs px-2 py-0.5 rounded-md tabular-nums ${
                      vendorTab === 'clientes'
                        ? 'bg-[#FDE047] text-[#0A2E17]'
                        : 'bg-[#FAF7F0] text-[#0D7A3A]'
                    }`}
                  >
                    {registeredCustomers.length}
                  </span>
                </button>
              </div>

              {vendorTab === 'pos' && (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPrinterModalOpen(true)}
                    className="surface-card min-h-[44px] inline-flex items-center justify-center gap-2 px-3.5 py-2 text-[#0A2E17] text-sm font-bold rounded-xl hover:border-[#0E9F4A] transition-colors whitespace-nowrap"
                  >
                    <Bluetooth className="w-4 h-4 text-[#0D7A3A]" aria-hidden="true" />
                    <span className="max-w-[140px] truncate">
                      {savedPrinter ? savedPrinter.name : 'Impresora BT'}
                    </span>
                  </button>

                  {lastReceipt && (
                    <button
                      type="button"
                      onClick={() => setActiveReceipt(lastReceipt)}
                      className="btn-gold min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 text-[#0A2E17] text-sm font-bold rounded-xl whitespace-nowrap"
                    >
                      <Printer className="w-4 h-4" aria-hidden="true" />
                      Reimprimir último ticket
                    </button>
                  )}
                </div>
              )}
            </div>

            {vendorTab === 'pos' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* LEFT: Barcode Scanner + Quick-Tap Product Pad */}
                <section className="lg:col-span-7 space-y-5">
            <div className="surface-card rounded-3xl overflow-hidden">
              <div className="bg-gradient-to-r from-[#08351A] via-[#0D6B33] to-[#0E9F4A] text-white px-5 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#FDE047]/35">
                <div className="flex items-center gap-2.5">
                  <Barcode className="w-5 h-5 text-[#FDE047]" aria-hidden="true" />
                  <div>
                    <h2 className="font-display text-lg font-bold">Escáner de Códigos de Barras</h2>
                    <p className="text-xs text-[#FEF08A]">
                      Compatible con pistola USB/Bluetooth o cámara del dispositivo
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => (cameraActive ? stopCamera() : setCameraActive(true))}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl transition-all whitespace-nowrap ${
                    cameraActive
                      ? 'bg-[#C81E1E] text-white hover:bg-[#A61717]'
                      : 'btn-gold text-[#0A2E17]'
                  }`}
                >
                  {cameraActive ? (
                    <>
                      <CameraOff className="w-4 h-4" aria-hidden="true" />
                      Apagar cámara
                    </>
                  ) : (
                    <>
                      <Camera className="w-4 h-4" aria-hidden="true" />
                      Usar cámara
                    </>
                  )}
                </button>
              </div>

              <div className="p-5 space-y-4">
                <form onSubmit={handleScanSubmit} className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    ref={scanFieldRef}
                    type="text"
                    value={scanInput}
                    onChange={(e) => setScanInput(e.target.value)}
                    placeholder="Escanea código (ej. 740100100004) o escribe producto y pulsa Enter..."
                    aria-label="Código de barras o nombre de producto"
                    className="flex-1 min-h-[48px] px-4 py-2.5 bg-white border border-[#DFD7BF] rounded-xl font-mono text-sm text-[#0A2E17] focus:border-[#0E9F4A] focus:ring-2 focus:ring-[#0E9F4A]/15 focus:outline-none transition-all"
                  />
                  <button
                    type="submit"
                    className="btn-emerald min-h-[48px] px-5 py-2.5 text-white text-sm font-bold rounded-xl whitespace-nowrap shrink-0"
                  >
                    Agregar al ticket
                  </button>
                </form>

                {cameraActive && (
                  <div className="rounded-xl overflow-hidden border-2 border-[#0D7A3A] bg-black relative">
                    <video
                      ref={videoRef}
                      muted
                      playsInline
                      className="w-full max-h-56 object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-10 top-1/2 -translate-y-1/2 h-0.5 bg-[#FDE047] shadow-[0_0_8px_#FDE047]"
                    />
                  </div>
                )}

                {cameraNote && (
                  <p className="text-xs font-medium text-[#664A0E] bg-[#FEF3C7] border border-[#D97706]/30 rounded-lg px-3 py-2">
                    {cameraNote}
                  </p>
                )}

                {/* Quick-tap POS Catalog Grid */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-[#355340]">
                    <span className="font-bold">Toque rápido de productos</span>
                    <span>Muestra stock real y código de barras</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[360px] overflow-y-auto pr-1">
                    {products.map((product) => {
                      const out = product.stock <= 0;
                      return (
                        <button
                          key={product.id}
                          type="button"
                          disabled={out}
                          onClick={() => addProductToTicket(product)}
                          className={`text-left p-3 rounded-2xl border transition-all flex flex-col justify-between gap-1.5 active:scale-[0.98] ${
                            out
                              ? 'bg-[#F3F1E8] border-[#E2DFD3] opacity-55 cursor-not-allowed'
                              : 'bg-white border-[#E5DEC9] shadow-[0_1px_2px_rgba(10,46,23,0.04)] hover:border-[#0E9F4A] hover:bg-[#ECFDF5]/60'
                          }`}
                        >
                          <p className="text-sm font-bold text-[#0A2E17] leading-snug line-clamp-2">
                            {product.name}
                          </p>
                          <div className="space-y-0.5">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-mono text-sm font-bold text-[#0D7A3A] tabular-nums">
                                {formatLps(product.price)}
                              </span>
                              <span
                                className={`font-mono text-[11px] font-bold tabular-nums ${
                                  product.stock <= 5 ? 'text-[#C81E1E]' : 'text-[#3A5643]'
                                }`}
                              >
                                {out ? 'Agotado' : `${product.stock} u.`}
                              </span>
                            </div>
                            {product.barcode && (
                              <p className="font-mono text-[10px] text-[#5B6B60] truncate">
                                {product.barcode}
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* RIGHT: Active POS Ticket + Cash/Change + Print */}
          <section className="lg:col-span-5 surface-card rounded-3xl overflow-hidden">
            <div className="bg-gradient-to-r from-[#061D0F] via-[#0A2E17] to-[#114324] text-white px-5 py-4 flex items-center justify-between gap-3 border-b border-[#FDE047]/35">
              <div>
                <h2 className="font-display text-lg font-bold text-[#FDE047]">Ticket en Caja</h2>
                <p className="text-xs text-white/80">
                  {ticketUnitCount} {ticketUnitCount === 1 ? 'unidad' : 'unidades'} en cuenta
                </p>
              </div>
              {ticketItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setTicketItems([]);
                    setCashInput('');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#FEF08A] hover:text-white"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  Limpiar
                </button>
              )}
            </div>

            <div className="p-5 space-y-4">
              {ticketItems.length === 0 ? (
                <div className="py-10 text-center space-y-2 border-2 border-dashed border-[#D8D1BA] rounded-xl px-4">
                  <p className="text-sm font-bold text-[#0A2E17]">Ticket listo para escanear</p>
                  <p className="text-xs text-[#355340]">
                    Escanea un código de barras o toca un producto a la izquierda para comenzar a
                    cobrar.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-[#ECE6D4] max-h-64 overflow-y-auto pr-1">
                  {ticketItems.map(({ product, quantity }) => (
                    <li key={product.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-[#0A2E17] truncate">{product.name}</p>
                        <p className="font-mono text-xs text-[#355340] tabular-nums">
                          {formatLps(product.price)} × {quantity} ={' '}
                          <strong className="text-[#0D7A3A]">
                            {formatLps(product.price * quantity)}
                          </strong>
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateTicketQty(product.id, -1)}
                          aria-label={`Restar ${product.name}`}
                          className="w-8 h-8 rounded-lg border border-[#D8D1BA] bg-white flex items-center justify-center hover:bg-[#FEF08A]"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-6 text-center font-mono text-sm font-bold tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateTicketQty(product.id, 1)}
                          aria-label={`Sumar ${product.name}`}
                          className="w-8 h-8 rounded-lg bg-[#0FA94E] text-white flex items-center justify-center hover:bg-[#0D7A3A]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeTicketLine(product.id)}
                          aria-label={`Quitar ${product.name}`}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5B6B60] hover:text-[#C81E1E]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <div className="bg-[#DCFCE7] border border-[#0D7A3A]/25 rounded-xl px-4 py-3 flex items-center justify-between">
                <span className="text-sm font-bold text-[#0A2E17]">Total a cobrar</span>
                <span className="font-mono text-2xl font-bold text-[#0D7A3A] tabular-nums">
                  {formatLps(ticketTotal)}
                </span>
              </div>

              {/* Cash received & Change calculator */}
              <div className="space-y-2">
                <label htmlFor="pos-cash" className="block text-xs font-bold text-[#0A2E17]">
                  Efectivo recibido (Lps)
                </label>
                <input
                  id="pos-cash"
                  type="number"
                  min={0}
                  step="1"
                  value={cashInput}
                  onChange={(e) => setCashInput(e.target.value)}
                  placeholder={ticketTotal > 0 ? String(ticketTotal) : '0'}
                  className="w-full min-h-[44px] px-3.5 py-2 bg-white border-2 border-[#D8D1BA] rounded-xl font-mono text-base font-bold text-[#0A2E17] tabular-nums focus:border-[#0D7A3A] focus:outline-none"
                />
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    disabled={ticketTotal === 0}
                    onClick={() => setCashInput(String(ticketTotal))}
                    className="px-2.5 py-1.5 text-xs font-bold rounded-lg bg-[#EFEAD8] text-[#0A2E17] hover:bg-[#FDE047] disabled:opacity-40"
                  >
                    Exacto
                  </button>
                  {[50, 100, 200, 500].map((bill) => (
                    <button
                      key={bill}
                      type="button"
                      disabled={ticketTotal === 0}
                      onClick={() => setCashInput(String(bill))}
                      className="px-2.5 py-1.5 text-xs font-mono font-bold rounded-lg bg-[#EFEAD8] text-[#0A2E17] hover:bg-[#FDE047] disabled:opacity-40"
                    >
                      L {bill}
                    </button>
                  ))}
                </div>
                {parsedCash > 0 && ticketTotal > 0 && (
                  <div className="flex items-center justify-between text-sm pt-1">
                    <span className="font-bold text-[#355340]">Cambio a devolver</span>
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        parsedCash < ticketTotal ? 'text-[#C81E1E]' : 'text-[#0D7A3A]'
                      }`}
                    >
                      {parsedCash < ticketTotal
                        ? `Faltan ${formatLps(ticketTotal - parsedCash)}`
                        : formatLps(changeDue)}
                    </span>
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={charging || isCloudCatalogEmpty || ticketItems.length === 0}
                onClick={() => void handleCheckoutAndPrint()}
                className="btn-emerald w-full min-h-[52px] inline-flex items-center justify-center gap-2 py-3 px-4 text-white text-base font-bold rounded-2xl disabled:opacity-45 whitespace-nowrap"
              >
                <Printer className="w-5 h-5" aria-hidden="true" />
                {charging ? 'Procesando cobro...' : 'Cobrar e imprimir ticket'}
              </button>
            </div>
          </section>
              </div>
            )}

            {/* Pending Delivery Orders Queue with Comanda Printing */}
            {vendorTab === 'pedidos' && (
              <section className="surface-card rounded-3xl overflow-hidden">
          <div className="bg-gradient-to-r from-[#FEF9C3] to-[#FEF08A] px-6 py-4 flex items-center justify-between gap-4 border-b border-[#EAB308]/30">
            <div>
              <h2 className="font-display text-xl font-bold text-[#0A2E17]">
                Pedidos delivery por entregar
              </h2>
              <p className="text-xs text-[#4A3712]">
                Imprime la comanda para la moto y confirma la entrega para rebajar stock.
              </p>
            </div>
            <span className="font-mono text-sm font-bold text-[#0A2E17] bg-white/85 px-3 py-1 rounded-lg tabular-nums">
              {pendingOrders.length} pendientes
            </span>
          </div>

          <div className="p-6">
            {pendingOrders.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm font-bold text-[#0A2E17]">Sin pedidos pendientes</p>
                <p className="text-xs text-[#355340] mt-1">
                  Los nuevos pedidos del catálogo, snacks y apartado de cerveza aparecerán aquí al
                  instante.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#ECE6D4]">
                {pendingOrders.map((order) => {
                  const isBusy = busyOrderId === order.id;
                  const orderPhone =
                    order.customerPhone || customerPhoneByUid.get(order.customerUid) || '';
                  const whatsappUrl = buildWhatsAppContactUrl(
                    orderPhone,
                    `Hola ${order.customerName}, te saludamos de Pulpería La Estación 67. Te escribimos para coordinar la entrega de tu pedido #${order.id.slice(0, 8).toUpperCase()} (${order.itemsSummary}) por ${formatLps(order.total)} en ${order.address}.`,
                  );
                  return (
                    <article key={order.id} className="py-5 first:pt-1 last:pb-0 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#355340]">
                            <span className="font-bold text-[#0A2E17] text-base">
                              {order.customerName}
                            </span>
                            {orderPhone && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono font-bold text-[#0D7A3A]">
                                  {orderPhone}
                                </span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#0D7A3A]">
                              {order.orderType === 'cerveza' ? 'Apartado Cerveza' : 'Catálogo'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">
                              {new Date(order.createdAtMs).toLocaleTimeString('es-HN', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <p className="text-xs text-[#355340]">{order.address}</p>
                        </div>

                        <span className="font-mono text-lg font-bold text-[#0D7A3A] tabular-nums">
                          {formatLps(order.total)}
                        </span>
                      </div>

                      <p className="text-sm font-medium text-[#0A2E17]">{order.itemsSummary}</p>

                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        {whatsappUrl && (
                          <a
                            href={whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 bg-[#16A34A] text-white text-xs font-bold rounded-xl hover:bg-[#15803D] shadow-xs transition-colors whitespace-nowrap"
                          >
                            <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                            WhatsApp al cliente
                          </a>
                        )}
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDeliver(order)}
                          className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 bg-[#0FA94E] text-white text-xs font-bold rounded-xl hover:bg-[#0D7A3A] disabled:opacity-50 transition-colors whitespace-nowrap"
                        >
                          <Check className="w-4 h-4" aria-hidden="true" />
                          {isBusy ? 'Actualizando...' : 'Entregado — Rebajar'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveReceipt(buildOrderReceipt(order))}
                          className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#FEF3C7] border border-[#D97706]/35 text-[#0A2E17] text-xs font-bold rounded-xl hover:bg-[#FDE047] transition-colors whitespace-nowrap"
                        >
                          <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                          Imprimir comanda
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleCancel(order)}
                          className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#D8D1BA] bg-white text-[#355340] text-xs font-bold rounded-xl hover:text-[#C81E1E] hover:border-[#C81E1E]/40 disabled:opacity-50 transition-colors whitespace-nowrap"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                          Cancelar
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
              </div>
            </section>
            )}

            {/* Customers Directory & Expandable Purchase History */}
            {vendorTab === 'clientes' && <CustomerHistoryDirectory />}
          </div>

          <ThermalReceipt receipt={activeReceipt} onClose={() => setActiveReceipt(null)} />
          <BluetoothPrinterModal
            open={printerModalOpen}
            onClose={() => setPrinterModalOpen(false)}
            onPrinterChange={(nextPrinter) => setSavedPrinter(nextPrinter)}
          />
        </AdminAccessGate>
      </main>
    </div>
  );
}
