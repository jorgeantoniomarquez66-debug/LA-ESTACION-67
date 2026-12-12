import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import {
  ArrowRight,
  Camera,
  FileText,
  Keyboard,
  Maximize2,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ScanBarcode,
  Trash2,
  X,
  Zap,
  ZapOff,
} from 'lucide-react';
import type { Product } from '../data/catalog';
import type { PosTicketItem } from '../context/StoreContext';
import { ProductArtwork } from './ProductArtwork';

const SUPPORTED_FORMATS = [
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.EAN_8,
  Html5QrcodeSupportedFormats.UPC_A,
  Html5QrcodeSupportedFormats.UPC_E,
  Html5QrcodeSupportedFormats.CODE_128,
  Html5QrcodeSupportedFormats.CODE_39,
  Html5QrcodeSupportedFormats.CODE_93,
  Html5QrcodeSupportedFormats.ITF,
  Html5QrcodeSupportedFormats.CODABAR,
  Html5QrcodeSupportedFormats.QR_CODE,
  Html5QrcodeSupportedFormats.DATA_MATRIX,
  Html5QrcodeSupportedFormats.PDF_417,
];

export interface PosScanOutcome {
  ok: boolean;
  product?: Product;
  message?: string;
}

interface VendorPosScannerModalProps {
  open: boolean;
  ticketItems: PosTicketItem[];
  productPhotos: Record<string, string>;
  ticketTotal: number;
  ticketUnitCount: number;
  onScanCode: (code: string) => PosScanOutcome;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearTicket: () => void;
  onQuote: () => void;
  onProceedToCheckout: () => void;
  onClose: () => void;
}

function formatPosMoney(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `L. ${safe.toLocaleString('es-HN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function safeStopAndClearPosScanner(scanner: Html5Qrcode | null): Promise<void> {
  if (!scanner) return Promise.resolve();
  try {
    const state = typeof scanner.getState === 'function' ? scanner.getState() : 0;
    const isRunningOrPaused = state === 2 || state === 3;
    const stopTask = isRunningOrPaused
      ? Promise.resolve()
          .then(() => scanner.stop())
          .catch(() => {})
      : Promise.resolve();

    return stopTask.finally(() => {
      try {
        scanner.clear();
      } catch {
        // Ignore DOM cleanup errors
      }
    });
  } catch {
    try {
      scanner.clear();
    } catch {
      // Ignore cleanup errors
    }
    return Promise.resolve();
  }
}

export function VendorPosScannerModal({
  open,
  ticketItems,
  productPhotos,
  ticketTotal,
  ticketUnitCount,
  onScanCode,
  onUpdateQty,
  onRemoveItem,
  onClearTicket,
  onQuote,
  onProceedToCheckout,
  onClose,
}: VendorPosScannerModalProps) {
  const reactId = useId();
  const regionId = `pos-mobile-scanner-${reactId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const [cameraState, setCameraState] = useState<'starting' | 'active' | 'error'>('starting');
  const [errorMsg, setErrorMsg] = useState('');
  const [paused, setPaused] = useState(false);
  const [mode, setMode] = useState<'continuo' | 'clasico'>('continuo');
  const [torchOn, setTorchOn] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [scanFlash, setScanFlash] = useState(false);
  const [lastScannedId, setLastScannedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: 'neutral' | 'success' | 'error';
    text: string;
  } | null>(null);

  const onScanCodeRef = useRef(onScanCode);
  const onCloseRef = useRef(onClose);
  const pausedRef = useRef(paused);
  const modeRef = useRef(mode);
  const lastReadRef = useRef<{ code: string; at: number }>({ code: '', at: 0 });
  const feedbackTimerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);

  onScanCodeRef.current = onScanCode;
  onCloseRef.current = onClose;
  pausedRef.current = paused;
  modeRef.current = mode;

  const showTransientFeedback = (tone: 'neutral' | 'success' | 'error', text: string) => {
    setFeedback({ tone, text });
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedback(null);
    }, 1800);
  };

  const triggerScanVisualFlash = () => {
    setScanFlash(true);
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
    }
    flashTimerRef.current = window.setTimeout(() => {
      setScanFlash(false);
    }, 240);
  };

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    let scanner: Html5Qrcode | null = null;
    let stopPromise: Promise<void> | null = null;

    setCameraState('starting');
    setErrorMsg('');
    setPaused(false);
    setTorchOn(false);
    setManualOpen(false);
    setManualCode('');
    setFeedback(null);
    setLastScannedId(null);
    lastReadRef.current = { code: '', at: 0 };

    const stopOnce = () => {
      if (!stopPromise) {
        stopPromise = safeStopAndClearPosScanner(scanner);
      }
      return stopPromise;
    };

    try {
      scanner = new Html5Qrcode(regionId, {
        formatsToSupport: SUPPORTED_FORMATS,
        verbose: false,
      });
    } catch {
      setCameraState('error');
      setErrorMsg('No se pudo inicializar la cámara. Usa el botón de teclado para ingresar códigos.');
      setManualOpen(true);
      return;
    }

    const handleDetectedCode = (decodedText: string) => {
      const cleaned = decodedText.trim();
      if (!cleaned || cancelled || pausedRef.current) return;

      const now = Date.now();
      const cooldown = modeRef.current === 'continuo' ? 1400 : 2000;
      if (cleaned === lastReadRef.current.code && now - lastReadRef.current.at < cooldown) {
        return;
      }
      lastReadRef.current = { code: cleaned, at: now };

      const outcome = onScanCodeRef.current(cleaned);
      if (outcome.ok && outcome.product) {
        triggerScanVisualFlash();
        setLastScannedId(outcome.product.id);
        showTransientFeedback(
          'success',
          `+1 ${outcome.product.name} · ${formatPosMoney(outcome.product.price)}`,
        );
        if (modeRef.current === 'clasico') {
          setPaused(true);
        }
      } else {
        showTransientFeedback('error', outcome.message || `Código no encontrado: ${cleaned}`);
      }
    };

    const scanConfig = {
      fps: 14,
      qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
        const boxW = Math.max(180, Math.min(300, Math.round(viewfinderWidth * 0.76)));
        const boxH = Math.max(105, Math.min(180, Math.round(viewfinderHeight * 0.56)));
        return { width: boxW, height: boxH };
      },
    };

    async function bootCamera() {
      if (!scanner || cancelled) return;
      try {
        await scanner.start({ facingMode: 'environment' }, scanConfig, handleDetectedCode, () => {});
        if (cancelled) {
          void safeStopAndClearPosScanner(scanner);
          return;
        }
        setCameraState('active');
      } catch {
        if (cancelled || !scanner) return;
        try {
          const cameras = await Html5Qrcode.getCameras();
          if (cancelled || !scanner) return;
          if (!cameras || cameras.length === 0) {
            throw new Error('No se encontró cámara disponible.');
          }
          const rearCamera =
            cameras.find((c) => /back|rear|trasera|environment/i.test(c.label)) ??
            cameras[cameras.length - 1];
          await scanner.start(rearCamera.id, scanConfig, handleDetectedCode, () => {});
          if (cancelled) {
            void safeStopAndClearPosScanner(scanner);
            return;
          }
          setCameraState('active');
        } catch {
          if (!cancelled) {
            setCameraState('error');
            setErrorMsg('No se pudo activar la cámara. Usa el botón de teclado para ingresar códigos.');
            setManualOpen(true);
          }
        }
      }
    }

    const startTimer = window.setTimeout(() => {
      if (!cancelled) {
        void bootCamera();
      }
    }, 90);

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onCloseRef.current();
      }
    }
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      cancelled = true;
      window.clearTimeout(startTimer);
      window.removeEventListener('keydown', handleKeyDown);
      if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current);
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      void stopOnce();
    };
  }, [open, regionId]);

  if (!open) return null;

  async function handleToggleTorch() {
    try {
      const container = document.getElementById(regionId);
      const video = container?.querySelector('video');
      const stream = video?.srcObject as MediaStream | null;
      const track = stream?.getVideoTracks()?.[0];
      if (!track) {
        showTransientFeedback('neutral', 'Cámara no lista para linterna');
        return;
      }

      const capabilities =
        typeof track.getCapabilities === 'function'
          ? (track.getCapabilities() as MediaTrackCapabilities & { torch?: boolean })
          : undefined;

      if (!capabilities?.torch) {
        showTransientFeedback('neutral', 'Linterna no disponible en este dispositivo');
        return;
      }

      const nextState = !torchOn;
      await track.applyConstraints({
        advanced: [{ torch: nextState } as MediaTrackConstraintSet],
      });
      setTorchOn(nextState);
    } catch {
      showTransientFeedback('neutral', 'No se pudo cambiar el flash');
    }
  }

  function handleManualSubmit(event: FormEvent) {
    event.preventDefault();
    const cleaned = manualCode.trim();
    if (!cleaned) return;
    setManualCode('');
    const outcome = onScanCode(cleaned);
    if (outcome.ok && outcome.product) {
      triggerScanVisualFlash();
      setLastScannedId(outcome.product.id);
      showTransientFeedback(
        'success',
        `+1 ${outcome.product.name} · ${formatPosMoney(outcome.product.price)}`,
      );
    } else {
      showTransientFeedback('error', outcome.message || `Código no encontrado: ${cleaned}`);
    }
  }

  const hintText = feedback
    ? feedback.text
    : paused
      ? mode === 'clasico'
        ? 'Producto leído · Toca Reanudar para escanear otro'
        : 'Escaneo en pausa · Toca arriba para continuar'
      : mode === 'continuo'
        ? 'Pasa los productos uno tras otro frente al láser'
        : 'Apunta el código dentro del recuadro para escanear';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 sm:backdrop-blur-sm flex items-stretch sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Escáner móvil de venta"
    >
      <div className="w-full h-[100dvh] sm:h-[90dvh] sm:max-h-[820px] sm:max-w-[430px] bg-[#0D1726] sm:rounded-[28px] overflow-hidden flex flex-col shadow-2xl sm:ring-1 sm:ring-white/15">
        {/* Top Dark Camera Controls Bar (matches reference layout) */}
        <div className="bg-[#0D1726] text-white pt-safe px-3 pb-2.5 pt-2.5 flex items-center justify-between gap-2 shrink-0 z-20">
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar escáner"
            className="w-10 h-10 rounded-full hover:bg-white/10 active:bg-white/20 inline-flex items-center justify-center text-white shrink-0 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => setPaused((prev) => !prev)}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-all border ${
              paused
                ? 'bg-amber-500/20 border-amber-400/80 text-amber-200'
                : 'bg-[#0C332B] border-[#10B981]/80 text-white shadow-[0_0_16px_-4px_rgba(16,185,129,0.55)]'
            }`}
          >
            {paused ? (
              <>
                <Play className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                <span>Reanudar</span>
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                <span>Escaneo Continuo</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setMode((prev) => (prev === 'continuo' ? 'clasico' : 'continuo'));
              setPaused(false);
            }}
            className={`min-h-[36px] px-3 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              mode === 'clasico'
                ? 'bg-[#10B981] text-[#052E16]'
                : 'bg-white/12 hover:bg-white/18 text-white/95'
            }`}
          >
            <Maximize2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{mode === 'continuo' ? 'Clásico' : 'Continuo'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleToggleTorch()}
            aria-label={torchOn ? 'Apagar flash' : 'Encender flash'}
            aria-pressed={torchOn}
            className={`w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0 transition-colors ${
              torchOn
                ? 'bg-[#FDE047] text-[#0A2E17]'
                : 'hover:bg-white/10 active:bg-white/20 text-white'
            }`}
          >
            {torchOn ? <Zap className="w-5 h-5" /> : <ZapOff className="w-5 h-5" />}
          </button>
        </div>

        {/* Upper Half: Live Camera Viewfinder + Corner Brackets + Laser Line */}
        <div
          className={`relative w-full bg-[#090F19] overflow-hidden shrink-0 transition-[height] duration-200 ${
            mode === 'clasico' ? 'h-[52dvh] sm:h-[440px]' : 'h-[41dvh] sm:h-[320px]'
          }`}
        >
          <div id={regionId} className="pos-scanner-region" />

          {/* Subtle vignette for clear laser contrast */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/45"
          />

          {/* Successful scan emerald flash */}
          {scanFlash && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[#10B981]/30 transition-opacity duration-200"
            />
          )}

          {/* Centered Emerald Reticle Frame + Sweeping Laser Line */}
          {cameraState === 'active' && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center pb-5"
            >
              <div className="relative w-[74%] max-w-[290px] h-[54%] max-h-[156px]">
                {/* Top-Left Bracket */}
                <span className="absolute top-0 left-0 w-7 h-7 border-t-[3.5px] border-l-[3.5px] border-[#10B981] rounded-tl-md" />
                {/* Top-Right Bracket */}
                <span className="absolute top-0 right-0 w-7 h-7 border-t-[3.5px] border-r-[3.5px] border-[#10B981] rounded-tr-md" />
                {/* Bottom-Left Bracket */}
                <span className="absolute bottom-0 left-0 w-7 h-7 border-b-[3.5px] border-l-[3.5px] border-[#10B981] rounded-bl-md" />
                {/* Bottom-Right Bracket */}
                <span className="absolute bottom-0 right-0 w-7 h-7 border-b-[3.5px] border-r-[3.5px] border-[#10B981] rounded-br-md" />

                {/* Horizontal Glowing Emerald Laser Line */}
                <div className="absolute inset-x-3 top-1/2 -translate-y-1/2 flex items-center justify-center">
                  <div
                    className={`w-full h-[2.5px] rounded-full bg-gradient-to-r from-[#10B981]/10 via-[#34D399] to-[#10B981]/10 shadow-[0_0_12px_2px_rgba(52,211,153,0.85)] ${
                      paused ? 'opacity-35' : 'animate-scanner-laser'
                    }`}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Camera Starting State */}
          {cameraState === 'starting' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#0D1726]/95 text-white px-6 text-center">
              <Camera className="w-8 h-8 text-[#34D399] animate-pulse" aria-hidden="true" />
              <p className="text-xs font-semibold text-white/90">Activando cámara láser...</p>
            </div>
          )}

          {/* Camera Error Fallback */}
          {cameraState === 'error' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#0D1726] text-white px-6 text-center pb-8">
              <ScanBarcode className="w-8 h-8 text-[#FDE047]" aria-hidden="true" />
              <p className="text-xs font-semibold text-white/90 leading-relaxed max-w-xs">
                {errorMsg}
              </p>
            </div>
          )}

          {/* Floating Bottom Hint Pill + Discreet Manual Keyboard Toggle */}
          <div className="absolute inset-x-3 bottom-6 z-10 flex items-center justify-center gap-2">
            <div
              className={`px-3.5 py-1.5 rounded-full backdrop-blur-md text-[11px] sm:text-xs font-semibold text-center shadow-md max-w-[82%] truncate ${
                feedback?.tone === 'success'
                  ? 'bg-[#065F46]/92 text-[#D1FAE5] ring-1 ring-[#34D399]/60'
                  : feedback?.tone === 'error'
                    ? 'bg-[#991B1B]/92 text-white ring-1 ring-red-400/60'
                    : 'bg-[#0D1726]/82 text-white/95 ring-1 ring-white/10'
              }`}
            >
              {hintText}
            </div>

            <button
              type="button"
              onClick={() => setManualOpen((prev) => !prev)}
              aria-label="Ingresar código manual o USB"
              aria-expanded={manualOpen}
              className={`w-8 h-8 rounded-full backdrop-blur-md inline-flex items-center justify-center shrink-0 transition-colors ${
                manualOpen
                  ? 'bg-[#FDE047] text-[#0A2E17]'
                  : 'bg-[#0D1726]/82 text-white/90 hover:bg-[#0D1726] ring-1 ring-white/15'
              }`}
            >
              <Keyboard className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Lower Half: White Rounded-Top Sheet — "Carrito de Venta" */}
        <div className="relative z-20 -mt-4 flex-1 min-h-0 bg-white rounded-t-[26px] shadow-[0_-10px_28px_rgba(0,0,0,0.28)] flex flex-col overflow-hidden text-[#0F172A]">
          {/* Sheet Header */}
          <div className="px-5 pt-4 pb-3 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <h2 className="font-display text-lg font-extrabold text-[#0F172A] leading-tight">
                Carrito de Venta
              </h2>
              <p className="text-xs font-medium text-slate-500 mt-0.5 tabular-nums">
                {ticketUnitCount} {ticketUnitCount === 1 ? 'producto' : 'productos'}
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {ticketItems.length > 0 && (
                <button
                  type="button"
                  onClick={onClearTicket}
                  className="min-h-[36px] px-2.5 py-1 rounded-xl text-xs font-bold text-slate-500 hover:text-[#C81E1E] hover:bg-red-50 inline-flex items-center gap-1 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  Vaciar
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Minimizar escáner y volver a Caja"
                className="w-9 h-9 rounded-full hover:bg-slate-100 active:bg-slate-200 text-slate-600 inline-flex items-center justify-center transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Optional Manual / USB Scanner Input Bar */}
          {manualOpen && (
            <form
              onSubmit={handleManualSubmit}
              className="px-4 py-2.5 bg-[#F4F8F6] border-b border-slate-200/80 flex items-center gap-2 shrink-0"
            >
              <input
                type="text"
                autoFocus
                maxLength={120}
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="Escanea con USB o escribe código/nombre..."
                className="flex-1 min-w-0 min-h-[40px] px-3 py-1.5 bg-white border border-slate-300 rounded-xl font-mono text-xs sm:text-sm text-[#0F172A] focus:border-[#0D7A3A] focus:outline-none"
              />
              <button
                type="submit"
                className="btn-emerald min-h-[40px] px-3.5 py-1.5 text-white text-xs font-bold rounded-xl whitespace-nowrap shrink-0"
              >
                Agregar
              </button>
            </form>
          )}

          {/* Live Scanned Cart Items List OR Empty Ready State */}
          <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3">
            {ticketItems.length === 0 ? (
              <div className="h-full min-h-[160px] flex flex-col items-center justify-center text-center px-4 py-4">
                <div className="w-16 h-16 rounded-full bg-[#E6F8F3] text-[#0D8A6A] flex items-center justify-center mb-3 shadow-xs">
                  <ScanBarcode className="w-8 h-8" aria-hidden="true" />
                </div>
                <p className="font-display text-base font-bold text-[#0F172A]">
                  Carrito listo para escanear
                </p>
                <p className="text-xs text-slate-400 leading-relaxed max-w-[260px] mt-1">
                  Apunta cualquier producto arriba y se irá agregando aquí automáticamente sin
                  tocar botones.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {[...ticketItems].reverse().map(({ product, quantity }) => {
                  const isNewest = lastScannedId === product.id;
                  const photoUrl = productPhotos[product.id];
                  return (
                    <li
                      key={product.id}
                      className={`py-2.5 px-2 -mx-2 rounded-2xl flex items-center justify-between gap-2.5 transition-colors ${
                        isNewest ? 'bg-[#ECFDF5]' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div className="w-11 h-11 rounded-xl bg-[#FAF7F0] border border-slate-200/80 flex items-center justify-center overflow-hidden shrink-0">
                          <ProductArtwork
                            iconKey={product.iconKey}
                            photoUrl={photoUrl}
                            alt={product.name}
                            className={photoUrl ? 'w-11 h-11' : 'w-8 h-8'}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-[#0F172A] truncate leading-tight">
                            {product.name}
                          </p>
                          <p className="font-mono text-xs text-slate-500 tabular-nums mt-0.5">
                            {formatPosMoney(product.price)} × {quantity} ={' '}
                            <strong className="text-[#066A4A]">
                              {formatPosMoney(product.price * quantity)}
                            </strong>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, -1)}
                          aria-label={`Restar ${product.name}`}
                          className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 inline-flex items-center justify-center"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-6 text-center font-mono text-sm font-bold text-[#0F172A] tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, 1)}
                          disabled={quantity >= product.stock}
                          aria-label={`Sumar ${product.name}`}
                          className="w-8 h-8 rounded-lg bg-[#0D7A3A] hover:bg-[#0B6630] text-white inline-flex items-center justify-center disabled:opacity-40"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(product.id)}
                          aria-label={`Quitar ${product.name}`}
                          className="w-8 h-8 rounded-lg text-slate-400 hover:text-[#C81E1E] hover:bg-red-50 inline-flex items-center justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Sticky Bottom Totals + Cotizar / Proceder al Cobro Footer */}
          <div className="px-4 pt-3 pb-[calc(0.9rem+env(safe-area-inset-bottom,0px))] bg-[#F7FAF9] border-t border-slate-200/80 space-y-3 shrink-0">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <span className="text-sm font-bold text-slate-600">Total a Cobrar:</span>
              <span className="font-mono text-2xl font-extrabold text-[#066A4A] tabular-nums tracking-tight">
                {formatPosMoney(ticketTotal)}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={ticketItems.length === 0}
                onClick={onQuote}
                className="min-h-[48px] px-4 rounded-2xl bg-[#EBF1F0] hover:bg-[#DDE7E5] text-[#475569] disabled:opacity-55 text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
              >
                <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Cotizar</span>
              </button>

              <button
                type="button"
                disabled={ticketItems.length === 0}
                onClick={onProceedToCheckout}
                className={`flex-1 min-h-[48px] px-4 rounded-2xl text-sm sm:text-[15px] font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-all ${
                  ticketItems.length === 0
                    ? 'bg-[#86BCAE] text-white/90 cursor-not-allowed'
                    : 'bg-gradient-to-r from-[#0D7A3A] to-[#0E9F4A] text-white shadow-[0_8px_20px_-6px_rgba(13,122,58,0.5)] hover:brightness-105 active:scale-[0.99]'
                }`}
              >
                <span>Proceder al Cobro</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
