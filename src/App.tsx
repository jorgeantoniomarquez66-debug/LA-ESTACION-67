import { useCallback, useEffect, useRef, useState } from 'react';
import { MapPin, ShoppingCart } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { StoreProvider, useStore } from './context/StoreContext';
import { formatDeliveryFee } from './data/catalog';
import { TopBar, type ActiveTab } from './components/TopBar';
import { CatalogSection } from './components/CatalogSection';
import { ProfileSection } from './components/ProfileSection';
import { CustomerRegistrationSection } from './components/CustomerRegistrationSection';
import { CajaLocalSection } from './components/CajaLocalSection';
import { GerenteSection } from './components/GerenteSection';
import { StaffAccessModal } from './components/StaffAccessModal';
import { CartDrawer } from './components/CartDrawer';
import { ToastStack } from './components/ToastStack';
import {
  FlyToCartLayer,
  type ActiveFlight,
  type FlyToCartPayload,
} from './components/FlyToCartLayer';

type ActivePortal = 'cliente' | 'vendedor' | 'gerente';

function getInitialPortalFromUrl(): ActivePortal {
  if (typeof window === 'undefined') {
    return 'cliente';
  }
  const params = new URLSearchParams(window.location.search);
  const modo = params.get('modo');

  if (modo === 'vendedor') return 'vendedor';
  if (modo === 'gerente') return 'gerente';
  return 'cliente';
}

function StoreShell() {
  const {
    authReady,
    activeCustomerUid,
    customerProfile,
    customerProfileLoaded,
    cartItemCount,
    storeSettings,
  } = useStore();

  const [portal, setPortal] = useState<ActivePortal>(getInitialPortalFromUrl);
  const [registeredInSession, setRegisteredInSession] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('catalogo');
  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [flights, setFlights] = useState<ActiveFlight[]>([]);
  const [cartBouncing, setCartBouncing] = useState(false);

  const welcomeTapTimesRef = useRef<number[]>([]);
  const floatingCartBtnRef = useRef<HTMLButtonElement | null>(null);
  const bounceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!activeCustomerUid) {
      setRegisteredInSession(false);
    }
  }, [activeCustomerUid]);

  useEffect(() => {
    return () => {
      if (bounceTimerRef.current !== null) {
        window.clearTimeout(bounceTimerRef.current);
      }
    };
  }, []);

  const triggerCartBounce = useCallback(() => {
    setCartBouncing(false);
    window.requestAnimationFrame(() => {
      setCartBouncing(true);
      if (bounceTimerRef.current !== null) {
        window.clearTimeout(bounceTimerRef.current);
      }
      bounceTimerRef.current = window.setTimeout(() => {
        setCartBouncing(false);
      }, 360);
    });
  }, []);

  const handleProductFlyToCart = useCallback(
    (payload: FlyToCartPayload) => {
      const targetEl = floatingCartBtnRef.current;
      const rect = targetEl?.getBoundingClientRect();
      const targetRect =
        rect && rect.width > 0
          ? {
              left: rect.left,
              top: rect.top,
              width: rect.width,
              height: rect.height,
            }
          : {
              left: Math.max(0, window.innerWidth - 58),
              top: 64,
              width: 48,
              height: 48,
            };

      const id = Date.now() + Math.floor(Math.random() * 10000);
      setFlights((prev) => [...prev.slice(-4), { ...payload, id, targetRect }]);
    },
    [],
  );

  const handleFlightComplete = useCallback(
    (id: number) => {
      setFlights((prev) => prev.filter((item) => item.id !== id));
      triggerCartBounce();
    },
    [triggerCartBounce],
  );

  function handleSelectPortal(next: ActivePortal) {
    setPortal(next);
    if (next === 'cliente') {
      setActiveTab('catalogo');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleSelectTab(tab: ActiveTab) {
    setActiveTab(tab);
    if (tab !== 'catalogo') {
      setSearchOpen(false);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleToggleSearch() {
    if (activeTab !== 'catalogo') {
      setActiveTab('catalogo');
      setSearchOpen(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setSearchOpen((prev) => {
      if (prev) {
        setSearchTerm('');
      }
      return !prev;
    });
  }

  function handleCloseSearch() {
    setSearchTerm('');
    setSearchOpen(false);
  }

  function handleWelcomeBrandTap() {
    const now = Date.now();
    const recent = welcomeTapTimesRef.current.filter((t) => now - t < 2400);
    recent.push(now);
    welcomeTapTimesRef.current = recent;

    if (recent.length >= 5) {
      welcomeTapTimesRef.current = [];
      setStaffModalOpen(true);
    }
  }

  // 1. Vendedor Local (POS) workspace (only opened via hidden 5-tap access or ?modo=vendedor)
  if (portal === 'vendedor') {
    return (
      <>
        <CajaLocalSection onChangeRole={() => setStaffModalOpen(true)} />
        <StaffAccessModal
          open={staffModalOpen}
          currentPortal={portal}
          onSelectPortal={handleSelectPortal}
          onClose={() => setStaffModalOpen(false)}
        />
        <ToastStack />
      </>
    );
  }

  // 2. Gerente (Owner) workspace (only opened via hidden 5-tap access or ?modo=gerente)
  if (portal === 'gerente') {
    return (
      <>
        <GerenteSection onChangeRole={() => setStaffModalOpen(true)} />
        <StaffAccessModal
          open={staffModalOpen}
          currentPortal={portal}
          onSelectPortal={handleSelectPortal}
          onClose={() => setStaffModalOpen(false)}
        />
        <ToastStack />
      </>
    );
  }

  // 3. Default 100% Client-First Storefront Experience
  if (!authReady || !customerProfileLoaded) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#FAF7F0] text-[#0A2E17] px-4 py-6">
        <div className="surface-card w-full max-w-xs rounded-3xl px-8 py-7 text-center space-y-2">
          <p className="font-display text-xl font-bold text-[#0D7A3A]">Pulpería La Estación 67</p>
          <p className="text-sm text-[#3A5643]">Conectando tienda en línea...</p>
        </div>
        <ToastStack />
      </div>
    );
  }

  // Mandatory ONE-TIME Google verification + 3-field registration (Nombre Completo, WhatsApp, Barrio o Colonia)
  const hasCompleteProfile = Boolean(
    activeCustomerUid &&
      customerProfile &&
      customerProfile.fullName.trim().length > 0 &&
      customerProfile.phone.trim().length > 0 &&
      customerProfile.address.trim().length > 0,
  );
  const mustRegisterFirst = !hasCompleteProfile && !registeredInSession;
  if (mustRegisterFirst) {
    return (
      <div className="min-h-[100dvh] flex flex-col bg-[#FAF7F0] text-[#0A2E17]">
        <header className="header-emerald text-white pt-safe">
          <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleWelcomeBrandTap}
              className="inline-flex items-center gap-2.5 min-w-0 text-left select-none"
            >
              <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/10 ring-1 ring-[#FDE047]/45 flex items-center justify-center shrink-0">
                <svg viewBox="0 0 38 38" className="w-6 h-6 sm:w-7 sm:h-7" fill="none" aria-hidden="true">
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
              <span className="font-display text-base sm:text-xl font-bold truncate">
                <span className="text-[#FDE047]">Pulpería</span> La Estación 67
              </span>
            </button>

            <span className="inline-flex text-xs font-semibold text-[#FEF08A] items-center gap-1 shrink-0">
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Barrio Naco, Cortés</span>
              <span className="sm:hidden">Barrio Naco</span>
            </span>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] flex items-center justify-center">
          <CustomerRegistrationSection
            lockedGate
            onRegistered={() => {
              setRegisteredInSession(true);
              setActiveTab('catalogo');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onGoToCatalog={() => {
              setRegisteredInSession(true);
              setActiveTab('catalogo');
            }}
          />
        </main>

        <StaffAccessModal
          open={staffModalOpen}
          currentPortal={portal}
          onSelectPortal={handleSelectPortal}
          onClose={() => setStaffModalOpen(false)}
        />
        <ToastStack />
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#FAF7F0] text-[#0A2E17]">
      <TopBar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        searchOpen={searchOpen}
        searchTerm={searchTerm}
        onToggleSearch={handleToggleSearch}
        onSearchChange={setSearchTerm}
        onCloseSearch={handleCloseSearch}
        onSecretBrandTap={() => setStaffModalOpen(true)}
      />

      {/* Floating Cart Button positioned directly beneath the top-right 3-dot menu */}
      {activeTab !== 'carrito' && (
        <div
          className={`fixed inset-x-0 z-20 pointer-events-none transition-[top] duration-150 ${
            searchOpen
              ? 'top-[calc(env(safe-area-inset-top,0px)+118px)] md:top-[calc(env(safe-area-inset-top,0px)+130px)]'
              : 'top-[calc(env(safe-area-inset-top,0px)+60px)] md:top-[calc(env(safe-area-inset-top,0px)+74px)]'
          }`}
        >
          <div className="w-full max-w-6xl mx-auto px-2.5 sm:px-6 lg:px-8 flex justify-end">
            <button
              ref={floatingCartBtnRef}
              type="button"
              onClick={() => handleSelectTab('carrito')}
              aria-label={
                cartItemCount > 0
                  ? `Abrir carrito (${cartItemCount} productos)`
                  : 'Abrir carrito'
              }
              className={`pointer-events-auto relative btn-gold min-h-[48px] min-w-[48px] w-12 h-12 rounded-2xl text-[#0A2E17] inline-flex items-center justify-center shadow-[0_10px_24px_-6px_rgba(10,46,23,0.38)] ring-2 ring-[#0A2E17]/15 active:scale-95 transition-transform ${
                cartBouncing ? 'animate-cart-bounce' : ''
              }`}
            >
              <ShoppingCart className="w-5 h-5" aria-hidden="true" />
              {cartItemCount > 0 && (
                <span
                  className={`absolute -top-1.5 -right-1.5 min-w-[22px] h-[22px] px-1 rounded-full bg-[#C81E1E] text-white ring-2 ring-[#FFFDF9] font-mono text-[11px] font-bold flex items-center justify-center tabular-nums shadow-xs transition-transform duration-150 ${
                    cartBouncing ? 'scale-125' : 'scale-100'
                  }`}
                >
                  {cartItemCount}
                </span>
              )}
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 w-full max-w-6xl mx-auto px-2.5 sm:px-6 lg:px-8 pt-2.5 sm:pt-5 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] md:py-7">
        {activeTab === 'catalogo' && (
          <CatalogSection
            searchTerm={searchTerm}
            onClearSearch={handleCloseSearch}
            onOpenCart={() => handleSelectTab('carrito')}
            onProductFlyToCart={handleProductFlyToCart}
          />
        )}

        {activeTab === 'carrito' && (
          <CartDrawer
            onGoToCatalog={() => handleSelectTab('catalogo')}
            onOpenRegistration={() => handleSelectTab('pedidos')}
            onTrackOrders={() => handleSelectTab('pedidos')}
          />
        )}

        {activeTab === 'pedidos' && (
          <ProfileSection onGoToCatalog={() => handleSelectTab('catalogo')} />
        )}
      </main>

      <footer className="hidden md:block bg-gradient-to-r from-[#072613] via-[#0B3D1F] to-[#0D5B2B] text-white mt-10 border-t border-[#FDE047]/35">
        <div className="w-full max-w-6xl mx-auto px-6 lg:px-8 py-6 flex items-center justify-between gap-4 text-sm">
          <div>
            <p className="font-display text-base font-bold text-[#FDE047]">
              Pulpería La Estación 67
            </p>
            <p className="text-white/85 text-xs mt-0.5">
              Barrio Naco, Cortés · Abierto 6:00 AM a 12:00 PM ·{' '}
              {storeSettings.deliveryFee <= 0
                ? 'Envío gratis en moto'
                : `Envío en moto ${formatDeliveryFee(storeSettings.deliveryFee)}`}{' '}
              ({storeSettings.deliveryTimeLabel})
            </p>
          </div>
          <p className="text-xs font-medium text-[#FEF08A]/90 shrink-0">
            Pedidos en línea · Entrega a domicilio
          </p>
        </div>
      </footer>

      <StaffAccessModal
        open={staffModalOpen}
        currentPortal={portal}
        onSelectPortal={handleSelectPortal}
        onClose={() => setStaffModalOpen(false)}
      />
      <FlyToCartLayer flights={flights} onFlightComplete={handleFlightComplete} />
      <ToastStack />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <StoreShell />
      </StoreProvider>
    </ErrorBoundary>
  );
}
