import type { ProductIconKey } from '../data/catalog';

interface ProductArtworkProps {
  iconKey: ProductIconKey;
  photoUrl?: string;
  alt?: string;
  className?: string;
}

export function ProductArtwork({
  iconKey,
  photoUrl,
  alt = 'Producto',
  className = 'w-20 h-20',
}: ProductArtworkProps) {
  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt={alt}
        loading="lazy"
        decoding="async"
        draggable={false}
        className={`${className} object-cover object-center rounded-xl`}
      />
    );
  }

  switch (iconKey) {
    case 'papel':
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          <rect x="16" y="32" width="64" height="44" rx="10" fill="#FFFFFF" stroke="#0A2E17" strokeWidth="2.2" />
          <rect x="16" y="46" width="64" height="18" fill="#0FA94E" stroke="#0A2E17" strokeWidth="2" />
          <ellipse cx="32" cy="32" rx="11" ry="5" fill="#F8FAFC" stroke="#0A2E17" strokeWidth="2" />
          <ellipse cx="48" cy="32" rx="11" ry="5" fill="#F8FAFC" stroke="#0A2E17" strokeWidth="2" />
          <ellipse cx="64" cy="32" rx="11" ry="5" fill="#F8FAFC" stroke="#0A2E17" strokeWidth="2" />
          <ellipse cx="32" cy="32" rx="3.5" ry="1.6" fill="#D1D5DB" />
          <ellipse cx="48" cy="32" rx="3.5" ry="1.6" fill="#D1D5DB" />
          <ellipse cx="64" cy="32" rx="3.5" ry="1.6" fill="#D1D5DB" />
          <path d="M32 55h32" stroke="#FDE047" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'detergente':
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          <path d="M25 24h46l5 50c.3 3.2-2.2 6-5.5 6h-45c-3.3 0-5.8-2.8-5.5-6l5-50Z" fill="#0EA5E9" stroke="#0A2E17" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M25 24h46l-2.5-8h-41L25 24Z" fill="#FDE047" stroke="#0A2E17" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="48" cy="51" r="15" fill="#FFFFFF" stroke="#0A2E17" strokeWidth="2" />
          <circle cx="42" cy="48" r="4.5" fill="#38BDF8" />
          <circle cx="54" cy="54" r="3.5" fill="#FDE047" />
          <circle cx="52" cy="44" r="2.5" fill="#0FA94E" />
        </svg>
      );
    case 'cloro':
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          <rect x="40" y="13" width="16" height="9" rx="2.5" fill="#C81E1E" stroke="#0A2E17" strokeWidth="2.2" />
          <path d="M39 22h18l8 14v39c0 3.3-2.7 6-6 6H35c-3.3 0-6-2.7-6-6V36l10-14Z" fill="#FDE047" stroke="#0A2E17" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M58 30h8c3.3 0 6 2.7 6 6v12c0 3.3-2.7 6-6 6h-2" stroke="#0A2E17" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="35" y="42" width="24" height="26" rx="4" fill="#FFFFFF" stroke="#0A2E17" strokeWidth="2" />
          <path d="M47 48c3.5 5 6 8.2 6 11a6 6 0 1 1-12 0c0-2.8 2.5-6 6-11Z" fill="#0EA5E9" stroke="#0A2E17" strokeWidth="1.6" />
        </svg>
      );
    case 'soda':
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          <rect x="41" y="11" width="14" height="8" rx="2.5" fill="#C81E1E" stroke="#0A2E17" strokeWidth="2.2" />
          <path d="M42 19h12l3.5 11c4.5 4.2 6.5 9.5 6.5 16v28c0 5-3.2 8-8 8H40c-4.8 0-8-3-8-8V46c0-6.5 2-11.8 6.5-16L42 19Z" fill="#3B1A14" stroke="#0A2E17" strokeWidth="2.2" strokeLinejoin="round" />
          <rect x="32" y="45" width="32" height="18" fill="#C81E1E" stroke="#0A2E17" strokeWidth="2" />
          <path d="M37 54c5-3.5 17-3.5 22 0" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M39 33v7" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'huevos':
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          <ellipse cx="30" cy="43" rx="10" ry="13" fill="#F6C89F" stroke="#0A2E17" strokeWidth="2.2" />
          <ellipse cx="48" cy="40" rx="10" ry="13" fill="#E39D68" stroke="#0A2E17" strokeWidth="2.2" />
          <ellipse cx="66" cy="43" rx="10" ry="13" fill="#FAD9BA" stroke="#0A2E17" strokeWidth="2.2" />
          <path d="M16 51h64l-5.5 22c-.7 2.8-3 4.5-5.8 4.5H27.3c-2.8 0-5.1-1.7-5.8-4.5L16 51Z" fill="#D6C2A3" stroke="#0A2E17" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M33 51v26M48 51v26M63 51v26" stroke="#0A2E17" strokeOpacity="0.28" strokeWidth="2" />
        </svg>
      );
    case 'pan_tostado':
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          <path d="M24 38c-4.5-8 1-17 11-17h26c10 0 15.5 9 11 17v32c0 3.8-3.2 6.5-7 6.5H31c-3.8 0-7-2.7-7-6.5V38Z" fill="#D97706" stroke="#0A2E17" strokeWidth="2.2" />
          <path d="M31 41c-2.8-5.2 1-12 7.5-12h19c6.5 0 10.3 6.8 7.5 12v25c0 2.2-2 4-4.2 4H35.2c-2.2 0-4.2-1.8-4.2-4V41Z" fill="#FDE68A" stroke="#92400E" strokeWidth="1.8" />
          <path d="M39 46l18-6M38 56l20-7" stroke="#B45309" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'pan_molde':
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          <path d="M19 44c0-11 8.5-19 19-19h22c10.5 0 19 8 19 19v24c0 4.5-3.5 8-8 8H27c-4.5 0-8-3.5-8-8V44Z" fill="#EA9A3E" stroke="#0A2E17" strokeWidth="2.2" />
          <path d="M32 45c0-7.5 5.5-13.5 13-13.5h16c7.5 0 13 6 13 13.5v23c0 4-2.8 8-6.8 8H38.8c-4 0-6.8-4-6.8-8V45Z" fill="#FEF3C7" stroke="#0A2E17" strokeWidth="2.2" />
          <path d="M41 44v23M51 44v23M61 44v23" stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'pan_blanco':
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          <path d="M18 56c0-16 13-27 30-27s30 11 30 27c0 9.5-6.5 16-16 16H34c-9.5 0-16-6.5-16-16Z" fill="#FBBF24" stroke="#0A2E17" strokeWidth="2.2" />
          <path d="M34 36l6 11M48 33l5 13M62 37l-2 11" stroke="#B45309" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M25 63h46" stroke="#FEF3C7" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'azucar':
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          <path d="M26 25h44l4.5 48c.2 3.2-2.2 6-5.5 6H27c-3.3 0-5.7-2.8-5.5-6L26 25Z" fill="#FFFFFF" stroke="#0A2E17" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M32 25l3-9h26l3 9" fill="#BBF7D0" stroke="#0A2E17" strokeWidth="2.2" strokeLinejoin="round" />
          <rect x="33" y="41" width="30" height="20" rx="4" fill="#FEF08A" stroke="#0A2E17" strokeWidth="2" />
          <path d="M42 51h12M48 45v12" stroke="#0E7A3B" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'cafe':
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          <path d="M27 22h42l4.5 51c.2 3.2-2.2 6-5.5 6H28c-3.3 0-5.7-2.8-5.5-6L27 22Z" fill="#B45309" stroke="#0A2E17" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M27 22h42v8H27v-8Z" fill="#FDE047" stroke="#0A2E17" strokeWidth="2.2" />
          <circle cx="48" cy="52" r="15" fill="#FEF3C7" stroke="#0A2E17" strokeWidth="2" />
          <ellipse cx="48" cy="52" rx="7" ry="10" transform="rotate(-18 48 52)" fill="#451A03" />
          <path d="M46 44c2.5 5 2.5 11 4 16" stroke="#FDE68A" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'tortillitas':
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          <rect x="24" y="18" width="48" height="62" rx="8" fill="#0FA94E" stroke="#0A2E17" strokeWidth="2.2" />
          <path d="M24 26h48M24 72h48" stroke="#FDE047" strokeWidth="3" />
          <polygon points="48,34 62,59 34,59" fill="#FACC15" stroke="#0A2E17" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="46" cy="51" r="2" fill="#C81E1E" />
          <circle cx="53" cy="54" r="2" fill="#0E7A3B" />
          <circle cx="49" cy="45" r="1.8" fill="#B45309" />
        </svg>
      );
    case 'tajaditas':
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          <rect x="24" y="18" width="48" height="62" rx="8" fill="#FDE047" stroke="#0A2E17" strokeWidth="2.2" />
          <rect x="24" y="18" width="48" height="12" rx="4" fill="#0E7A3B" stroke="#0A2E17" strokeWidth="2" />
          <ellipse cx="42" cy="50" rx="11" ry="15" transform="rotate(-24 42 50)" fill="#F59E0B" stroke="#0A2E17" strokeWidth="2" />
          <ellipse cx="55" cy="55" rx="10" ry="14" transform="rotate(18 55 55)" fill="#FBBF24" stroke="#0A2E17" strokeWidth="2" />
          <path d="M51 50l7 9" stroke="#B45309" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'mani':
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          <rect x="25" y="18" width="46" height="62" rx="8" fill="#C81E1E" stroke="#0A2E17" strokeWidth="2.2" />
          <rect x="30" y="31" width="36" height="36" rx="18" fill="#FEF3C7" stroke="#0A2E17" strokeWidth="2" />
          <path d="M42 42c3-4 10-3 11 2 1 3-1 5 1 8 3 4-1 10-7 9-5-1-7-6-4-10 1-2-3-5-1-9Z" fill="#D97706" stroke="#0A2E17" strokeWidth="2" />
          <circle cx="48" cy="45" r="1.5" fill="#92400E" />
          <circle cx="49" cy="56" r="1.5" fill="#92400E" />
        </svg>
      );
    case 'galletas':
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          <circle cx="38" cy="54" r="18" fill="#E5A95D" stroke="#0A2E17" strokeWidth="2.2" />
          <path d="M38 41l4 9h9l-7 6 3 9-9-6-9 6 3-9-7-6h9l4-9Z" fill="#FDE047" stroke="#0A2E17" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M62 28l12 22h-6l8 16H48l8-16h-6l12-22Z" fill="#0FA94E" stroke="#0A2E17" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="62" cy="43" r="2.2" fill="#C81E1E" />
          <circle cx="57" cy="56" r="2.2" fill="#FDE047" />
          <circle cx="67" cy="57" r="2.2" fill="#FFFFFF" />
        </svg>
      );
    case 'churros':
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          <rect x="24" y="18" width="48" height="62" rx="8" fill="#EA580C" stroke="#0A2E17" strokeWidth="2.2" />
          <path d="M24 27h48" stroke="#FDE047" strokeWidth="3" />
          <path d="M35 44c5-5 12-5 15 0s9 5 12 0" stroke="#FDE047" strokeWidth="6" strokeLinecap="round" />
          <path d="M35 58c5-5 12-5 15 0s9 5 12 0" stroke="#FDE047" strokeWidth="6" strokeLinecap="round" />
          <path d="M35 44c5-5 12-5 15 0s9 5 12 0" stroke="#0A2E17" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M35 58c5-5 12-5 15 0s9 5 12 0" stroke="#0A2E17" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
          <rect x="22" y="24" width="52" height="52" rx="10" fill="#FEF08A" stroke="#0A2E17" strokeWidth="2.2" />
          <path d="M35 44h26M35 55h18" stroke="#0E7A3B" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
  }
}
