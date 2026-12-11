import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, Printer, QrCode, Share2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  saveDataUrlFileCrossPlatform,
  shareDataUrlToWhatsAppCrossPlatform,
} from '../utils/nativeAndroidFiles';

export function QrInviteCard() {
  const { registeredCustomers, notify } = useStore();
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [posterOpen, setPosterOpen] = useState(false);

  const clientUrl = useMemo(() => {
    if (typeof window === 'undefined') return '?modo=cliente';
    return `${window.location.origin}${window.location.pathname}?modo=cliente`;
  }, []);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(clientUrl, {
      width: 1024,
      margin: 2,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#0A2E17',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [clientUrl]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(clientUrl);
      setCopied(true);
      notify(
        'success',
        'Enlace exclusivo de clientes copiado',
        'Los clientes entran directo a registrarse y ver solo el catálogo.',
      );
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      notify('info', 'Copia el enlace manualmente', clientUrl);
    }
  }

  function handleDownloadQr() {
    if (!qrDataUrl) return;
    const result = saveDataUrlFileCrossPlatform(
      'qr-clientes-pulperia-la-estacion-67.png',
      qrDataUrl,
      'image/png',
    );
    if (result.ok) {
      notify(
        'success',
        'QR guardado',
        result.savedPath ? `Guardado en ${result.savedPath}` : 'Imagen QR descargada.',
      );
    } else {
      notify('error', 'No se pudo guardar el QR', result.error || 'Intenta nuevamente.');
    }
  }

  async function handleShareQrWhatsApp() {
    if (!qrDataUrl) return;
    const result = await shareDataUrlToWhatsAppCrossPlatform(
      'qr-clientes-pulperia-la-estacion-67.png',
      qrDataUrl,
      `¡Haz tu pedido en Pulpería La Estación 67! Escanea el QR o entra aquí: ${clientUrl}`,
    );
    if (!result.ok) {
      notify('error', 'No se pudo compartir', result.error || 'Intenta nuevamente.');
    }
  }

  return (
    <>
      <div className="bg-[#DCFCE7] border-2 border-[#0D7A3A]/35 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#0D7A3A] text-[#FDE047] flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#0A2E17]">
                QR y enlace exclusivo para clientes
              </h2>
              <p className="text-xs text-[#14532D]">
                Solo muestra el registro y el catálogo de productos — sin acceso a Vendedor ni Gerente.
              </p>
            </div>
          </div>
          <span className="font-mono text-xs font-bold text-[#0D7A3A] bg-white px-3 py-1.5 rounded-lg border border-[#0D7A3A]/20 tabular-nums">
            {registeredCustomers.length} clientes registrados
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          {/* Scannable QR Preview */}
          <div className="md:col-span-5 flex flex-col items-center justify-center bg-white border-2 border-[#0D7A3A]/25 rounded-2xl p-4 space-y-2.5">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="Código QR para registro y catálogo de clientes de Pulpería La Estación 67"
                className="w-48 h-48 sm:w-52 sm:h-52 object-contain [image-rendering:pixelated]"
              />
            ) : (
              <div className="w-48 h-48 rounded-xl bg-[#F3EEDB] animate-pulse" />
            )}
            <p className="text-xs font-bold text-[#0D7A3A] text-center">
              Escanea con la cámara del celular
            </p>
          </div>

          {/* Link & Actions */}
          <div className="md:col-span-7 space-y-4">
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-[#14532D]">
                Enlace directo para enviar por WhatsApp:
              </p>
              <div className="bg-white border border-[#0D7A3A]/25 rounded-xl px-3.5 py-2.5 font-mono text-xs text-[#0A2E17] break-all select-all">
                {clientUrl}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-[#0D7A3A] text-white text-xs font-bold rounded-xl hover:bg-[#0A622E] transition-colors whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-[#FDE047]" aria-hidden="true" />
                    ¡Copiado!
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" aria-hidden="true" />
                    Copiar enlace
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={!qrDataUrl}
                onClick={() => void handleShareQrWhatsApp()}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-[#15803D] text-white text-xs font-bold rounded-xl hover:bg-[#166534] disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <Share2 className="w-4 h-4 text-[#FDE047]" aria-hidden="true" />
                Compartir QR
              </button>

              <button
                type="button"
                disabled={!qrDataUrl}
                onClick={handleDownloadQr}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-[#FDE047] text-[#0A2E17] text-xs font-bold rounded-xl hover:bg-[#FACC15] disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                Descargar QR
              </button>

              <button
                type="button"
                disabled={!qrDataUrl}
                onClick={() => setPosterOpen(true)}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-white border-2 border-[#0D7A3A]/30 text-[#0A2E17] text-xs font-bold rounded-xl hover:bg-[#FEF3C7] disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <Printer className="w-4 h-4 text-[#0D7A3A]" aria-hidden="true" />
                Imprimir cartel
              </button>
            </div>

            <p className="text-xs text-[#14532D] leading-relaxed bg-white/75 rounded-xl p-3 border border-[#0D7A3A]/15">
              Al abrir este QR o enlace, los clientes nuevos se registran primero para guardar su
              perfil en tu directorio y pasan automáticamente al catálogo de productos.
            </p>
          </div>
        </div>
      </div>

      {/* Printable Counter Poster Modal */}
      {posterOpen && qrDataUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Vista previa del cartel QR para mostrador"
        >
          <div className="bg-[#FFFDF8] border-2 border-[#0D7A3A]/35 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#0D7A3A] text-white">
              <span className="font-display text-base font-bold text-[#FDE047]">
                Cartel QR para mostrador
              </span>
              <button
                type="button"
                onClick={() => setPosterOpen(false)}
                aria-label="Cerrar vista previa"
                className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-white/15"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              <div
                id="qr-poster-print-area"
                className="bg-white border-4 border-[#0E9F4A] rounded-3xl p-6 text-center space-y-4"
              >
                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#C81E1E]">
                    Felices Fiestas · Barrio Naco, Cortés
                  </p>
                  <h3 className="font-display text-2xl font-bold text-[#0A2E17]">
                    Pulpería La Estación 67
                  </h3>
                  <p className="text-sm font-semibold text-[#0D7A3A]">
                    Escanea el código y haz tu pedido desde casa
                  </p>
                </div>

                <div className="inline-block p-3 bg-[#FEF9E7] border-2 border-[#EAB308]/50 rounded-2xl">
                  <img
                    src={qrDataUrl}
                    alt="Código QR Pulpería La Estación 67"
                    className="w-56 h-56 mx-auto"
                  />
                </div>

                <div className="space-y-1 text-xs text-[#355340]">
                  <p className="font-bold text-[#0A2E17] text-sm">
                    1. Escanea · 2. Regístrate una vez · 3. ¡Pide fácil!
                  </p>
                  <p>Envíos en moto en Barrio Naco · Abierto 6:00 AM a 12:00 PM</p>
                </div>
              </div>
            </div>

            <div className="px-6 pb-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPosterOpen(false)}
                className="min-h-[44px] px-4 py-2 text-sm font-bold text-[#355340] bg-[#EFEAD8] rounded-xl hover:bg-[#E2DAC2]"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 bg-[#0E9F4A] text-white text-sm font-bold rounded-xl hover:bg-[#0D7A3A] transition-colors"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                Imprimir cartel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
