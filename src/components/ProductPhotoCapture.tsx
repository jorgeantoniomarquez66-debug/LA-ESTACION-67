import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Camera, ImagePlus, Trash2, X } from 'lucide-react';
import type { ProductIconKey } from '../data/catalog';
import { captureVideoFrameToDataUrl, compressImageFileToDataUrl } from '../lib/imageUtils';
import { ProductArtwork } from './ProductArtwork';

interface ProductPhotoCaptureProps {
  photoUrl: string | null;
  fallbackIconKey?: ProductIconKey;
  productName?: string;
  onChange: (nextPhotoUrl: string | null) => void;
}

export function ProductPhotoCapture({
  photoUrl,
  fallbackIconKey = 'generico',
  productName = 'Producto',
  onChange,
}: ProductPhotoCaptureProps) {
  const [cameraOpen, setCameraOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraFallbackInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  }, []);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  useEffect(() => {
    if (!cameraOpen) return;
    let cancelled = false;

    async function bootCamera() {
      setErrorMsg('');
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraOpen(false);
        cameraFallbackInputRef.current?.click();
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 1280 },
          },
          audio: false,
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
      } catch {
        if (!cancelled) {
          setCameraOpen(false);
          setErrorMsg(
            'No se pudo abrir la cámara en vivo. Puedes tomar la foto o elegirla desde tu galería.',
          );
          cameraFallbackInputRef.current?.click();
        }
      }
    }

    void bootCamera();
    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [cameraOpen]);

  async function handleFileSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setBusy(true);
    setErrorMsg('');
    try {
      const compressed = await compressImageFileToDataUrl(file, 1000);
      onChange(compressed);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo procesar la foto seleccionada.',
      );
    } finally {
      setBusy(false);
    }
  }

  function handleCaptureSnapshot() {
    if (!videoRef.current) return;
    setBusy(true);
    setErrorMsg('');
    try {
      const dataUrl = captureVideoFrameToDataUrl(videoRef.current, 1000);
      onChange(dataUrl);
      stopCamera();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo capturar la foto.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-4">
        {/* Square Thumbnail Preview */}
        <div className="w-24 h-24 rounded-2xl border-2 border-[#D8D1BA] bg-gradient-to-b from-[#FFF9E6] to-[#F2FBF4] flex items-center justify-center overflow-hidden shrink-0">
          {photoUrl ? (
            <img
              src={photoUrl}
              alt={`Vista previa de ${productName}`}
              className="w-full h-full object-cover"
            />
          ) : (
            <ProductArtwork iconKey={fallbackIconKey} className="w-16 h-16" />
          )}
        </div>

        {/* Camera & Gallery Actions */}
        <div className="flex-1 min-w-[200px] space-y-2">
          <p className="text-xs font-bold text-[#0A2E17]">
            Foto del producto (visible en el catálogo)
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => (cameraOpen ? stopCamera() : setCameraOpen(true))}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0D7A3A] text-white text-xs font-bold rounded-xl hover:bg-[#0A622E] disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Camera className="w-4 h-4" aria-hidden="true" />
              {cameraOpen ? 'Cerrar cámara' : 'Tomar foto'}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => galleryInputRef.current?.click()}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#D8D1BA] text-[#0A2E17] text-xs font-bold rounded-xl hover:bg-[#FEF3C7] disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <ImagePlus className="w-4 h-4 text-[#0D7A3A]" aria-hidden="true" />
              Subir de galería
            </button>

            {photoUrl && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onChange(null)}
                className="min-h-[40px] inline-flex items-center gap-1 px-3 py-2 text-xs font-bold text-[#C81E1E] hover:bg-[#FEE2E2] rounded-xl transition-colors whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Quitar foto
              </button>
            )}
          </div>
          <p className="text-[11px] text-[#355340]">
            {busy
              ? 'Optimizando imagen...'
              : photoUrl
                ? 'Foto lista. Se comprimirá automáticamente para cargar rápido.'
                : 'Opcional: si no subes foto, se mostrará la ilustración del producto.'}
          </p>
        </div>
      </div>

      {/* Hidden File Inputs */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => void handleFileSelected(e)}
        className="hidden"
      />
      <input
        ref={cameraFallbackInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(e) => void handleFileSelected(e)}
        className="hidden"
      />

      {/* Live Camera Viewfinder */}
      {cameraOpen && (
        <div className="bg-[#0A2E17] rounded-2xl p-3 space-y-3 max-w-sm">
          <div className="relative rounded-xl overflow-hidden bg-black aspect-[4/3]">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCaptureSnapshot}
              className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#FDE047] text-[#0A2E17] text-sm font-bold rounded-xl hover:bg-[#FACC15] transition-colors"
            >
              <Camera className="w-4 h-4" aria-hidden="true" />
              Capturar foto
            </button>
            <button
              type="button"
              onClick={stopCamera}
              aria-label="Cancelar cámara"
              className="min-h-[44px] px-3 py-2 bg-white/15 text-white text-xs font-bold rounded-xl hover:bg-white/25 transition-colors inline-flex items-center gap-1"
            >
              <X className="w-4 h-4" aria-hidden="true" />
              Cancelar
            </button>
          </div>
        </div>
      )}

      {errorMsg && (
        <p className="text-xs font-semibold text-[#C81E1E]" role="alert">
          {errorMsg}
        </p>
      )}
    </div>
  );
}
