import { useEffect, useRef, useState } from 'react';
import { LogOut, MapPin, MoreVertical, ShoppingCart } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export type ActiveTab = 'catalogo' | 'carrito' | 'pedidos';

interface TopBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  cartItemCount: number;
  onSecretBrandTap?: () => void;
}

const DESKTOP_NAV_ITEMS: { id: Exclude<ActiveTab, 'carrito'>; label: string }[] = [
  { id: 'catalogo', label: 'Catálogo' },
  { id: 'pedidos', label: 'Mis Pedidos' },
];

function ClientOverflowMenu({ onLogout }: { onLogout: () => void }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Más opciones"
        aria-haspopup="menu"
        aria-expanded={open}
        className="min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center text-white/95 hover:bg-white/15 active:bg-white/25 transition-colors"
      >
        <MoreVertical className="w-5 h-5" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Opciones de cuenta"
          className="surface-card absolute right-0 mt-2 w-48 text-[#0A2E17] rounded-2xl shadow-[0_18px_36px_-12px_rgba(10,46,23,0.28)] py-1.5 z-50"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onLogout();
            }}
            className="w-full min-h-[44px] px-4 py-2.5 text-left text-sm font-bold text-[#C81E1E] hover:bg-[#FEF2F2] inline-flex items-center gap-2.5 transition-colors rounded-xl"
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            Cerrar sesión
          </button>
        </div>
      )}
    </div>
  );
}

export function TopBar({
  activeTab,
  onSelectTab,
  cartItemCount,
  onSecretBrandTap,
}: TopBarProps) {
  const { activeCustomerUid, logout, storeSettings } = useStore();
  const tapTimesRef = useRef<number[]>([]);

  function handleBrandClick() {
    const now = Date.now();
    const recent = tapTimesRef.current.filter((t) => now - t < 2400);
    recent.push(now);
    tapTimesRef.current = recent;

    if (recent.length >= 5 && onSecretBrandTap) {
      tapTimesRef.current = [];
      onSecretBrandTap();
      return;
    }

    onSelectTab('catalogo');
  }

  return (
    <header className="sticky top-0 z-30 header-emerald text-white pt-safe">
      {/* Desktop 3-Zone Centered Top Bar (md+) */}
      <div className="hidden md:grid grid-cols-[1fr_auto_1fr] items-center gap-6 w-full max-w-6xl mx-auto px-6 lg:px-8 h-16">
        <button
          type="button"
          onClick={handleBrandClick}
          className="justify-self-start inline-flex items-center gap-3 font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 hover:opacity-95 transition-opacity min-h-[44px]"
        >
          <span className="w-9 h-9 rounded-xl bg-white/10 ring-1 ring-[#FDE047]/45 flex items-center justify-center shrink-0">
            <svg viewBox="0 0 38 38" className="w-7 h-7" fill="none" aria-hidden="true">
              <path
                d="M7 16h24v15a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V16Z"
                fill="#FFFDF5"
                stroke="#0A2E17"
                strokeWidth="2.2"
              />
              <path
                d="M5 16 8.5 7h21L33 16c0 2.2-1.8 3.5-3.5 3.5S26 18.2 26 16c0 2.2-1.8 3.5-3.5 3.5S19 18.2 19 16c0 2.2-1.8 3.5-3.5 3.5S12 18.2 12 16c0 2.2-1.8 3.5-3.5 3.5S5 18.2 5 16Z"
                fill="#FDE047"
                stroke="#0A2E17"
                strokeWidth="2.1"
                strokeLinejoin="round"
              />
              <path d="M13 7h5l-0.8 9h-5L13 7Z M25 7h-5l0.8 9h5L25 7Z" fill="#C81E1E" />
              <rect
                x="15"
                y="23"
                width="8"
                height="10"
                rx="1.5"
                fill="#0E9F4A"
                stroke="#0A2E17"
                strokeWidth="2"
              />
            </svg>
          </span>
          <span>
            <span className="text-[#FDE047]">Pulpería</span> La Estación 67
          </span>
        </button>

        <nav
          aria-label="Navegación de tienda"
          className="justify-self-center flex items-center gap-8 text-[15px] font-semibold"
        >
          {DESKTOP_NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-2 whitespace-nowrap shrink-0 transition-colors ${
                  isActive ? 'text-[#FDE047]' : 'text-white/90 hover:text-[#FDE047]'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 -bottom-0.5 h-[2.5px] rounded-full bg-[#FDE047] transition-opacity duration-150 ${
                    isActive ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        <div className="justify-self-end flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSelectTab('carrito')}
            aria-current={activeTab === 'carrito' ? 'page' : undefined}
            className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold rounded-xl whitespace-nowrap shrink-0 min-h-[44px] ${
              activeTab === 'carrito'
                ? 'bg-white text-[#0A2E17] ring-2 ring-[#FDE047] shadow-md transition-colors'
                : 'btn-gold text-[#0A2E17]'
            }`}
          >
            <ShoppingCart className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Carrito</span>
            {cartItemCount > 0 && (
              <span className="font-mono tabular-nums text-xs px-2 py-0.5 rounded-md bg-[#0A2E17] text-[#FDE047]">
                {cartItemCount}
              </span>
            )}
          </button>

          {activeCustomerUid && <ClientOverflowMenu onLogout={() => void logout()} />}
        </div>
      </div>

      {/* Compact Mobile Top Bar (< md) */}
      <div className="md:hidden w-full max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleBrandClick}
          className="inline-flex items-center gap-2.5 min-w-0 text-left"
        >
          <span className="w-8 h-8 rounded-lg bg-white/10 ring-1 ring-[#FDE047]/45 flex items-center justify-center shrink-0">
            <svg viewBox="0 0 38 38" className="w-6 h-6" fill="none" aria-hidden="true">
              <path
                d="M7 16h24v15a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V16Z"
                fill="#FFFDF5"
                stroke="#0A2E17"
                strokeWidth="2.2"
              />
              <path
                d="M5 16 8.5 7h21L33 16c0 2.2-1.8 3.5-3.5 3.5S26 18.2 26 16c0 2.2-1.8 3.5-3.5 3.5S19 18.2 19 16c0 2.2-1.8 3.5-3.5 3.5S12 18.2 12 16c0 2.2-1.8 3.5-3.5 3.5S5 18.2 5 16Z"
                fill="#FDE047"
                stroke="#0A2E17"
                strokeWidth="2.1"
                strokeLinejoin="round"
              />
              <path d="M13 7h5l-0.8 9h-5L13 7Z M25 7h-5l0.8 9h5L25 7Z" fill="#C81E1E" />
              <rect
                x="15"
                y="23"
                width="8"
                height="10"
                rx="1.5"
                fill="#0E9F4A"
                stroke="#0A2E17"
                strokeWidth="2"
              />
            </svg>
          </span>
          <div className="leading-tight truncate">
            <p className="font-display text-sm font-bold text-[#FDE047] truncate">Pulpería</p>
            <p className="font-display text-xs font-bold text-white truncate">La Estación 67</p>
          </div>
        </button>

        <div className="inline-flex items-center gap-1 shrink-0 -mr-2">
          <div className="inline-flex items-center gap-1.5 text-right shrink-0 pr-0.5">
            <MapPin className="w-3.5 h-3.5 text-[#FDE047] shrink-0" aria-hidden="true" />
            <div className="leading-tight">
              <p className="text-[11px] font-bold text-white whitespace-nowrap">
                Entrega {storeSettings.deliveryTimeLabel}
              </p>
              <p className="text-[10px] text-[#FEF08A]/95 whitespace-nowrap">Barrio Naco, Cortés</p>
            </div>
          </div>

          {activeCustomerUid && <ClientOverflowMenu onLogout={() => void logout()} />}
        </div>
      </div>
    </header>
  );
}
