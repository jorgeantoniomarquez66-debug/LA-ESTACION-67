import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import {
  Camera,
  Keyboard,
  Maximize2,
  Pause,
  Play,
  ScanBarcode,
  X,
  Zap,
  ZapOff,
} from 'lucide-react';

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

function playInventoryScanBeep() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1080, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.12);
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 260);
  } catch {
    // Ignore audio restrictions
  }
}

function safeStopAndClearScanner(scanner: Html5Qrcode | null): Promise<void> {
  if (!scanner) return Promise.resolve();
  try {
    const state = typeof scanner.getState === 'function' ? scanner.getState() : 0;
    // Html5QrcodeScannerState: NOT_STARTED = 1, SCANNING = 2, PAUSED = 3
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
        // Ignore DOM cleanup errors if modal already unmounted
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

interface BarcodeQrScannerModalProps {
  open: boolean;
  title?: string;
  subtitle?: string;
  continuous?: boolean;
  onDetected: (code: string) => void;
  onClose: () => void;
}

export function BarcodeQrScannerModal({
  open,
  title = 'Escáner de Productos',
  subtitle = 'Si el código ya existe podrás editarlo; si es nuevo se llenará automáticamente.',
  continuous = false,
  onDetected,
  onClose,
}: BarcodeQrScannerModalProps) {
  const reactId = useId();
  const regionId = `scanner-region-${reactId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const [cameraState, setCameraState] = useState<'starting' | 'active' | 'error'>('starting');
  const [errorMsg, setErrorMsg] = useState('');
  const [paused, setPaused] = useState(false);
  const [tallView, setTallView] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [lastReadBadge, setLastReadBadge] = useState('');
  const [scanFlash, setScanFlash] = useState(false);
  const [transientHint, setTransientHint] = useState('');

  const onDetectedRef = useRef(onDetected);
  const onCloseRef = useRef(onClose);
  const pausedRef = useRef(paused);
  const lastReadRef = useRef<{ code: string; at: number }>({ code: '', at: 0 });
  const closingRef = useRef(false);
  const hintTimerRef = useRef<number | null>(null);
  const manualInputRef = useRef<HTMLInputElement | null>(null);

  onDetectedRef.current = onDetected;
  onCloseRef.current = onClose;
  pausedRef.current = paused;

  const flashHint = (text: string) => {
    setTransientHint(text);
    if (hintTimerRef.current !== null) {
      window.clearTimeout(hintTimerRef.current);
    }
    hintTimerRef.current = window.setTimeout(() => {
      setTransientHint('');
    }, 1800);
  };

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    let scanner: Html5Qrcode | null = null;
    let stopPromise: Promise<void> | null = null;

    closingRef.current = false;
    setCameraState('starting');
    setErrorMsg('');
    setPaused(false);
    setTorchOn(false);
    setLastReadBadge('');
    setManualCode('');
    setScanFlash(false);
    setTransientHint('');
    lastReadRef.current = { code: '', at: 0 };

    const stopOnce = () => {
      if (!stopPromise) {
        stopPromise = safeStopAndClearScanner(scanner);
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
      setErrorMsg(
        'No se pudo inicializar la cámara. Puedes usar tu lector USB/Bluetooth o escribir el código abajo.',
      );
      return;
    }

    const handleSuccess = (decodedText: string) => {
      const cleaned = decodedText.trim();
      if (!cleaned || cancelled || closingRef.current || pausedRef.current) return;

      const now = Date.now();
      if (
        cleaned === lastReadRef.current.code &&
        now - lastReadRef.current.at < (continuous ? 1500 : 2500)
      ) {
        return;
      }
      lastReadRef.current = { code: cleaned, at: now };
      setLastReadBadge(cleaned);
      setScanFlash(true);
      playInventoryScanBeep();

      if (!continuous) {
        closingRef.current = true;
        void stopOnce().finally(() => {
          if (!cancelled) {
            onDetectedRef.current(cleaned);
          }
        });
      } else {
        window.setTimeout(() => {
          if (!cancelled) setScanFlash(false);
        }, 240);
        onDetectedRef.current(cleaned);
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

    async function bootScanner() {
      if (!scanner || cancelled) return;
      try {
        await scanner.start({ facingMode: 'environment' }, scanConfig, handleSuccess, () => {});
        if (cancelled) {
          void safeStopAndClearScanner(scanner);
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
          const backCamera =
            cameras.find((c) => /back|rear|trasera|environment/i.test(c.label)) ??
            cameras[cameras.length - 1];
          await scanner.start(backCamera.id, scanConfig, handleSuccess, () => {});
          if (cancelled) {
            void safeStopAndClearScanner(scanner);
            return;
          }
          setCameraState('active');
        } catch {
          if (!cancelled) {
            setCameraState('error');
            setErrorMsg(
              'No se pudo abrir la cámara. Puedes usar tu lector USB/Bluetooth o escribir el código abajo.',
            );
          }
        }
      }
    }

    const startTimer = window.setTimeout(() => {
      if (!cancelled) {
        void bootScanner();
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
      if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
      void stopOnce();
    };
  }, [open, regionId, continuous]);

  if (!open) return null;

  async function handleToggleTorch() {
    try {
      const container = document.getElementById(regionId);
      const video = container?.querySelector('video');
      const stream = video?.srcObject as MediaStream | null;
      const track = stream?.getVideoTracks()?.[0];
      if (!track) {
        flashHint('Cámara no lista para linterna');
        return;
      }

      const capabilities =
        typeof track.getCapabilities === 'function'
          ? (track.getCapabilities() as MediaTrackCapabilities & { torch?: boolean })
          : undefined;

      if (!capabilities?.torch) {
        flashHint('Linterna no disponible en este dispositivo');
        return;
      }

      const nextState = !torchOn;
      await track.applyConstraints({
        advanced: [{ torch: nextState } as MediaTrackConstraintSet],
      });
      setTorchOn(nextState);
    } catch {
      flashHint('No se pudo cambiar el flash');
    }
  }

  function handleManualSubmit(event: FormEvent) {
    event.preventDefault();
    const cleaned = manualCode.trim();
    if (!cleaned) return;
    setManualCode('');
    playInventoryScanBeep();
    onDetected(cleaned);
  }

  const hintText = transientHint
    ? transientHint
    : paused
      ? 'Escaneo en pausa · Toca arriba para reanudar'
      : 'Pasa el código de barras o QR frente al láser';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 sm:backdrop-blur-sm flex items-stretch sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="barcode-qr-scanner-title"
    >
      <div className="w-full h-[100dvh] sm:h-[88dvh] sm:max-h-[800px] sm:max-w-[430px] bg-[#0D1726] sm:rounded-[28px] overflow-hidden flex flex-col shadow-2xl sm:ring-1 sm:ring-white/15">
        {/* Top Dark Camera Controls Bar (same reference layout as Vendedor POS scanner) */}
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
                <span>Escaneo Activo</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setTallView((prev) => !prev)}
            className={`min-h-[36px] px-3 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              tallView
                ? 'bg-[#10B981] text-[#052E16]'
                : 'bg-white/12 hover:bg-white/18 text-white/95'
            }`}
          >
            <Maximize2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{tallView ? 'Compacto' : 'Clásico'}</span>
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

        {/* Upper Half: Full-Bleed Live Camera Viewfinder + Corner Brackets + Laser Line */}
        <div
          className={`relative w-full bg-[#090F19] overflow-hidden shrink-0 transition-[height] duration-200 ${
            tallView ? 'h-[52dvh] sm:h-[430px]' : 'h-[42dvh] sm:h-[320px]'
          }`}
        >
          <div id={regionId} className="pos-scanner-region" />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/45"
          />

          {scanFlash && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[#10B981]/35 transition-opacity duration-200"
            />
          )}

          {/* Centered Emerald Reticle Frame + Sweeping Glowing Laser Line */}
          {cameraState === 'active' && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center pb-5"
            >
              <div className="relative w-[74%] max-w-[290px] h-[54%] max-h-[156px]">
                <span className="absolute top-0 left-0 w-7 h-7 border-t-[3.5px] border-l-[3.5px] border-[#10B981] rounded-tl-md" />
                <span className="absolute top-0 right-0 w-7 h-7 border-t-[3.5px] border-r-[3.5px] border-[#10B981] rounded-tr-md" />
                <span className="absolute bottom-0 left-0 w-7 h-7 border-b-[3.5px] border-l-[3.5px] border-[#10B981] rounded-bl-md" />
                <span className="absolute bottom-0 right-0 w-7 h-7 border-b-[3.5px] border-r-[3.5px] border-[#10B981] rounded-br-md" />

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

          {cameraState === 'starting' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#0D1726]/95 text-white px-6 text-center">
              <Camera className="w-8 h-8 text-[#34D399] animate-pulse" aria-hidden="true" />
              <p className="text-xs font-semibold text-white/90">Activando cámara láser...</p>
            </div>
          )}

          {cameraState === 'error' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#0D1726] text-white px-6 text-center pb-8">
              <ScanBarcode className="w-8 h-8 text-[#FDE047]" aria-hidden="true" />
              <p className="text-xs font-semibold text-white/90 leading-relaxed max-w-xs">
                {errorMsg}
              </p>
            </div>
          )}

          {/* Floating Bottom Hint Pill */}
          <div className="absolute inset-x-3 bottom-6 z-10 flex items-center justify-center">
            <div className="px-3.5 py-1.5 rounded-full backdrop-blur-md bg-[#0D1726]/82 text-white/95 ring-1 ring-white/10 text-[11px] sm:text-xs font-semibold text-center shadow-md max-w-[90%] truncate">
              {hintText}
            </div>
          </div>
        </div>

        {/* Lower Half: White Rounded-Top Sheet */}
        <div className="relative z-20 -mt-4 flex-1 min-h-0 bg-white rounded-t-[26px] shadow-[0_-10px_28px_rgba(0,0,0,0.28)] flex flex-col overflow-hidden text-[#0F172A]">
          <div className="px-5 pt-4 pb-3 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <h3
                id="barcode-qr-scanner-title"
                className="font-display text-lg font-extrabold text-[#0F172A] leading-tight truncate"
              >
                {title}
              </h3>
              <p className="text-xs font-medium text-slate-500 mt-0.5 truncate">
                Barras (EAN / UPC / Code128) y códigos QR
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar escáner"
              className="w-9 h-9 rounded-full hover:bg-slate-100 active:bg-slate-200 text-slate-600 inline-flex items-center justify-center shrink-0 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-full bg-[#E6F8F3] text-[#0D8A6A] flex items-center justify-center mb-3 shadow-xs">
              <ScanBarcode className="w-8 h-8" aria-hidden="true" />
            </div>
            <p className="font-display text-base font-bold text-[#0F172A]">
              Escáner listo para registrar
            </p>
            <p className="text-xs text-slate-500 leading-relaxed max-w-[280px] mt-1">
              {subtitle}
            </p>

            {lastReadBadge && (
              <div className="mt-3 w-full max-w-xs bg-[#ECFDF5] border border-[#10B981]/30 rounded-xl px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#066A4A]">Último leído:</span>
                <span className="font-mono font-bold text-[#0F172A] truncate">
                  {lastReadBadge}
                </span>
              </div>
            )}
          </div>

          {/* Bottom Manual / USB Barcode Input Bar */}
          <form
            onSubmit={handleManualSubmit}
            className="px-4 pt-3 pb-[calc(0.9rem+env(safe-area-inset-bottom,0px))] bg-[#F7FAF9] border-t border-slate-200/80 space-y-2 shrink-0"
          >
            <label
              htmlFor={`${regionId}-manual`}
              className="flex items-center gap-1.5 text-xs font-bold text-slate-600"
            >
              <Keyboard className="w-3.5 h-3.5 text-[#0D7A3A]" aria-hidden="true" />
              <span>O escanear con lector USB / escribir código</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                ref={manualInputRef}
                id={`${regionId}-manual`}
                type="text"
                maxLength={120}
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="Ej. 740100100011 o QR"
                className="flex-1 min-w-0 min-h-[46px] px-3.5 py-2 bg-white border border-slate-300 rounded-2xl font-mono text-sm text-[#0F172A] focus:border-[#0D7A3A] focus:outline-none"
              />
              <button
                type="submit"
                className="btn-emerald min-h-[46px] px-4 py-2 text-white text-sm font-bold rounded-2xl whitespace-nowrap shrink-0"
              >
                Usar código
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
