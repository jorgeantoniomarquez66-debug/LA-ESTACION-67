import { useEffect, useRef, useState } from 'react';
import { LogOut, MoreVertical, PackageCheck, Search, Store, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export type ActiveTab = 'catalogo' | 'carrito' | 'pedidos';

interface TopBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  searchOpen: boolean;
  searchTerm: string;
  onToggleSearch: () => void;
  onSearchChange: (value: string) => void;
  onCloseSearch: () => void;
  onSecretBrandTap?: () => void;
}

const DESKTOP_NAV_ITEMS: { id: Exclude<ActiveTab, 'carrito'>; label: string }[] = [
  { id: 'catalogo', label: 'Catálogo' },
  { id: 'pedidos', label: 'Mis Pedidos' },
];

function ClientOverflowMenu({
  activeTab,
  onSelectTab,
  canLogout,
  onLogout,
}: {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  canLogout: boolean;
  onLogout: () => void;
}) {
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
          aria-label="Menú de opciones"
          className="surface-card absolute right-0 mt-2 w-52 text-[#0A2E17] rounded-2xl shadow-[0_18px_36px_-12px_rgba(10,46,23,0.3)] p-1.5 z-50 space-y-0.5"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onSelectTab('catalogo');
            }}
            className={`w-full min-h-[44px] px-3.5 py-2.5 text-left text-sm font-bold inline-flex items-center gap-2.5 transition-colors rounded-xl ${
              activeTab === 'catalogo'
                ? 'bg-[#ECFDF5] text-[#0D7A3A]'
                : 'text-[#0A2E17] hover:bg-[#FAF7F0]'
            }`}
          >
            <Store className="w-4 h-4 shrink-0" aria-hidden="true" />
            Catálogo
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onSelectTab('pedidos');
            }}
            className={`w-full min-h-[44px] px-3.5 py-2.5 text-left text-sm font-bold inline-flex items-center gap-2.5 transition-colors rounded-xl ${
              activeTab === 'pedidos'
                ? 'bg-[#ECFDF5] text-[#0D7A3A]'
                : 'text-[#0A2E17] hover:bg-[#FAF7F0]'
            }`}
          >
            <PackageCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            Mis Pedidos
          </button>

          {canLogout && (
            <>
              <div className="my-1 border-t border-[#E5DEC9]" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onLogout();
                }}
                className="w-full min-h-[44px] px-3.5 py-2.5 text-left text-sm font-bold text-[#C81E1E] hover:bg-[#FEF2F2] inline-flex items-center gap-2.5 transition-colors rounded-xl"
              >
                <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                Cerrar sesión
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export function TopBar({
  activeTab,
  onSelectTab,
  searchOpen,
  searchTerm,
  onToggleSearch,
  onSearchChange,
  onCloseSearch,
  onSecretBrandTap,
}: TopBarProps) {
  const { activeCustomerUid, logout } = useStore();
  const tapTimesRef = useRef<number[]>([]);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (searchOpen) {
      const timer = window.setTimeout(() => {
        searchInputRef.current?.focus();
      }, 40);
      return () => window.clearTimeout(timer);
    }
  }, [searchOpen]);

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

  const hasSearchQuery = searchTerm.trim().length > 0;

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

        <div className="justify-self-end flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleSearch}
            aria-label={searchOpen ? 'Cerrar buscador' : 'Buscar productos'}
            aria-expanded={searchOpen}
            className={`min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center transition-colors shrink-0 ${
              searchOpen || hasSearchQuery
                ? 'bg-[#FDE047] text-[#0A2E17] shadow-xs'
                : 'bg-white/12 text-white hover:bg-white/20 ring-1 ring-white/15'
            }`}
          >
            <Search className="w-5 h-5" aria-hidden="true" />
          </button>

          <ClientOverflowMenu
            activeTab={activeTab}
            onSelectTab={onSelectTab}
            canLogout={Boolean(activeCustomerUid)}
            onLogout={() => void logout()}
          />
        </div>
      </div>

      {/* Compact Mobile Top Bar (< md): Brand on Left, Search Magnifier + 3-Dot Menu on Top-Right */}
      <div className="md:hidden w-full max-w-6xl mx-auto px-3 h-[52px] flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleBrandClick}
          className="inline-flex items-center gap-2 min-w-0 text-left"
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
          <span className="font-display text-sm font-bold text-white truncate">
            <span className="text-[#FDE047]">Pulpería</span> La Estación 67
          </span>
        </button>

        <div className="inline-flex items-center gap-0.5 shrink-0 -mr-1.5">
          <button
            type="button"
            onClick={onToggleSearch}
            aria-label={searchOpen ? 'Cerrar buscador' : 'Buscar productos'}
            aria-expanded={searchOpen}
            className={`min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center transition-colors shrink-0 ${
              searchOpen || hasSearchQuery
                ? 'bg-[#FDE047] text-[#0A2E17]'
                : 'text-white hover:bg-white/15 active:bg-white/25'
            }`}
          >
            <Search className="w-5 h-5" aria-hidden="true" />
          </button>

          <ClientOverflowMenu
            activeTab={activeTab}
            onSelectTab={onSelectTab}
            canLogout={Boolean(activeCustomerUid)}
            onLogout={() => void logout()}
          />
        </div>
      </div>

      {/* Collapsible Top Search Bar (triggered by top-right magnifying glass) */}
      {searchOpen && (
        <div className="bg-[#FFFDF9] border-t border-[#E5DEC9] text-[#0A2E17] shadow-md">
          <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-2 flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search
                className="w-4 h-4 text-[#0D7A3A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={searchTerm}
                onChange={(e) => onSearchChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    onCloseSearch();
                  }
                }}
                placeholder="Buscar papel, soda, huevos, pan, snacks..."
                aria-label="Buscar productos en el catálogo"
                className="w-full min-h-[42px] pl-9 pr-3 py-2 bg-[#FAF7F0] border border-[#DFD7BF] rounded-xl text-sm font-medium text-[#0A2E17] placeholder:text-[#5B7061] focus:border-[#0E9F4A] focus:bg-white focus:outline-none transition-colors"
              />
            </div>

            <button
              type="button"
              onClick={onCloseSearch}
              aria-label="Cerrar búsqueda"
              className="min-h-[42px] min-w-[42px] rounded-xl bg-[#FAF7F0] border border-[#DFD7BF] hover:bg-[#FEF3C7] text-[#0A2E17] inline-flex items-center justify-center shrink-0 transition-colors"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
