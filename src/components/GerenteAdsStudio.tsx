import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Eye,
  EyeOff,
  ImagePlus,
  Megaphone,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  PROMO_THEME_LABELS,
  resolveCategoryLabel,
  type PromoBanner,
  type PromoTheme,
} from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { captureVideoFrameToDataUrl, compressImageFileToDataUrl } from '../lib/imageUtils';
import { PromoSlideCard } from './PromoCarousel';

const THEME_OPTIONS: PromoTheme[] = ['verde', 'amarillo', 'rojo', 'oscuro'];

export function GerenteAdsStudio() {
  const {
    promotions,
    promotionPhotos,
    categories,
    savePromotion,
    togglePromotionActive,
    movePromotionOrder,
    deletePromotion,
  } = useStore();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [badgeText, setBadgeText] = useState('Oferta de la semana');
  const [ctaLabel, setCtaLabel] = useState('');
  const [targetCategory, setTargetCategory] = useState('');
  const [theme, setTheme] = useState<PromoTheme>('verde');
  const [active, setActive] = useState(true);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoDirty, setPhotoDirty] = useState(false);

  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Camera & gallery upload state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraFallbackInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  }, []);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  useEffect(() => {
    if (!cameraOpen) return;
    let cancelled = false;

    async function bootCamera() {
      setPhotoError('');
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraOpen(false);
        cameraFallbackInputRef.current?.click();
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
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
          setPhotoError('No se pudo abrir la cámara en vivo. Selecciona una imagen de tu galería.');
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

  function resetEditor() {
    setEditingId(null);
    setTitle('');
    setSubtitle('');
    setBadgeText('Oferta de la semana');
    setCtaLabel('');
    setTargetCategory('');
    setTheme('verde');
    setActive(true);
    setPhotoPreview(null);
    setPhotoDirty(false);
    setPhotoError('');
    stopCamera();
  }

  function loadPromoForEdit(promo: PromoBanner) {
    setEditingId(promo.id);
    setTitle(promo.title);
    setSubtitle(promo.subtitle);
    setBadgeText(promo.badgeText);
    setCtaLabel(promo.ctaLabel);
    setTargetCategory(promo.targetCategory);
    setTheme(promo.theme);
    setActive(promo.active);
    setPhotoPreview(promotionPhotos[promo.id] ?? null);
    setPhotoDirty(false);
    setPhotoError('');
    stopCamera();
    document.getElementById('editor-anuncio-gerente')?.scrollIntoView({ behavior: 'smooth' });
  }

  async function handleFileSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setPhotoBusy(true);
    setPhotoError('');
    try {
      const compressed = await compressImageFileToDataUrl(file, 1440);
      setPhotoPreview(compressed);
      setPhotoDirty(true);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'No se pudo procesar la foto.');
    } finally {
      setPhotoBusy(false);
    }
  }

  function handleCaptureSnapshot() {
    if (!videoRef.current) return;
    setPhotoBusy(true);
    setPhotoError('');
    try {
      const compressed = captureVideoFrameToDataUrl(videoRef.current, 1440);
      setPhotoPreview(compressed);
      setPhotoDirty(true);
      stopCamera();
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'No se pudo capturar la imagen.');
    } finally {
      setPhotoBusy(false);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const ok = await savePromotion({
        id: editingId ?? undefined,
        title,
        subtitle,
        badgeText,
        ctaLabel,
        targetCategory,
        theme,
        active,
        photoDataUrl: editingId ? (photoDirty ? photoPreview : undefined) : photoPreview,
      });
      if (ok) {
        resetEditor();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(promo: PromoBanner) {
    setBusyId(promo.id);
    try {
      await togglePromotionActive(promo);
    } finally {
      setBusyId(null);
    }
  }

  async function handleMove(promoId: string, direction: 'up' | 'down') {
    setBusyId(promoId);
    try {
      await movePromotionOrder(promoId, direction);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(promoId: string) {
    setBusyId(promoId);
    try {
      const ok = await deletePromotion(promoId);
      if (ok && editingId === promoId) {
        resetEditor();
      }
    } finally {
      setBusyId(null);
    }
  }

  const activeCount = promotions.filter((p) => p.active).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#0A2E17]">
            Estudio de Publicidad y Promociones
          </h2>
          <p className="text-sm text-[#355340]">
            Sube fotografías y edita los textos de tus anuncios para mostrarlos en el carrusel
            arriba del catálogo de clientes.
          </p>
        </div>
        {editingId && (
          <button
            type="button"
            onClick={resetEditor}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 bg-[#EFEAD8] text-[#0A2E17] text-xs sm:text-sm font-bold rounded-xl hover:bg-[#FDE047] transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Crear nuevo anuncio
          </button>
        )}
      </div>

      {/* Editor + Live Preview Grid */}
      <section
        id="editor-anuncio-gerente"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start scroll-mt-24"
      >
        {/* Live Storefront Preview Column */}
        <div className="lg:col-span-5 space-y-3 lg:sticky lg:top-20">
          <div className="bg-[#FFFDF8] border-2 border-[#D8D1BA] rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#355340]">
                Vista previa en vivo (Catálogo)
              </p>
              <span className="text-xs font-bold text-[#0D7A3A]">
                {active ? 'Se publicará activo' : 'Guardado como borrador'}
              </span>
            </div>

            <PromoSlideCard
              title={title || '¡Combo desayuno fresco desde Lps 85!'}
              subtitle={
                subtitle ||
                'Escribe aquí los detalles de tu promoción, horarios o precio especial para tus vecinos.'
              }
              badgeText={badgeText}
              ctaLabel={ctaLabel}
              targetCategory={targetCategory}
              theme={theme}
              imageUrl={photoPreview ?? undefined}
              categories={categories}
              compactPreview
            />

            <p className="text-[11px] text-[#355340] leading-relaxed">
              Las fotos se ajustan automáticamente al formato panorámico con contraste optimizado
              para que tus letras siempre se lean nítidas en cualquier teléfono.
            </p>
          </div>
        </div>

        {/* Editor Form Column */}
        <div className="lg:col-span-7 bg-[#FFFDF8] border-2 border-[#0D7A3A]/30 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 bg-[#0D7A3A] text-white flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-[#FDE047]" aria-hidden="true" />
              <h3 className="font-display text-lg font-bold">
                {editingId ? 'Editar espacio publicitario' : 'Nuevo espacio publicitario'}
              </h3>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={resetEditor}
                className="text-xs font-bold text-[#FEF08A] hover:underline"
              >
                Cancelar edición
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
            {/* Photo Upload / Camera Bar */}
            <div className="bg-[#FBF8EE] border border-[#E5DEC6] rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#0A2E17]">
                  Fotografía del anuncio (cámara o galería)
                </p>
                {photoPreview && (
                  <button
                    type="button"
                    disabled={photoBusy}
                    onClick={() => {
                      setPhotoPreview(null);
                      setPhotoDirty(true);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#C81E1E] hover:underline"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Quitar foto
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={photoBusy}
                  onClick={() => (cameraOpen ? stopCamera() : setCameraOpen(true))}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0D7A3A] text-white text-xs font-bold rounded-xl hover:bg-[#0A622E] disabled:opacity-50 transition-colors"
                >
                  <Camera className="w-4 h-4" aria-hidden="true" />
                  {cameraOpen ? 'Cerrar cámara' : 'Tomar foto'}
                </button>

                <button
                  type="button"
                  disabled={photoBusy}
                  onClick={() => galleryInputRef.current?.click()}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#D8D1BA] text-[#0A2E17] text-xs font-bold rounded-xl hover:bg-[#FEF3C7] disabled:opacity-50 transition-colors"
                >
                  <ImagePlus className="w-4 h-4 text-[#0D7A3A]" aria-hidden="true" />
                  Subir de galería
                </button>

                {photoBusy && (
                  <span className="text-xs font-semibold text-[#355340]">Optimizando foto...</span>
                )}
              </div>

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

              {cameraOpen && (
                <div className="bg-[#0A2E17] rounded-xl p-3 space-y-2.5 max-w-sm">
                  <div className="relative rounded-lg overflow-hidden bg-black aspect-[16/9]">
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
                      className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-[#FDE047] text-[#0A2E17] text-xs font-bold rounded-lg hover:bg-[#FACC15]"
                    >
                      <Camera className="w-4 h-4" aria-hidden="true" />
                      Capturar imagen
                    </button>
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="min-h-[40px] px-3 py-2 bg-white/15 text-white text-xs font-bold rounded-lg hover:bg-white/25 inline-flex items-center gap-1"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                      Cerrar
                    </button>
                  </div>
                </div>
              )}

              {photoError && (
                <p className="text-xs font-semibold text-[#C81E1E]" role="alert">
                  {photoError}
                </p>
              )}
            </div>

            {/* Text Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1 sm:col-span-2">
                <label className="block text-xs font-bold text-[#0A2E17]">
                  Título principal del anuncio *
                </label>
                <input
                  type="text"
                  required
                  maxLength={90}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej. 2x1 en Snacks los viernes por la mañana"
                  className="w-full min-h-[44px] px-3.5 py-2 bg-white border border-[#D8D1BA] rounded-xl text-sm"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="block text-xs font-bold text-[#0A2E17]">
                  Mensaje o subtítulo promocional
                </label>
                <textarea
                  rows={2}
                  maxLength={200}
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Ej. Pide desde la app y te lo llevamos en moto hasta tu casa en Barrio Naco."
                  className="w-full px-3.5 py-2.5 bg-white border border-[#D8D1BA] rounded-xl text-sm resize-none"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#0A2E17]">
                  Texto destacado superior (opcional)
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={badgeText}
                  onChange={(e) => setBadgeText(e.target.value)}
                  placeholder="Ej. Solo hoy · Oferta especial"
                  className="w-full min-h-[42px] px-3.5 py-2 bg-white border border-[#D8D1BA] rounded-xl text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#0A2E17]">
                  Texto del botón (opcional)
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={ctaLabel}
                  onChange={(e) => setCtaLabel(e.target.value)}
                  placeholder="Ej. Ver oferta ahora"
                  className="w-full min-h-[42px] px-3.5 py-2 bg-white border border-[#D8D1BA] rounded-xl text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#0A2E17]">
                  Enlazar a pestaña de categoría
                </label>
                <select
                  value={targetCategory}
                  onChange={(e) => setTargetCategory(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 bg-white border border-[#D8D1BA] rounded-xl text-sm"
                >
                  <option value="">Solo informativo (sin enlace)</option>
                  <option value="todos">Todo el catálogo</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#0A2E17]">
                  Estilo de color
                </label>
                <select
                  value={theme}
                  onChange={(e) => setTheme(e.target.value as PromoTheme)}
                  className="w-full min-h-[42px] px-3 py-2 bg-white border border-[#D8D1BA] rounded-xl text-sm"
                >
                  {THEME_OPTIONS.map((t) => (
                    <option key={t} value={t}>
                      {PROMO_THEME_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#ECE6D4]">
              <label className="inline-flex items-center gap-2 text-sm font-bold text-[#0A2E17] cursor-pointer">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="w-4 h-4 accent-[#0D7A3A] rounded"
                />
                Mostrar inmediatamente en el catálogo
              </label>

              <button
                type="submit"
                disabled={saving || !title.trim()}
                className="min-h-[46px] px-6 py-2.5 bg-[#0FA94E] text-white text-sm font-bold rounded-xl hover:bg-[#0D7A3A] disabled:opacity-45 transition-colors whitespace-nowrap"
              >
                {saving
                  ? 'Guardando...'
                  : editingId
                    ? 'Guardar cambios del anuncio'
                    : 'Publicar anuncio'}
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Active & Paused Announcements Queue */}
      <section className="bg-[#FFFDF8] border-2 border-[#D8D1BA] rounded-2xl overflow-hidden">
        <div className="px-6 py-4 bg-[#0A2E17] text-white flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-[#FDE047]" aria-hidden="true" />
            <h3 className="font-display text-lg font-bold">
              Anuncios configurados en el carrusel
            </h3>
          </div>
          <span className="font-mono text-xs text-[#FDE047] tabular-nums">
            {activeCount} activos / {promotions.length} total
          </span>
        </div>

        {promotions.length === 0 ? (
          <div className="p-6 text-sm text-[#355340] space-y-1">
            <p className="font-bold text-[#0A2E17]">
              Todavía no has publicado anuncios personalizados.
            </p>
            <p>
              Mientras tanto, tus clientes ven los 2 anuncios de bienvenida por defecto (Pan
              Tostado gratis y Snacks del barrio). En cuanto publiques tu primer anuncio arriba, el
              carrusel mostrará tus propias promociones.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#ECE6D4]">
            {promotions.map((promo, index) => {
              const photo = promotionPhotos[promo.id];
              const isBusy = busyId === promo.id;

              return (
                <li
                  key={promo.id}
                  className={`p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    promo.active ? '' : 'bg-[#F8F6EE]/80'
                  }`}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-24 h-14 rounded-xl border border-[#D8D1BA] bg-[#0A2E17] overflow-hidden shrink-0 flex items-center justify-center">
                      {photo ? (
                        <img
                          src={photo}
                          alt={promo.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-[10px] font-bold text-[#FDE047] uppercase text-center px-1">
                          {PROMO_THEME_LABELS[promo.theme]}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#355340] tabular-nums">
                          #{index + 1}
                        </span>
                        <p className="text-sm sm:text-base font-bold text-[#0A2E17] truncate">
                          {promo.title}
                        </p>
                      </div>
                      {promo.subtitle && (
                        <p className="text-xs text-[#355340] line-clamp-1">{promo.subtitle}</p>
                      )}
                      <p className="text-xs text-[#355340]">
                        <span
                          className={
                            promo.active
                              ? 'text-[#0D7A3A] font-bold'
                              : 'text-[#B45309] font-bold'
                          }
                        >
                          {promo.active ? 'Activo en carrusel' : 'Pausado'}
                        </span>
                        {promo.targetCategory && (
                          <>
                            {' · '}Enlace:{' '}
                            <strong>{resolveCategoryLabel(promo.targetCategory, categories)}</strong>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={isBusy || index === 0}
                      onClick={() => void handleMove(promo.id, 'up')}
                      aria-label={`Subir anuncio ${promo.title}`}
                      className="w-9 h-9 rounded-lg border border-[#D8D1BA] bg-white text-[#0A2E17] hover:bg-[#FEF3C7] disabled:opacity-35 flex items-center justify-center"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      disabled={isBusy || index === promotions.length - 1}
                      onClick={() => void handleMove(promo.id, 'down')}
                      aria-label={`Bajar anuncio ${promo.title}`}
                      className="w-9 h-9 rounded-lg border border-[#D8D1BA] bg-white text-[#0A2E17] hover:bg-[#FEF3C7] disabled:opacity-35 flex items-center justify-center"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => loadPromoForEdit(promo)}
                      className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#EFEAD8] text-[#0A2E17] text-xs font-bold rounded-lg hover:bg-[#FDE047] transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      Editar
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleToggle(promo)}
                      className={`min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                        promo.active
                          ? 'bg-[#DCFCE7] text-[#0D7A3A] hover:bg-[#FEF3C7] hover:text-[#92400E]'
                          : 'bg-[#FEF3C7] text-[#92400E] hover:bg-[#0D7A3A] hover:text-white'
                      }`}
                    >
                      {promo.active ? (
                        <>
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          Activo
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                          Pausado
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDelete(promo.id)}
                      aria-label={`Eliminar anuncio ${promo.title}`}
                      className="w-9 h-9 rounded-lg text-[#C81E1E] hover:bg-[#FEE2E2] flex items-center justify-center transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
