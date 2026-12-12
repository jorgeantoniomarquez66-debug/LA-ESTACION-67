import { useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  CalendarClock,
  Copy,
  Eye,
  EyeOff,
  Megaphone,
  Package,
  PackagePlus,
  Pencil,
  Plus,
  QrCode,
  ScanBarcode,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  EXPIRY_WARNING_DAYS,
  LOW_STOCK_THRESHOLD,
  formatExpiryBadge,
  formatLps,
  getDaysUntilExpiry,
  resolveCategoryLabel,
  type Product,
  type ProductCategory,
  type ProductIconKey,
} from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { AdminAccessGate } from './AdminAccessGate';
import { BarcodeQrScannerModal } from './BarcodeQrScannerModal';
import { CustomerHistoryDirectory } from './CustomerHistoryDirectory';
import { GerenteAdsStudio } from './GerenteAdsStudio';
import { GerenteCategoriesManager } from './GerenteCategoriesManager';
import { GerenteProfitDashboard } from './GerenteProfitDashboard';
import { GerenteStoreSettingsCard } from './GerenteStoreSettingsCard';
import { ProductArtwork } from './ProductArtwork';
import { ProductEditModal } from './ProductEditModal';
import { ProductPhotoCapture } from './ProductPhotoCapture';
import { QrInviteCard } from './QrInviteCard';

interface GerenteSectionProps {
  onChangeRole?: () => void;
}

type GerenteTab = 'resumen' | 'stock' | 'publicidad' | 'clientes' | 'vendedores';

export function GerenteSection({ onChangeRole }: GerenteSectionProps) {
  const {
    products,
    productPhotos,
    categories,
    expenses,
    promotions,
    orders,
    sales,
    hideOutOfStock,
    setHideOutOfStockSetting,
    registeredCustomers,
    vendors,
    isCloudCatalogEmpty,
    notify,
    restockProduct,
    updateProductDetails,
    createProduct,
    authorizeVendor,
    toggleVendorActive,
    removeVendor,
  } = useStore();

  const [activeTab, setActiveTab] = useState<GerenteTab>('resumen');

  // Restock form state
  const [restockId, setRestockId] = useState(products[0]?.id ?? '');
  const [restockQty, setRestockQty] = useState('10');
  const [restockExpiry, setRestockExpiry] = useState('');
  const [restocking, setRestocking] = useState(false);

  // Full product edit modal state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // New product form state
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newCostPrice, setNewCostPrice] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newStock, setNewStock] = useState('10');
  const [newUnit, setNewUnit] = useState('Unidad');
  const [newCategory, setNewCategory] = useState<ProductCategory>('despensa');
  const [newBarcode, setNewBarcode] = useState('');
  const [newExpiry, setNewExpiry] = useState('');
  const [newPhotoUrl, setNewPhotoUrl] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  // Barcode / QR scanner + duplicate product confirmation state
  const [scannerOpen, setScannerOpen] = useState(false);
  const [duplicateMatch, setDuplicateMatch] = useState<{ code: string; product: Product } | null>(
    null,
  );
  const [quickRestockQty, setQuickRestockQty] = useState('1');
  const [quickRestocking, setQuickRestocking] = useState(false);
  const newNameInputRef = useRef<HTMLInputElement | null>(null);

  // Vendor management form state
  const [vendorName, setVendorName] = useState('');
  const [vendorEmail, setVendorEmail] = useState('');
  const [savingVendor, setSavingVendor] = useState(false);

  // Out-of-stock visibility toggle busy state
  const [togglingVisibility, setTogglingVisibility] = useState(false);

  function handleScannedInventoryCode(rawCode: string) {
    const cleaned = String(rawCode ?? '').trim().slice(0, 120);
    if (!cleaned) return;
    setScannerOpen(false);

    const existing = products.find((p) => {
      const code = typeof p.barcode === 'string' ? p.barcode.trim() : '';
      return code.length > 0 && code.toLowerCase() === cleaned.toLowerCase();
    });

    if (existing) {
      setQuickRestockQty('1');
      setDuplicateMatch({ code: cleaned, product: existing });
      return;
    }

    setNewBarcode(cleaned);
    setShowAddProduct(true);
    notify(
      'success',
      'Código escaneado correctamente',
      `Código ${cleaned} listo. Completa el nombre y precio para guardarlo.`,
    );
    window.setTimeout(() => {
      newNameInputRef.current?.focus();
    }, 120);
  }

  async function handleQuickRestockDuplicate(event: FormEvent) {
    event.preventDefault();
    if (!duplicateMatch) return;
    const delta = Math.max(1, Math.floor(Number(quickRestockQty) || 0));
    setQuickRestocking(true);
    try {
      const ok = await restockProduct(
        duplicateMatch.product.id,
        delta,
        duplicateMatch.product.expiryDate,
      );
      if (ok) {
        setDuplicateMatch(null);
      }
    } finally {
      setQuickRestocking(false);
    }
  }

  const vendorPosUrl = useMemo(() => {
    if (typeof window === 'undefined') return '?modo=vendedor';
    return `${window.location.origin}${window.location.pathname}?modo=vendedor`;
  }, []);

  const activeRestockProduct = useMemo(
    () => products.find((p) => p.id === restockId) ?? products[0],
    [products, restockId],
  );

  const lowStockProducts = useMemo(
    () => products.filter((p) => p.stock <= LOW_STOCK_THRESHOLD).sort((a, b) => a.stock - b.stock),
    [products],
  );

  const expiringProducts = useMemo(() => {
    return products
      .map((product) => ({
        product,
        days: getDaysUntilExpiry(product.expiryDate),
      }))
      .filter((entry) => entry.days !== null && entry.days <= EXPIRY_WARNING_DAYS)
      .sort((a, b) => (a.days ?? 999) - (b.days ?? 999));
  }, [products]);

  const totalAlerts = lowStockProducts.length + expiringProducts.length;

  const inStockCount = useMemo(
    () => products.filter((p) => p.stock > LOW_STOCK_THRESHOLD).length,
    [products],
  );

  const totalUnitsInStock = useMemo(
    () => products.reduce((sum, p) => sum + p.stock, 0),
    [products],
  );

  const pendingOrderCount = useMemo(
    () => orders.filter((o) => o.status === 'pendiente').length,
    [orders],
  );

  const newProductMargin = useMemo(() => {
    const cost = Number(newCostPrice) || 0;
    const sell = Number(newPrice) || 0;
    const profit = Math.round((sell - cost) * 100) / 100;
    const pct = sell > 0 ? Math.round((profit / sell) * 100) : 0;
    return { cost, sell, profit, pct, hasValues: newPrice.trim() !== '' };
  }, [newCostPrice, newPrice]);

  async function handleRestock(event: FormEvent) {
    event.preventDefault();
    if (!activeRestockProduct) return;
    setRestocking(true);
    try {
      const ok = await restockProduct(
        activeRestockProduct.id,
        Number(restockQty),
        restockExpiry.trim() ? restockExpiry.trim() : undefined,
      );
      if (ok) {
        setRestockQty('10');
        setRestockExpiry('');
      }
    } finally {
      setRestocking(false);
    }
  }

  async function handleQuickRestock(productId: string, delta: number) {
    setRestocking(true);
    try {
      await restockProduct(productId, delta);
    } finally {
      setRestocking(false);
    }
  }

  async function handleCreateProduct(event: FormEvent) {
    event.preventDefault();
    setCreating(true);
    try {
      const iconByCat: Record<string, ProductIconKey> = {
        hogar: 'detergente',
        bebidas: 'soda',
        despensa: 'generico',
        panaderia: 'pan_blanco',
        snacks: 'tortillitas',
      };
      const ok = await createProduct({
        name: newName,
        description: newDescription,
        price: Number(newPrice),
        costPrice: Number(newCostPrice) || 0,
        stock: Number(newStock),
        category: newCategory,
        unit: newUnit,
        iconKey: iconByCat[newCategory] ?? 'generico',
        barcode: newBarcode,
        expiryDate: newExpiry,
        photoDataUrl: newPhotoUrl ?? undefined,
      });
      if (ok) {
        setNewName('');
        setNewDescription('');
        setNewCostPrice('');
        setNewPrice('');
        setNewStock('10');
        setNewUnit('Unidad');
        setNewBarcode('');
        setNewExpiry('');
        setNewPhotoUrl(null);
        setShowAddProduct(false);
      }
    } finally {
      setCreating(false);
    }
  }

  async function handleAddVendor(event: FormEvent) {
    event.preventDefault();
    setSavingVendor(true);
    try {
      const ok = await authorizeVendor(vendorEmail, vendorName);
      if (ok) {
        setVendorEmail('');
        setVendorName('');
      }
    } finally {
      setSavingVendor(false);
    }
  }

  async function handleCopyVendorLink() {
    try {
      await navigator.clipboard.writeText(vendorPosUrl);
      notify(
        'success',
        'Enlace de Vendedor POS copiado',
        'Envíalo a tus vendedores autorizados para que abran directo la caja POS.',
      );
    } catch {
      notify('info', 'Copia el enlace manualmente', vendorPosUrl);
    }
  }

  async function handleToggleHideOutOfStock() {
    setTogglingVisibility(true);
    try {
      await setHideOutOfStockSetting(!hideOutOfStock);
    } finally {
      setTogglingVisibility(false);
    }
  }

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#FAF7F0] text-[#0A2E17]">
      {/* Dedicated Executive Gerente Header */}
      <header className="sticky top-0 z-30 header-executive text-white pt-safe">
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#DC2626] to-[#B91C1C] ring-1 ring-[#FDE047]/45 text-[#FDE047] flex items-center justify-center shrink-0 shadow-xs">
              <BarChart3 className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="leading-tight truncate">
              <p className="font-display text-base sm:text-lg font-bold text-[#FDE047] truncate">
                Panel de Gerente · Propietario
              </p>
              <p className="text-[11px] text-white/80 truncate">
                Pulpería La Estación 67 · Finanzas, Publicidad e Inventario
              </p>
            </div>
          </div>

          {onChangeRole && (
            <button
              type="button"
              onClick={onChangeRole}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 bg-white/10 hover:bg-white/20 ring-1 ring-white/15 text-white text-xs sm:text-sm font-bold rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Cambiar perfil
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]">
        <AdminAccessGate sectionTitle="Panel de Gerente" requiredRole="admin">
          <div className="space-y-6">
            {/* Organized 5-Tab Premium Gerente Navigation */}
            <nav
              role="tablist"
              aria-label="Secciones de Gerente"
              className="surface-card flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl"
            >
              <button
                role="tab"
                type="button"
                aria-selected={activeTab === 'resumen'}
                onClick={() => setActiveTab('resumen')}
                className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-xl transition-all whitespace-nowrap ${
                  activeTab === 'resumen'
                    ? 'btn-emerald text-white'
                    : 'text-[#0A2E17] hover:bg-[#FAF7F0]'
                }`}
              >
                <BarChart3 className="w-4 h-4 shrink-0" aria-hidden="true" />
                Finanzas
              </button>

              <button
                role="tab"
                type="button"
                aria-selected={activeTab === 'stock'}
                onClick={() => setActiveTab('stock')}
                className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-xl transition-all whitespace-nowrap ${
                  activeTab === 'stock'
                    ? 'btn-emerald text-white'
                    : 'text-[#0A2E17] hover:bg-[#FAF7F0]'
                }`}
              >
                <Package className="w-4 h-4 shrink-0" aria-hidden="true" />
                Inventario y Categorías
                {totalAlerts > 0 && (
                  <span
                    className={`font-mono text-xs px-2 py-0.5 rounded-md tabular-nums ${
                      activeTab === 'stock'
                        ? 'bg-[#FDE047] text-[#0A2E17]'
                        : 'bg-[#C81E1E] text-white'
                    }`}
                  >
                    {totalAlerts}
                  </span>
                )}
              </button>

              <button
                role="tab"
                type="button"
                aria-selected={activeTab === 'publicidad'}
                onClick={() => setActiveTab('publicidad')}
                className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-xl transition-all whitespace-nowrap ${
                  activeTab === 'publicidad'
                    ? 'btn-emerald text-white'
                    : 'text-[#0A2E17] hover:bg-[#FAF7F0]'
                }`}
              >
                <Megaphone className="w-4 h-4 shrink-0" aria-hidden="true" />
                Publicidad y Envíos
                {promotions.length > 0 && (
                  <span
                    className={`font-mono text-xs px-2 py-0.5 rounded-md tabular-nums ${
                      activeTab === 'publicidad'
                        ? 'bg-[#FDE047] text-[#0A2E17]'
                        : 'bg-[#FAF7F0] text-[#0D7A3A]'
                    }`}
                  >
                    {promotions.filter((p) => p.active).length}
                  </span>
                )}
              </button>

              <button
                role="tab"
                type="button"
                aria-selected={activeTab === 'clientes'}
                onClick={() => setActiveTab('clientes')}
                className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-xl transition-all whitespace-nowrap ${
                  activeTab === 'clientes'
                    ? 'btn-emerald text-white'
                    : 'text-[#0A2E17] hover:bg-[#FAF7F0]'
                }`}
              >
                <QrCode className="w-4 h-4 shrink-0" aria-hidden="true" />
                QR y Clientes
                <span
                  className={`font-mono text-xs px-2 py-0.5 rounded-md tabular-nums ${
                    activeTab === 'clientes'
                      ? 'bg-[#FDE047] text-[#0A2E17]'
                      : 'bg-[#FAF7F0] text-[#0D7A3A]'
                  }`}
                >
                  {registeredCustomers.length}
                </span>
              </button>

              <button
                role="tab"
                type="button"
                aria-selected={activeTab === 'vendedores'}
                onClick={() => setActiveTab('vendedores')}
                className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-xl transition-all whitespace-nowrap ${
                  activeTab === 'vendedores'
                    ? 'btn-emerald text-white'
                    : 'text-[#0A2E17] hover:bg-[#FAF7F0]'
                }`}
              >
                <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
                Vendedores
                <span
                  className={`font-mono text-xs px-2 py-0.5 rounded-md tabular-nums ${
                    activeTab === 'vendedores'
                      ? 'bg-[#FDE047] text-[#0A2E17]'
                      : 'bg-[#FAF7F0] text-[#3A5643]'
                  }`}
                >
                  {vendors.length}
                </span>
              </button>
            </nav>

            {/* ================= TAB 1: FINANZAS EJECUTIVAS ================= */}
            {activeTab === 'resumen' && (
              <GerenteProfitDashboard
                sales={sales}
                expenses={expenses}
                products={products}
                productPhotos={productPhotos}
                totalUnitsInStock={totalUnitsInStock}
                inStockCount={inStockCount}
                pendingOrderCount={pendingOrderCount}
                lowStockCount={lowStockProducts.length}
                expiringCount={expiringProducts.length}
                onGoToStock={() => setActiveTab('stock')}
              />
            )}

            {/* ================= TAB 2: STOCK Y ALERTAS ================= */}
            {activeTab === 'stock' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-[#0A2E17]">
                      Inventario, Costos y Vencimientos
                    </h2>
                    <p className="text-sm text-[#355340]">
                      Agrega productos con foto, registra costo de compra y precio de venta, y
                      controla tus vencimientos.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isCloudCatalogEmpty}
                      onClick={() => setScannerOpen(true)}
                      className="btn-gold min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-[#0A2E17] text-sm font-bold rounded-xl disabled:opacity-40 whitespace-nowrap"
                    >
                      <ScanBarcode className="w-4 h-4" aria-hidden="true" />
                      Escanear código / QR
                    </button>
                    <button
                      type="button"
                      disabled={isCloudCatalogEmpty}
                      onClick={() => setShowAddProduct((v) => !v)}
                      className="btn-emerald min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-white text-sm font-bold rounded-xl disabled:opacity-40 whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      {showAddProduct ? 'Cerrar formulario' : 'Nuevo producto'}
                    </button>
                  </div>
                </div>

                {/* Collapsible Add New Product Form */}
                {showAddProduct && (
                  <section className="surface-card rounded-3xl p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="font-display text-lg font-bold text-[#0A2E17]">
                        Agregar producto nuevo al catálogo
                      </h3>
                      <button
                        type="button"
                        onClick={() => setScannerOpen(true)}
                        className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#FEF3C7] border border-[#D97706]/35 hover:bg-[#FDE047] text-[#0A2E17] text-xs font-bold rounded-xl transition-colors whitespace-nowrap"
                      >
                        <ScanBarcode className="w-4 h-4 text-[#0D7A3A]" aria-hidden="true" />
                        Escanear barras o QR
                      </button>
                    </div>

                    <ProductPhotoCapture
                      photoUrl={newPhotoUrl}
                      fallbackIconKey="generico"
                      productName={newName || 'Producto nuevo'}
                      onChange={setNewPhotoUrl}
                    />

                    <form onSubmit={handleCreateProduct} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                        <div className="space-y-1">
                          <label className="block text-xs font-bold text-[#0A2E17]">Nombre</label>
                          <input
                            ref={newNameInputRef}
                            type="text"
                            required
                            maxLength={80}
                            value={newName}
                            onChange={(e) => setNewName(e.target.value)}
                            placeholder="Ej. Manteca vegetal"
                            className="w-full px-3 py-2.5 bg-white border border-[#D8D1BA] rounded-xl text-sm"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="block text-xs font-bold text-[#0A2E17]">
                            Presentación
                          </label>
                          <input
                            type="text"
                            maxLength={40}
                            value={newUnit}
                            onChange={(e) => setNewUnit(e.target.value)}
                            placeholder="Ej. Libra / Bolsa"
                            className="w-full px-3 py-2.5 bg-white border border-[#D8D1BA] rounded-xl text-sm"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="block text-xs font-bold text-[#0A2E17]">
                            Costo compra c/u (Lps)
                          </label>
                          <input
                            type="number"
                            required
                            min={0}
                            max={100000}
                            step="0.01"
                            value={newCostPrice}
                            onChange={(e) => setNewCostPrice(e.target.value)}
                            placeholder="32"
                            className="w-full px-3 py-2.5 bg-white border border-[#D8D1BA] rounded-xl font-mono text-sm tabular-nums"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="block text-xs font-bold text-[#0A2E17]">
                            Precio venta c/u (Lps)
                          </label>
                          <input
                            type="number"
                            required
                            min={1}
                            max={100000}
                            step="0.01"
                            value={newPrice}
                            onChange={(e) => setNewPrice(e.target.value)}
                            placeholder="45"
                            className="w-full px-3 py-2.5 bg-white border border-[#D8D1BA] rounded-xl font-mono text-sm tabular-nums"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="block text-xs font-bold text-[#0A2E17]">
                            Stock inicial
                          </label>
                          <input
                            type="number"
                            required
                            min={0}
                            max={100000}
                            value={newStock}
                            onChange={(e) => setNewStock(e.target.value)}
                            className="w-full px-3 py-2.5 bg-white border border-[#D8D1BA] rounded-xl font-mono text-sm tabular-nums"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="block text-xs font-bold text-[#0A2E17]">
                            Categoría
                          </label>
                          <select
                            value={newCategory}
                            onChange={(e) => setNewCategory(e.target.value as ProductCategory)}
                            className="w-full px-3 py-2.5 bg-white border border-[#D8D1BA] rounded-xl text-sm"
                          >
                            {categories.map((cat) => (
                              <option key={cat.id} value={cat.id}>
                                {cat.name}
                                {cat.visible ? '' : ' (Oculta)'}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1">
                          <label className="block text-xs font-bold text-[#0A2E17]">
                            Código de barras / QR
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              maxLength={120}
                              value={newBarcode}
                              onChange={(e) => setNewBarcode(e.target.value)}
                              placeholder="Opcional o escanea"
                              className="flex-1 min-w-0 px-3 py-2.5 bg-white border border-[#D8D1BA] rounded-xl font-mono text-sm"
                            />
                            <button
                              type="button"
                              onClick={() => setScannerOpen(true)}
                              aria-label="Escanear código de barras o QR con cámara"
                              className="min-h-[42px] min-w-[42px] px-2.5 bg-[#ECFDF5] border border-[#0D7A3A]/30 hover:bg-[#DCFCE7] text-[#0D7A3A] rounded-xl flex items-center justify-center shrink-0 transition-colors"
                            >
                              <ScanBarcode className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="block text-xs font-bold text-[#0A2E17]">
                            Fecha de vencimiento
                          </label>
                          <input
                            type="date"
                            value={newExpiry}
                            onChange={(e) => setNewExpiry(e.target.value)}
                            className="w-full px-3 py-2.5 bg-white border border-[#D8D1BA] rounded-xl font-mono text-sm"
                          />
                        </div>

                        <div className="space-y-1 sm:col-span-2 lg:col-span-4">
                          <label className="block text-xs font-bold text-[#0A2E17]">
                            Descripción para el cliente (opcional)
                          </label>
                          <input
                            type="text"
                            maxLength={240}
                            value={newDescription}
                            onChange={(e) => setNewDescription(e.target.value)}
                            placeholder="Ej. Presentación familiar rendidora, fresca y lista para llevar"
                            className="w-full px-3 py-2.5 bg-white border border-[#D8D1BA] rounded-xl text-sm"
                          />
                        </div>
                      </div>

                      {newProductMargin.hasValues && (
                        <div
                          className={`rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold flex flex-wrap items-center justify-between gap-2 border ${
                            newProductMargin.profit < 0
                              ? 'bg-[#FEE2E2] border-[#C81E1E]/35 text-[#C81E1E]'
                              : 'bg-[#ECFDF5] border-[#0D7A3A]/25 text-[#0D7A3A]'
                          }`}
                        >
                          <span>
                            {newProductMargin.profit < 0
                              ? 'Atención: El precio de venta es menor al costo de compra'
                              : 'Ganancia estimada por unidad'}
                          </span>
                          <span className="font-mono tabular-nums">
                            {newProductMargin.profit >= 0 ? '+' : ''}
                            {formatLps(newProductMargin.profit)} · Margen {newProductMargin.pct}%
                          </span>
                        </div>
                      )}

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={creating}
                          className="min-h-[44px] py-2.5 px-6 bg-[#0FA94E] text-white text-sm font-bold rounded-xl hover:bg-[#0D7A3A] disabled:opacity-50 transition-colors whitespace-nowrap"
                        >
                          {creating ? 'Guardando...' : 'Guardar producto'}
                        </button>
                      </div>
                    </form>
                  </section>
                )}

                {/* Priority Alerts Side by Side */}
                <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                  {/* Low Stock Alert */}
                  <div className="bg-[#FEF08A] border-2 border-[#EAB308]/55 rounded-2xl overflow-hidden">
                    <div className="px-5 py-4 flex items-center justify-between gap-3 border-b border-[#CA8A04]/25">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5 text-[#B45309]" aria-hidden="true" />
                        <h3 className="font-display text-lg font-bold text-[#0A2E17]">
                          Alerta: Stock por terminarse (≤ {LOW_STOCK_THRESHOLD} u.)
                        </h3>
                      </div>
                      <span className="font-mono text-xs font-bold text-[#0A2E17] bg-white/80 px-2.5 py-1 rounded-lg tabular-nums">
                        {lowStockProducts.length}
                      </span>
                    </div>

                    <div className="p-4">
                      {lowStockProducts.length === 0 ? (
                        <p className="text-sm font-bold text-[#0D7A3A] py-3">
                          Todo en orden — ningún producto tiene stock crítico.
                        </p>
                      ) : (
                        <ul className="space-y-2.5">
                          {lowStockProducts.map((item) => (
                            <li
                              key={item.id}
                              className="bg-[#FFFDF5] border border-[#EAB308]/40 rounded-xl p-3 flex items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-10 h-10 rounded-lg bg-[#FEF9C3] flex items-center justify-center overflow-hidden shrink-0">
                                  <ProductArtwork
                                    iconKey={item.iconKey}
                                    photoUrl={productPhotos[item.id]}
                                    alt={item.name}
                                    className={productPhotos[item.id] ? 'w-10 h-10' : 'w-8 h-8'}
                                  />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-bold text-[#0A2E17] truncate">
                                    {item.name}
                                  </p>
                                  <p className="text-xs font-bold text-[#C81E1E] tabular-nums">
                                    {item.stock === 0
                                      ? 'AGOTADO (0 u.) · Reponer ya'
                                      : `Quedan ${item.stock} u. · Reponer pronto`}
                                  </p>
                                </div>
                              </div>
                              <button
                                type="button"
                                disabled={restocking || isCloudCatalogEmpty}
                                onClick={() => void handleQuickRestock(item.id, 10)}
                                className="px-3 py-2 bg-[#0D7A3A] text-white text-xs font-mono font-bold rounded-lg hover:bg-[#0A622E] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
                              >
                                +10 u.
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>

                  {/* Expiring Soon Alert */}
                  <div className="bg-[#FEE2E2] border-2 border-[#C81E1E]/35 rounded-2xl overflow-hidden">
                    <div className="px-5 py-4 flex items-center justify-between gap-3 border-b border-[#C81E1E]/20">
                      <div className="flex items-center gap-2">
                        <CalendarClock className="w-5 h-5 text-[#C81E1E]" aria-hidden="true" />
                        <h3 className="font-display text-lg font-bold text-[#0A2E17]">
                          Alerta: Productos por vencer (≤ {EXPIRY_WARNING_DAYS} días)
                        </h3>
                      </div>
                      <span className="font-mono text-xs font-bold text-[#C81E1E] bg-white/90 px-2.5 py-1 rounded-lg tabular-nums">
                        {expiringProducts.length}
                      </span>
                    </div>

                    <div className="p-4">
                      {expiringProducts.length === 0 ? (
                        <p className="text-sm font-bold text-[#0D7A3A] py-3">
                          Sin productos próximos a vencer en los próximos {EXPIRY_WARNING_DAYS} días.
                        </p>
                      ) : (
                        <ul className="space-y-2.5">
                          {expiringProducts.map(({ product }) => {
                            const badge = formatExpiryBadge(product.expiryDate);
                            return (
                              <li
                                key={product.id}
                                className="bg-[#FFFDF8] border border-[#C81E1E]/25 rounded-xl p-3 flex items-center justify-between gap-3"
                              >
                                <div className="min-w-0">
                                  <p className="text-sm font-bold text-[#0A2E17] truncate">
                                    {product.name}
                                  </p>
                                  <p
                                    className={`text-xs font-bold ${
                                      badge.severity === 'expired'
                                        ? 'text-[#C81E1E]'
                                        : 'text-[#B45309]'
                                    }`}
                                  >
                                    {badge.label} ({product.expiryDate}) · Stock: {product.stock} u.
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRestockId(product.id);
                                    setRestockExpiry(product.expiryDate);
                                    document
                                      .getElementById('agregar-stock-gerente')
                                      ?.scrollIntoView({ behavior: 'smooth' });
                                  }}
                                  className="px-3 py-2 bg-white border border-[#C81E1E]/35 text-[#C81E1E] text-xs font-bold rounded-lg hover:bg-[#C81E1E] hover:text-white transition-colors whitespace-nowrap shrink-0"
                                >
                                  Renovar lote
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  </div>
                </section>

                {/* Dónde Agregar Stock + Store Visibility Toggle */}
                <section
                  id="agregar-stock-gerente"
                  className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start scroll-mt-24"
                >
                  <div className="lg:col-span-7 surface-card rounded-3xl overflow-hidden">
                    <div className="bg-gradient-to-r from-[#08351A] via-[#0D6B33] to-[#0E9F4A] text-white px-6 py-4 flex items-center gap-2.5 border-b border-[#FDE047]/35">
                      <PackagePlus className="w-5 h-5 text-[#FDE047]" aria-hidden="true" />
                      <div>
                        <h3 className="font-display text-xl font-bold">Dónde agregar stock</h3>
                        <p className="text-xs text-[#FEF08A]">
                          Suma mercadería nueva y actualiza la fecha de vencimiento del lote.
                        </p>
                      </div>
                    </div>

                    <form onSubmit={handleRestock} className="p-6 space-y-4">
                      <div className="space-y-1">
                        <label htmlFor="restock-prod" className="block text-xs font-bold text-[#0A2E17]">
                          1. Elige el producto a surtir
                        </label>
                        <select
                          id="restock-prod"
                          value={activeRestockProduct?.id ?? ''}
                          onChange={(e) => setRestockId(e.target.value)}
                          className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border-2 border-[#D8D1BA] rounded-xl text-sm font-semibold text-[#0A2E17]"
                        >
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} — Stock actual: {p.stock} u.
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label htmlFor="restock-qty" className="block text-xs font-bold text-[#0A2E17]">
                            2. Cantidad nueva a sumar
                          </label>
                          <input
                            id="restock-qty"
                            type="number"
                            min={1}
                            max={10000}
                            required
                            value={restockQty}
                            onChange={(e) => setRestockQty(e.target.value)}
                            className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border-2 border-[#D8D1BA] rounded-xl font-mono text-sm font-bold tabular-nums"
                          />
                        </div>

                        <div className="space-y-1">
                          <label htmlFor="restock-exp" className="block text-xs font-bold text-[#0A2E17]">
                            3. Nuevo vencimiento (opcional)
                          </label>
                          <input
                            id="restock-exp"
                            type="date"
                            value={restockExpiry}
                            onChange={(e) => setRestockExpiry(e.target.value)}
                            className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border-2 border-[#D8D1BA] rounded-xl font-mono text-sm"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={restocking || isCloudCatalogEmpty}
                        className="btn-emerald w-full min-h-[48px] py-3 px-4 text-white text-sm font-bold rounded-xl disabled:opacity-45 whitespace-nowrap"
                      >
                        {restocking ? 'Actualizando stock...' : 'Sumar al inventario'}
                      </button>
                    </form>
                  </div>

                  <div className="lg:col-span-5 surface-card rounded-3xl p-6 space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <h3 className="font-display text-lg font-bold text-[#0A2E17]">
                          Visibilidad de agotados para clientes
                        </h3>
                        <p className="text-xs text-[#3A5643] leading-relaxed">
                          Los clientes nunca ven cantidades numéricas, solo{' '}
                          <strong>Disponible</strong> o <strong>Agotado</strong>. Elige qué hacer
                          cuando un producto llega a 0:
                        </p>
                      </div>
                      {hideOutOfStock ? (
                        <EyeOff className="w-6 h-6 text-[#C81E1E] shrink-0" aria-hidden="true" />
                      ) : (
                        <Eye className="w-6 h-6 text-[#0D7A3A] shrink-0" aria-hidden="true" />
                      )}
                    </div>

                    <div className="bg-[#FAF7F0] border border-[#E5DEC9] rounded-2xl p-4 space-y-3">
                      <p className="text-sm font-bold text-[#0A2E17]">
                        {hideOutOfStock
                          ? 'Modo actual: Ocultar productos agotados'
                          : 'Modo actual: Mostrar marcados como "Agotado"'}
                      </p>
                      <button
                        type="button"
                        disabled={togglingVisibility}
                        onClick={() => void handleToggleHideOutOfStock()}
                        className={`w-full min-h-[44px] px-4 py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-all whitespace-nowrap ${
                          hideOutOfStock
                            ? 'btn-emerald text-white'
                            : 'bg-gradient-to-b from-[#DC2626] to-[#B91C1C] text-white hover:brightness-105'
                        }`}
                      >
                        {hideOutOfStock ? 'Cambiar a mostrar "Agotado"' : 'Ocultar si llegan a 0'}
                      </button>
                    </div>
                  </div>
                </section>

                {/* Full Inventory Table with Photos, Purchase Cost, Selling Price, Unit Profit & Expiry */}
                <section className="surface-card rounded-3xl overflow-hidden">
                  <div className="px-6 py-4 bg-gradient-to-r from-[#08351A] via-[#0D6B33] to-[#0E9F4A] text-white flex flex-wrap items-center justify-between gap-2 border-b border-[#FDE047]/35">
                    <div className="flex items-center gap-2">
                      <Package className="w-5 h-5 text-[#FDE047]" aria-hidden="true" />
                      <h3 className="font-display text-lg font-bold">
                        Inventario completo, costos, fotos y vencimientos
                      </h3>
                    </div>
                    <span className="font-mono text-xs text-[#FEF08A] tabular-nums">
                      {products.length} productos
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-[#E7E1CE] text-xs text-[#355340] bg-[#FBF8EE]">
                          <th className="py-3 px-5 font-bold">Producto</th>
                          <th className="py-3 px-3 font-bold text-right">Costo compra</th>
                          <th className="py-3 px-3 font-bold text-right">Precio venta</th>
                          <th className="py-3 px-3 font-bold text-right">Ganancia/u.</th>
                          <th className="py-3 px-3 font-bold">Vencimiento</th>
                          <th className="py-3 px-3 font-bold text-right">Stock</th>
                          <th className="py-3 px-5 font-bold text-right">Acciones</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#ECE6D4]">
                        {products.map((item) => {
                          const low = item.stock <= LOW_STOCK_THRESHOLD;
                          const exp = formatExpiryBadge(item.expiryDate);
                          const unitProfit = Math.round((item.price - item.costPrice) * 100) / 100;

                          return (
                            <tr key={item.id} className="hover:bg-[#FEF9E7]/60 align-middle">
                              <td className="py-3 px-5">
                                <div className="flex items-center gap-3 min-w-[180px]">
                                  <div className="w-10 h-10 rounded-lg bg-[#FEF9E7] border border-[#E7E1CE] flex items-center justify-center overflow-hidden shrink-0">
                                    <ProductArtwork
                                      iconKey={item.iconKey}
                                      photoUrl={productPhotos[item.id]}
                                      alt={item.name}
                                      className={productPhotos[item.id] ? 'w-10 h-10' : 'w-8 h-8'}
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="font-bold text-[#0A2E17] truncate">{item.name}</p>
                                    <p className="text-xs text-[#355340] truncate">
                                      {resolveCategoryLabel(item.category, categories)}
                                      {item.barcode ? ` · ${item.barcode}` : ''}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-3 font-mono text-right text-[#355340] tabular-nums whitespace-nowrap">
                                {formatLps(item.costPrice)}
                              </td>
                              <td className="py-3 px-3 font-mono text-right font-semibold text-[#0A2E17] tabular-nums whitespace-nowrap">
                                {formatLps(item.price)}
                              </td>
                              <td
                                className={`py-3 px-3 font-mono text-right font-bold tabular-nums whitespace-nowrap ${
                                  unitProfit < 0 ? 'text-[#C81E1E]' : 'text-[#0D7A3A]'
                                }`}
                              >
                                {unitProfit >= 0 ? '+' : ''}
                                {formatLps(unitProfit)}
                              </td>
                              <td className="py-3 px-3 text-xs whitespace-nowrap">
                                <span
                                  className={`font-bold ${
                                    exp.severity === 'expired'
                                      ? 'text-[#C81E1E]'
                                      : exp.severity === 'soon'
                                        ? 'text-[#B45309]'
                                        : 'text-[#355340]'
                                  }`}
                                >
                                  {exp.label}
                                </span>
                              </td>
                              <td
                                className={`py-3 px-3 font-mono text-right font-bold tabular-nums ${
                                  low ? 'text-[#C81E1E]' : 'text-[#0A2E17]'
                                }`}
                              >
                                {item.stock}
                              </td>
                              <td className="py-3 px-5 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={restocking || isCloudCatalogEmpty}
                                    onClick={() => void handleQuickRestock(item.id, 5)}
                                    className="px-2.5 py-1.5 bg-[#DCFCE7] text-[#0D7A3A] text-xs font-mono font-bold rounded-lg hover:bg-[#0D7A3A] hover:text-white disabled:opacity-40 transition-colors"
                                  >
                                    +5
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isCloudCatalogEmpty}
                                    onClick={() => setEditingProduct(item)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#EFEAD8] text-[#0A2E17] text-xs font-bold rounded-lg hover:bg-[#FDE047] disabled:opacity-40 transition-colors"
                                  >
                                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                                    Editar
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* Dynamic Category Tabs Manager */}
                <GerenteCategoriesManager />
              </div>
            )}

            {/* ================= TAB 3: PUBLICIDAD, ENVÍOS Y MENSAJES ================= */}
            {activeTab === 'publicidad' && (
              <div className="space-y-6">
                <GerenteStoreSettingsCard />
                <GerenteAdsStudio />
              </div>
            )}

            {/* ================= TAB 3: QR Y CLIENTES ================= */}
            {activeTab === 'clientes' && (
              <div className="space-y-6">
                <QrInviteCard />
                <CustomerHistoryDirectory />
              </div>
            )}

            {/* ================= TAB 4: VENDEDORES ================= */}
            {activeTab === 'vendedores' && (
              <div className="space-y-6">
                {/* Direct Vendor POS Link Helper */}
                <section className="bg-[#FEF3C7] border-2 border-[#EAB308]/50 rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <h2 className="font-display text-lg font-bold text-[#0A2E17]">
                      Enlace directo para el dispositivo de Caja (Vendedor POS)
                    </h2>
                    <p className="text-xs text-[#4A3712]">
                      Abre este enlace en la tablet o computadora de caja para entrar directo al
                      Panel de Vendedor Local:
                    </p>
                    <p className="font-mono text-xs text-[#0A2E17] bg-white/90 border border-[#D97706]/25 rounded-lg px-3 py-1.5 break-all select-all mt-1.5">
                      {vendorPosUrl}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyVendorLink()}
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0A2E17] text-[#FDE047] text-xs font-bold rounded-xl hover:bg-[#144324] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Copy className="w-4 h-4" aria-hidden="true" />
                    Copiar enlace POS
                  </button>
                </section>

                {/* Authorized Vendors Management */}
                <section className="surface-card rounded-3xl overflow-hidden">
                  <div className="px-6 py-4 bg-gradient-to-r from-[#061D0F] via-[#0A2E17] to-[#114324] text-white flex items-center justify-between gap-3 border-b border-[#FDE047]/35">
                    <div className="flex items-center gap-2">
                      <Users className="w-5 h-5 text-[#FDE047]" aria-hidden="true" />
                      <div>
                        <h2 className="font-display text-lg font-bold">Vendedores Locales (POS)</h2>
                        <p className="text-xs text-white/80">
                          Solo pueden cobrar en POS, imprimir tickets y entregar pedidos.
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-xs text-[#FDE047] tabular-nums">
                      {vendors.length} autorizados
                    </span>
                  </div>

                  <div className="p-5 sm:p-6 space-y-5">
                    <form
                      onSubmit={handleAddVendor}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2.5"
                    >
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={vendorName}
                        onChange={(e) => setVendorName(e.target.value)}
                        placeholder="Nombre del vendedor"
                        className="sm:col-span-4 px-3.5 py-2.5 bg-white border border-[#D8D1BA] rounded-xl text-sm"
                      />
                      <input
                        type="email"
                        required
                        value={vendorEmail}
                        onChange={(e) => setVendorEmail(e.target.value)}
                        placeholder="correo@gmail.com"
                        className="sm:col-span-5 px-3.5 py-2.5 bg-white border border-[#D8D1BA] rounded-xl text-sm"
                      />
                      <button
                        type="submit"
                        disabled={savingVendor}
                        className="sm:col-span-3 min-h-[44px] px-4 py-2 bg-[#0FA94E] text-white text-sm font-bold rounded-xl hover:bg-[#0D7A3A] disabled:opacity-50 whitespace-nowrap"
                      >
                        {savingVendor ? 'Agregando...' : 'Autorizar'}
                      </button>
                    </form>

                    {vendors.length === 0 ? (
                      <p className="text-sm text-[#355340]">
                        Aún no has agregado vendedores locales. Agrega el correo de Google de tu
                        cajero para que entre con su propia sesión al Panel Vendedor POS.
                      </p>
                    ) : (
                      <ul className="divide-y divide-[#ECE6D4]">
                        {vendors.map((v) => (
                          <li
                            key={v.email}
                            className="py-3.5 flex flex-wrap items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-[#0A2E17] truncate">{v.name}</p>
                              <p className="text-xs text-[#355340] truncate">{v.email}</p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => void toggleVendorActive(v)}
                                className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-colors ${
                                  v.active
                                    ? 'bg-[#DCFCE7] border-[#0D7A3A]/30 text-[#0D7A3A]'
                                    : 'bg-[#F3F1E8] border-[#D8D1BA] text-[#5B6B60]'
                                }`}
                              >
                                {v.active ? 'Activo' : 'Pausado'}
                              </button>
                              <button
                                type="button"
                                onClick={() => void removeVendor(v.email)}
                                aria-label={`Eliminar vendedor ${v.name}`}
                                className="p-1.5 text-[#5B6B60] hover:text-[#C81E1E]"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </section>
              </div>
            )}
          </div>
        </AdminAccessGate>
      </main>

      {editingProduct && (
        <ProductEditModal
          product={editingProduct}
          existingPhotoUrl={productPhotos[editingProduct.id]}
          onClose={() => setEditingProduct(null)}
          onSave={updateProductDetails}
        />
      )}

      <BarcodeQrScannerModal
        open={scannerOpen}
        title="Registrar o buscar por código / QR"
        subtitle="Si el código ya existe te preguntaremos si deseas editar el producto; si es nuevo lo llenaremos automáticamente."
        onDetected={handleScannedInventoryCode}
        onClose={() => setScannerOpen(false)}
      />

      {duplicateMatch && (
        <div
          className="fixed inset-0 z-50 bg-[#061D0F]/75 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="duplicate-barcode-title"
          onClick={() => setDuplicateMatch(null)}
        >
          <div
            className="w-full sm:max-w-md bg-[#FFFDF9] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden ring-1 ring-[#FDE047]/40"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-gradient-to-r from-[#072613] via-[#0D5B2B] to-[#0D7A3A] text-white flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3
                  id="duplicate-barcode-title"
                  className="font-display text-lg font-bold leading-tight"
                >
                  Este código ya existe
                </h3>
                <p className="text-xs text-[#FEF08A] truncate font-mono mt-0.5">
                  {duplicateMatch.code}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDuplicateMatch(null)}
                aria-label="Cerrar confirmación"
                className="w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:pb-5 space-y-4">
              <div className="flex items-center gap-3.5 bg-[#FAF7F0] border border-[#E5DEC9] rounded-2xl p-3.5">
                <div className="w-14 h-14 rounded-xl bg-white ring-1 ring-[#0A2E17]/10 flex items-center justify-center overflow-hidden shrink-0">
                  <ProductArtwork
                    iconKey={duplicateMatch.product.iconKey}
                    photoUrl={productPhotos[duplicateMatch.product.id]}
                    alt={duplicateMatch.product.name}
                    className={productPhotos[duplicateMatch.product.id] ? 'w-14 h-14' : 'w-11 h-11'}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-base font-bold text-[#0A2E17] truncate">
                    {duplicateMatch.product.name}
                  </p>
                  <p className="text-xs text-[#3A5643]">
                    Precio:{' '}
                    <strong className="font-mono text-[#0D7A3A]">
                      {formatLps(duplicateMatch.product.price)}
                    </strong>{' '}
                    · Stock actual:{' '}
                    <strong className="font-mono text-[#0A2E17]">
                      {duplicateMatch.product.stock}
                    </strong>
                  </p>
                </div>
              </div>

              <p className="text-sm font-semibold text-[#0A2E17]">
                ¿Quieres editar este producto existente o sumarle stock ahora?
              </p>

              <button
                type="button"
                onClick={() => {
                  const target = duplicateMatch.product;
                  setDuplicateMatch(null);
                  setEditingProduct(target);
                }}
                className="btn-emerald w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 text-white text-sm font-bold rounded-xl"
              >
                <Pencil className="w-4 h-4" aria-hidden="true" />
                Sí, editar producto existente
              </button>

              <form
                onSubmit={handleQuickRestockDuplicate}
                className="flex items-center gap-2 bg-[#ECFDF5] border border-[#0D7A3A]/25 rounded-xl p-2"
              >
                <span className="text-xs font-bold text-[#0D7A3A] pl-1.5 whitespace-nowrap">
                  Sumar stock:
                </span>
                <input
                  type="number"
                  min={1}
                  max={10000}
                  value={quickRestockQty}
                  onChange={(e) => setQuickRestockQty(e.target.value)}
                  aria-label="Cantidad de stock a sumar"
                  className="w-20 min-h-[40px] px-2.5 py-1.5 bg-white border border-[#D8D1BA] rounded-lg font-mono text-sm font-bold text-center tabular-nums"
                />
                <button
                  type="submit"
                  disabled={quickRestocking}
                  className="btn-gold flex-1 min-h-[40px] px-3 py-1.5 text-[#0A2E17] text-xs font-bold rounded-lg disabled:opacity-50 whitespace-nowrap"
                >
                  {quickRestocking ? 'Sumando...' : '+ Sumar ahora'}
                </button>
              </form>

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const code = duplicateMatch.code;
                    setDuplicateMatch(null);
                    setNewBarcode(code);
                    setShowAddProduct(true);
                    window.setTimeout(() => newNameInputRef.current?.focus(), 120);
                  }}
                  className="text-xs font-bold text-[#3A5643] hover:text-[#0D7A3A] underline"
                >
                  Crear producto nuevo de todos modos
                </button>
                <button
                  type="button"
                  onClick={() => setDuplicateMatch(null)}
                  className="min-h-[38px] px-3.5 py-1.5 text-xs font-bold text-[#3A5643] hover:bg-[#EFEAD8] rounded-lg transition-colors"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
