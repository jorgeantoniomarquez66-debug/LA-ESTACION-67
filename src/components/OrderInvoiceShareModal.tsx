import { useEffect, useState } from 'react';
import { Download, FileImage, Share2, X } from 'lucide-react';
import type { DeliveryOrder } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { generateOrderInvoicePngDataUrl } from '../utils/orderInvoiceImage';
import {
  saveDataUrlFileCrossPlatform,
  shareDataUrlToWhatsAppCrossPlatform,
} from '../utils/nativeAndroidFiles';

interface OrderInvoiceShareModalProps {
  order: DeliveryOrder | null;
  customerPhone?: string;
  onClose: () => void;
}

export function OrderInvoiceShareModal({
  order,
  customerPhone,
  onClose,
}: OrderInvoiceShareModalProps) {
  const { products, notify } = useStore();
  const [invoiceDataUrl, setInvoiceDataUrl] = useState<string>('');
  const [sharing, setSharing] = useState(false);

  const effectivePhone = (order?.customerPhone || customerPhone || '').trim();

  useEffect(() => {
    if (!order) {
      setInvoiceDataUrl('');
      return;
    }

    try {
      const png = generateOrderInvoicePngDataUrl(order, products, effectivePhone);
      setInvoiceDataUrl(png);
    } catch {
      setInvoiceDataUrl('');
    }
  }, [order, products, effectivePhone]);

  useEffect(() => {
    if (!order) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [order, onClose]);

  if (!order) return null;

  const shortId = order.id.slice(0, 8).toUpperCase();
  const fileName = `factura-pedido-${shortId.toLowerCase()}.png`;

  async function handleShareImageWhatsApp() {
    if (!invoiceDataUrl) return;
    setSharing(true);
    try {
      // Send ONLY the invoice image with zero caption text beneath it
      const result = await shareDataUrlToWhatsAppCrossPlatform(fileName, invoiceDataUrl, '');
      if (result.ok) {
        notify(
          'success',
          'Factura lista en imagen',
          result.savedPath
            ? `Imagen guardada en ${result.savedPath}`
            : 'Se abrió la imagen de la factura sin texto para enviarla por WhatsApp.',
        );
      } else {
        notify('error', 'No se pudo compartir la factura', result.error || 'Intenta nuevamente.');
      }
    } finally {
      setSharing(false);
    }
  }

  function handleSaveImage() {
    if (!invoiceDataUrl) return;
    const result = saveDataUrlFileCrossPlatform(fileName, invoiceDataUrl, 'image/png');
    if (result.ok) {
      notify(
        'success',
        'Imagen de factura guardada',
        result.savedPath ? `Guardada en ${result.savedPath}` : 'Factura descargada en PNG.',
      );
    } else {
      notify('error', 'No se pudo guardar la imagen', result.error || 'Intenta nuevamente.');
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#061D0F]/75 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-invoice-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-[#FFFDF9] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92dvh] ring-1 ring-[#FDE047]/35"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#072613] via-[#0D5B2B] to-[#0D7A3A] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/12 ring-1 ring-[#FDE047]/45 text-[#FDE047] flex items-center justify-center shrink-0">
              <FileImage className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3
                id="order-invoice-modal-title"
                className="font-display text-base sm:text-lg font-bold truncate"
              >
                Factura del pedido
              </h3>
              <p className="text-[11px] text-[#FEF08A] truncate">
                {order.customerName}
                {effectivePhone ? ` · ${effectivePhone}` : ''} · #{shortId}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar factura"
            className="w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Image-Only Invoice Preview */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 bg-[#F5F1E6] flex flex-col items-center">
          {invoiceDataUrl ? (
            <img
              src={invoiceDataUrl}
              alt={`Factura de pedido #${shortId} de ${order.customerName}`}
              className="w-full max-w-[420px] rounded-2xl shadow-md border border-[#DFD7BF]"
            />
          ) : (
            <div className="w-full max-w-[420px] h-72 rounded-2xl bg-[#EFEAD8] animate-pulse" />
          )}
        </div>

        {/* Image-Only Share & Download Actions */}
        <div className="p-4 sm:p-5 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:pb-5 bg-[#FFFDF9] border-t border-[#E5DEC9] space-y-2.5 shrink-0">
          <button
            type="button"
            disabled={!invoiceDataUrl || sharing}
            onClick={() => void handleShareImageWhatsApp()}
            className="btn-emerald w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 text-white text-sm font-bold rounded-xl disabled:opacity-50"
          >
            <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            {sharing ? 'Preparando imagen...' : 'Enviar factura por WhatsApp'}
          </button>

          <button
            type="button"
            disabled={!invoiceDataUrl}
            onClick={handleSaveImage}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-[#FEF3C7] border border-[#D97706]/35 hover:bg-[#FDE047] text-[#0A2E17] text-xs sm:text-sm font-bold rounded-xl transition-colors whitespace-nowrap disabled:opacity-50"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            Guardar imagen PNG
          </button>
        </div>
      </div>
    </div>
  );
}
