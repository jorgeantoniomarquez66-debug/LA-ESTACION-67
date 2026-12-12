import { useEffect, useRef } from 'react';
import type { ProductIconKey } from '../data/catalog';
import { ProductArtwork } from './ProductArtwork';

export interface FlyRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface FlyToCartPayload {
  photoUrl?: string;
  iconKey: ProductIconKey;
  name: string;
  sourceRect: FlyRect;
}

export interface ActiveFlight extends FlyToCartPayload {
  id: number;
  targetRect: FlyRect;
}

interface FlyToCartLayerProps {
  flights: ActiveFlight[];
  onFlightComplete: (id: number) => void;
}

const FLIGHT_DURATION_MS = 500;
const THUMB_SIZE = 54;

function FlyingProductThumb({
  flight,
  onComplete,
}: {
  flight: ActiveFlight;
  onComplete: (id: number) => void;
}) {
  const elRef = useRef<HTMLDivElement | null>(null);
  const completedRef = useRef(false);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      if (!completedRef.current) {
        completedRef.current = true;
        onComplete(flight.id);
      }
      return;
    }

    const startX = flight.sourceRect.left + flight.sourceRect.width / 2 - THUMB_SIZE / 2;
    const startY = flight.sourceRect.top + flight.sourceRect.height / 2 - THUMB_SIZE / 2;
    const endX = flight.targetRect.left + flight.targetRect.width / 2 - THUMB_SIZE / 2;
    const endY = flight.targetRect.top + flight.targetRect.height / 2 - THUMB_SIZE / 2;

    // Elevated quadratic Bézier control point for a natural arc into the top-right cart
    const controlX = (startX + endX) * 0.52;
    const controlY = Math.min(startY, endY) - Math.max(72, Math.abs(endX - startX) * 0.28);

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const rawT = Math.min(1, elapsed / FLIGHT_DURATION_MS);

      // Ease-in-out cubic for snappy launch and gentle magnetic pull into the cart
      const t = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;
      const inv = 1 - t;

      const x = inv * inv * startX + 2 * inv * t * controlX + t * t * endX;
      const y = inv * inv * startY + 2 * inv * t * controlY + t * t * endY;

      // Slight pop at launch, then smoothly shrink into the cart icon
      const scale = rawT < 0.18 ? 1 + (rawT / 0.18) * 0.1 : 1.1 - ((rawT - 0.18) / 0.82) * 0.82;
      const rotate = t * 14;
      const opacity = rawT > 0.8 ? Math.max(0.15, 1 - ((rawT - 0.8) / 0.2) * 0.85) : 1;

      if (elRef.current) {
        elRef.current.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)}) rotate(${rotate.toFixed(1)}deg)`;
        elRef.current.style.opacity = opacity.toFixed(3);
      }

      if (rawT < 1) {
        rafId = window.requestAnimationFrame(step);
      } else if (!completedRef.current) {
        completedRef.current = true;
        onComplete(flight.id);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [flight, onComplete]);

  return (
    <div
      ref={elRef}
      aria-hidden="true"
      className="fixed top-0 left-0 z-[60] pointer-events-none will-change-transform rounded-2xl overflow-hidden bg-[#FFFDF9] ring-2 ring-[#FDE047] shadow-[0_12px_24px_-6px_rgba(10,46,23,0.45)] flex items-center justify-center"
      style={{
        width: `${THUMB_SIZE}px`,
        height: `${THUMB_SIZE}px`,
        opacity: 0,
      }}
    >
      {flight.photoUrl ? (
        <img
          src={flight.photoUrl}
          alt=""
          className="w-full h-full object-cover object-center"
          draggable={false}
        />
      ) : (
        <ProductArtwork iconKey={flight.iconKey} className="w-10 h-10" />
      )}
    </div>
  );
}

export function FlyToCartLayer({ flights, onFlightComplete }: FlyToCartLayerProps) {
  if (flights.length === 0) return null;

  return (
    <>
      {flights.map((flight) => (
        <FlyingProductThumb key={flight.id} flight={flight} onComplete={onFlightComplete} />
      ))}
    </>
  );
}
