import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import {
  DEFAULT_PROMO_BANNERS,
  resolveCategoryLabel,
  type CatalogCategory,
  type PromoBanner,
  type PromoTheme,
} from '../data/catalog';
import { useStore } from '../context/StoreContext';

interface PromoSlideCardProps {
  title: string;
  subtitle: string;
  badgeText?: string;
  ctaLabel?: string;
  targetCategory?: string;
  theme: PromoTheme;
  imageUrl?: string;
  categories?: CatalogCategory[];
  onAction?: (categoryId: string) => void;
  compactPreview?: boolean;
}

const THEME_STYLES: Record<
  PromoTheme,
  {
    bgNoImage: string;
    scrim: string;
    eyebrow: string;
    title: string;
    subtitle: string;
    cta: string;
    border: string;
  }
> = {
  verde: {
    bgNoImage: 'bg-gradient-to-br from-[#0A2E17] via-[#0D7A3A] to-[#0E9F4A]',
    scrim: 'from-[#072613]/92 via-[#0A2E17]/75 to-[#0A2E17]/25',
    eyebrow: 'text-[#FDE047]',
    title: 'text-white',
    subtitle: 'text-[#E7F8EC]',
    cta: 'bg-[#FDE047] text-[#0A2E17] hover:bg-[#FACC15]',
    border: 'border-[#0D7A3A]/35',
  },
  amarillo: {
    bgNoImage: 'bg-gradient-to-br from-[#92400E] via-[#B45309] to-[#D97706]',
    scrim: 'from-[#451A03]/90 via-[#78350F]/72 to-[#78350F]/20',
    eyebrow: 'text-[#FEF08A]',
    title: 'text-white',
    subtitle: 'text-[#FEF9C3]',
    cta: 'bg-white text-[#0A2E17] hover:bg-[#FEF08A]',
    border: 'border-[#D97706]/40',
  },
  rojo: {
    bgNoImage: 'bg-gradient-to-br from-[#7F1D1D] via-[#B91C1C] to-[#DC2626]',
    scrim: 'from-[#450A0A]/92 via-[#7F1D1D]/74 to-[#7F1D1D]/20',
    eyebrow: 'text-[#FDE047]',
    title: 'text-white',
    subtitle: 'text-[#FEE2E2]',
    cta: 'bg-[#FDE047] text-[#0A2E17] hover:bg-white',
    border: 'border-[#C81E1E]/40',
  },
  oscuro: {
    bgNoImage: 'bg-gradient-to-br from-[#061A0E] via-[#0A2E17] to-[#134E29]',
    scrim: 'from-[#04140A]/94 via-[#0A2E17]/78 to-[#0A2E17]/25',
    eyebrow: 'text-[#86EFAC]',
    title: 'text-white',
    subtitle: 'text-[#DCFCE7]',
    cta: 'bg-[#0FA94E] text-white hover:bg-[#0D7A3A]',
    border: 'border-[#0A2E17]/40',
  },
};

export function PromoSlideCard({
  title,
  subtitle,
  badgeText,
  ctaLabel,
  targetCategory,
  theme,
  imageUrl,
  categories,
  onAction,
  compactPreview = false,
}: PromoSlideCardProps) {
  const palette = THEME_STYLES[theme] ?? THEME_STYLES.verde;
  const resolvedCta =
    ctaLabel?.trim() ||
    (targetCategory
      ? `Ver ${resolveCategoryLabel(targetCategory, categories)}`
      : '');
  const canNavigate = Boolean(targetCategory && onAction);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl sm:rounded-3xl border ${palette.border} ${
        imageUrl ? 'bg-[#082614]' : palette.bgNoImage
      } ${
        compactPreview ? 'min-h-[196px]' : 'min-h-[212px] sm:min-h-[260px] lg:min-h-[296px]'
      } flex flex-col justify-end shadow-[0_14px_34px_-16px_rgba(10,46,23,0.34)]`}
    >
      {imageUrl && (
        <>
          <img
            src={imageUrl}
            alt={title}
            decoding="async"
            draggable={false}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className={`absolute inset-0 bg-gradient-to-r ${palette.scrim}`}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent"
          />
        </>
      )}

      {!imageUrl && (
        <>
          <div
            aria-hidden="true"
            className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-[#FDE047]/10 blur-2xl pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute right-8 bottom-6 w-36 h-36 rounded-full bg-white/6 pointer-events-none"
          />
        </>
      )}

      <div
        aria-hidden="true"
        className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#FDE047]/80 via-[#FDE047]/25 to-transparent"
      />

      <div
        className={`relative z-10 w-full max-w-2xl space-y-2.5 ${
          compactPreview ? 'p-5 sm:p-6' : 'px-5 py-6 sm:px-16 sm:py-8'
        }`}
      >
        {badgeText && badgeText.trim().length > 0 && (
          <p
            className={`text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.14em] ${palette.eyebrow}`}
          >
            {badgeText.trim()}
          </p>
        )}

        <h2
          className={`font-display font-bold leading-tight ${palette.title} ${
            compactPreview ? 'text-xl sm:text-2xl' : 'text-xl sm:text-3xl'
          }`}
        >
          {title.trim() || 'Título de tu promoción'}
        </h2>

        {subtitle && subtitle.trim().length > 0 && (
          <p className={`text-xs sm:text-sm leading-relaxed line-clamp-2 max-w-xl ${palette.subtitle}`}>
            {subtitle.trim()}
          </p>
        )}

        {resolvedCta && (
          <div className="pt-1.5">
            {canNavigate ? (
              <button
                type="button"
                onClick={() => onAction?.(targetCategory!)}
                className={`min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition-colors whitespace-nowrap shadow-xs ${palette.cta}`}
              >
                {resolvedCta}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            ) : (
              <span
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-bold rounded-xl ${palette.cta}`}
              >
                {resolvedCta}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

interface PromoCarouselProps {
  onSelectCategory: (categoryId: string) => void;
}

export function PromoCarousel({ onSelectCategory }: PromoCarouselProps) {
  const { promotions, promotionPhotos, categories } = useStore();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const slides = useMemo(() => {
    const activeCloud: PromoBanner[] = promotions.filter((p) => p.active);
    if (activeCloud.length > 0) {
      return activeCloud.map((p) => ({
        ...p,
        imageUrl: promotionPhotos[p.id],
      }));
    }
    return DEFAULT_PROMO_BANNERS.map((d) => ({
      ...d,
      imageUrl: d.fallbackImage,
    }));
  }, [promotions, promotionPhotos]);

  const safeIndex = activeIndex >= slides.length ? 0 : activeIndex;

  const scrollToSlide = useCallback(
    (index: number) => {
      const container = scrollRef.current;
      if (!container || slides.length === 0) return;
      const wrapped = ((index % slides.length) + slides.length) % slides.length;
      setActiveIndex(wrapped);
      container.scrollTo({
        left: wrapped * container.clientWidth,
        behavior: 'smooth',
      });
    },
    [slides.length],
  );

  // Sync dot indicator when user swipes horizontally on touch screens
  const handleScroll = useCallback(() => {
    const container = scrollRef.current;
    if (!container || container.clientWidth === 0) return;
    const nextIdx = Math.round(container.scrollLeft / container.clientWidth);
    if (nextIdx >= 0 && nextIdx < slides.length) {
      setActiveIndex(nextIdx);
    }
  }, [slides.length]);

  // Gentle auto-advance every 6.5s when multiple slides exist and user isn't interacting
  useEffect(() => {
    if (slides.length <= 1 || isPaused) return;
    const timer = window.setInterval(() => {
      scrollToSlide(safeIndex + 1);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [slides.length, isPaused, safeIndex, scrollToSlide]);

  if (slides.length === 0) return null;

  return (
    <section
      aria-label="Anuncios y promociones"
      className="relative group"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
    >
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex overflow-x-auto snap-x snap-mandatory scroll-smooth rounded-3xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((slide) => (
          <div key={slide.id} className="w-full shrink-0 snap-center">
            <PromoSlideCard
              title={slide.title}
              subtitle={slide.subtitle}
              badgeText={slide.badgeText}
              ctaLabel={slide.ctaLabel}
              targetCategory={slide.targetCategory}
              theme={slide.theme}
              imageUrl={slide.imageUrl}
              categories={categories}
              onAction={onSelectCategory}
            />
          </div>
        ))}
      </div>

      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => scrollToSlide(safeIndex - 1)}
            aria-label="Anuncio anterior"
            className="hidden sm:flex absolute left-3.5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/90 backdrop-blur-sm hover:bg-[#FDE047] text-[#0A2E17] items-center justify-center shadow-lg ring-1 ring-[#0A2E17]/10 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => scrollToSlide(safeIndex + 1)}
            aria-label="Siguiente anuncio"
            className="hidden sm:flex absolute right-3.5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/90 backdrop-blur-sm hover:bg-[#FDE047] text-[#0A2E17] items-center justify-center shadow-lg ring-1 ring-[#0A2E17]/10 transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          <div
            className="flex items-center justify-center gap-2 mt-3"
            role="tablist"
            aria-label="Seleccionar anuncio"
          >
            {slides.map((slide, idx) => {
              const active = idx === safeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Ver anuncio ${idx + 1}: ${slide.title}`}
                  onClick={() => scrollToSlide(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    active ? 'w-8 bg-[#0E9F4A]' : 'w-2.5 bg-[#D4CCB3] hover:bg-[#0D7A3A]/55'
                  }`}
                />
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
