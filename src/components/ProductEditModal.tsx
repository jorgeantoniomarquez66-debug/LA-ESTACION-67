import { useState, type FormEvent } from 'react';
import { ScanBarcode, X } from 'lucide-react';
import {
  formatLps,
  resolveCategoryLabel,
  type Product,
  type ProductCategory,
} from '../data/catalog';
import { useStore, type UpdateProductDetailsInput } from '../context/StoreContext';
import { BarcodeQrScannerModal } from './BarcodeQrScannerModal';
import { ProductPhotoCapture } from './ProductPhotoCapture';

interface ProductEditModalProps {
  product: Product;
  existingPhotoUrl?: string;
  onClose: () => void;
  onSave: (productId: string, input: UpdateProductDetailsInput) => Promise<boolean>;
}

export function ProductEditModal({
  product,
  existingPhotoUrl,
  onClose,
  onSave,
}: ProductEditModalProps) {
  const { categories } = useStore();
  const [name, setName] = useState(product.name);
  const [description, setDescription] = useState(product.description ?? '');
  const [unit, setUnit] = useState(product.unit);
  const [category, setCategory] = useState<ProductCategory>(product.category);
  const [costPrice, setCostPrice] = useState(String(product.costPrice ?? 0));
  const [price, setPrice] = useState(String(product.price));
  const [barcode, setBarcode] = useState(product.barcode);
  const [expiryDate, setExpiryDate] = useState(product.expiryDate);

  const [photoPreview, setPhotoPreview] = useState<string | null>(existingPhotoUrl ?? null);
  const [photoDirty, setPhotoDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);

  const parsedCost = Number(costPrice) || 0;
  const parsedPrice = Number(price) || 0;
  const unitProfit = Math.round((parsedPrice - parsedCost) * 100) / 100;
  const marginPct = parsedPrice > 0 ? Math.round((unitProfit / parsedPrice) * 100) : 0;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const ok = await onSave(product.id, {
        name,
        description,
        unit,
        category,
        costPrice: parsedCost,
        price: parsedPrice,
        barcode,
        expiryDate,
        photoDataUrl: photoDirty ? photoPreview : undefined,
      });
      if (ok) {
        onClose();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0A2E17]/60 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Editar ${product.name}`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#FFFDF8] border-2 border-[#0D7A3A]/30 rounded-2xl shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-[#0D7A3A] text-white flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h3 className="font-display text-xl font-bold truncate">Editar producto</h3>
            <p className="text-xs text-[#FEF08A] truncate">
              Actualiza foto, costo de compra, precio de venta y fecha de vencimiento
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          <ProductPhotoCapture
            photoUrl={photoPreview}
            fallbackIconKey={product.iconKey}
            productName={name || product.name}
            onChange={(nextUrl) => {
              setPhotoPreview(nextUrl);
              setPhotoDirty(true);
            }}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#0A2E17]">Nombre</label>
              <input
                type="text"
                required
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-[#D8D1BA] rounded-xl text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#0A2E17]">Presentación</label>
              <input
                type="text"
                maxLength={40}
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-[#D8D1BA] rounded-xl text-sm"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="block text-xs font-bold text-[#0A2E17]">
                Descripción para el cliente (visible al tocar el producto)
              </label>
              <textarea
                rows={2}
                maxLength={240}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ej. Bolsa de café molido fresco, aroma tradicional de Honduras..."
                className="w-full px-3.5 py-2.5 bg-white border border-[#D8D1BA] rounded-xl text-sm resize-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#0A2E17]">
                Costo de compra por unidad (Lps)
              </label>
              <input
                type="number"
                required
                min={0}
                max={100000}
                step="0.01"
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-[#D8D1BA] rounded-xl font-mono text-sm tabular-nums"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#0A2E17]">
                Precio de venta por unidad (Lps)
              </label>
              <input
                type="number"
                required
                min={1}
                max={100000}
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-[#D8D1BA] rounded-xl font-mono text-sm tabular-nums"
              />
            </div>
          </div>

          {/* Live Unit Margin Preview */}
          <div
            className={`rounded-xl px-4 py-3 text-xs sm:text-sm font-bold flex flex-wrap items-center justify-between gap-2 border ${
              unitProfit < 0
                ? 'bg-[#FEE2E2] border-[#C81E1E]/35 text-[#C81E1E]'
                : 'bg-[#ECFDF5] border-[#0D7A3A]/25 text-[#0D7A3A]'
            }`}
          >
            <span>
              {unitProfit < 0
                ? 'Atención: El precio de venta es menor al costo de compra'
                : 'Ganancia estimada por unidad'}
            </span>
            <span className="font-mono tabular-nums">
              {unitProfit >= 0 ? '+' : ''}
              {formatLps(unitProfit)} · Margen {marginPct}%
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#0A2E17]">Categoría</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="w-full px-3 py-2.5 bg-white border border-[#D8D1BA] rounded-xl text-sm"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                    {cat.visible ? '' : ' (Oculta)'}
                  </option>
                ))}
                {!categories.some((c) => c.id === category) && (
                  <option value={category}>{resolveCategoryLabel(category, categories)}</option>
                )}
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
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  className="flex-1 min-w-0 px-3 py-2.5 bg-white border border-[#D8D1BA] rounded-xl font-mono text-sm"
                />
                <button
                  type="button"
                  onClick={() => setScannerOpen(true)}
                  aria-label="Escanear código de barras o QR"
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
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-[#D8D1BA] rounded-xl font-mono text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#ECE6D4]">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 text-sm font-bold text-[#355340] hover:bg-[#EFEAD8] rounded-xl transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-6 py-2 bg-[#0D7A3A] text-white text-sm font-bold rounded-xl hover:bg-[#0A622E] disabled:opacity-50 transition-colors"
            >
              {saving ? 'Guardando...' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      </div>

      <BarcodeQrScannerModal
        open={scannerOpen}
        title="Actualizar código de barras o QR"
        subtitle="Apunta al código de barras o QR para asignarlo a este producto."
        onDetected={(code) => {
          setBarcode(code.slice(0, 120));
          setScannerOpen(false);
        }}
        onClose={() => setScannerOpen(false)}
      />
    </div>
  );
}
