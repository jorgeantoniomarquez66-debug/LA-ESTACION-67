import { useState } from 'react';
import { ArrowLeft, MapPin } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { StoreProvider, useStore } from './context/StoreContext';
import { formatDeliveryFee } from './data/catalog';
import { TopBar, type ActiveTab } from './components/TopBar';
import { BottomNavBar } from './components/BottomNavBar';
import { CatalogSection } from './components/CatalogSection';
import { ProfileSection } from './components/ProfileSection';
import { CustomerRegistrationSection } from './components/CustomerRegistrationSection';
import { CajaLocalSection } from './components/CajaLocalSection';
import { GerenteSection } from './components/GerenteSection';
import { RoleSelectorLanding, type AppPortal } from './components/RoleSelectorLanding';
import { CartDrawer } from './components/CartDrawer';
import { ToastStack } from './components/ToastStack';

interface InitialRouteState {
  portal: AppPortal;
  clientLocked: boolean;
}

function getInitialRouteFromUrl(): InitialRouteState {
  if (typeof window === 'undefined') {
    return { portal: 'selector', clientLocked: false };
  }
  const params = new URLSearchParams(window.location.search);
  const modo = params.get('modo');
  const registro = params.get('registro');

  if (modo === 'cliente' || registro === 'cliente') {
    return { portal: 'cliente', clientLocked: true };
  }
  if (modo === 'vendedor') {
    return { portal: 'vendedor', clientLocked: false };
  }
  if (modo === 'gerente') {
    return { portal: 'gerente', clientLocked: false };
  }
  return { portal: 'selector', clientLocked: false };
}

function StoreShell() {
  const { authReady, customerProfile, customerProfileLoaded, cartItemCount, storeSettings } =
    useStore();
  const [initialRoute] = useState<InitialRouteState>(getInitialRouteFromUrl);
  const [portal, setPortal] = useState<AppPortal>(initialRoute.portal);
  const [clientLocked] = useState<boolean>(initialRoute.clientLocked);
  const [registeredInSession, setRegisteredInSession] = useState(false);

  const [activeTab, setActiveTab] = useState<ActiveTab>('catalogo');

  function handleSelectPortal(next: 'cliente' | 'vendedor' | 'gerente') {
    setPortal(next);
    if (next === 'cliente') {
      setActiveTab('catalogo');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleBackToSelector() {
    setPortal('selector');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleSelectTab(tab: ActiveTab) {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // 1. Root role launcher (only when no ?modo= param was provided)
  if (portal === 'selector') {
    return (
      <>
        <RoleSelectorLanding onSelectRole={handleSelectPortal} />
        <ToastStack />
      </>
    );
  }

  // 2. Strictly separate Vendedor Local (POS) workspace
  if (portal === 'vendedor') {
    return (
      <>
        <CajaLocalSection onChangeRole={handleBackToSelector} />
        <ToastStack />
      </>
    );
  }

  // 3. Strictly separate Gerente (Owner) workspace
  if (portal === 'gerente') {
    return (
      <>
        <GerenteSection onChangeRole={handleBackToSelector} />
        <ToastStack />
      </>
    );
  }

  // 4. Ultra-simple CLIENTE workspace:
  // Always verify auth & profile readiness first so returning customers skip registration smoothly.
  if (!authReady || !customerProfileLoaded) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAF7F0] text-[#0A2E17] p-6">
        <div className="surface-card rounded-3xl px-8 py-7 text-center space-y-2">
          <p className="font-display text-xl font-bold text-[#0D7A3A]">Pulpería La Estación 67</p>
          <p className="text-sm text-[#3A5643]">Cargando tienda...</p>
        </div>
        <ToastStack />
      </div>
    );
  }

  // Mandatory ONE-TIME registration for any new customer before entering the catalog
  const mustRegisterFirst = !customerProfile && !registeredInSession;
  if (mustRegisterFirst) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FAF7F0] text-[#0A2E17]">
        <header className="header-emerald text-white">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 min-w-0">
              <span className="font-display text-base sm:text-xl font-bold truncate">
                <span className="text-[#FDE047]">Pulpería</span> La Estación 67
              </span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="hidden sm:inline-flex text-xs font-semibold text-[#FEF08A] items-center gap-1">
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                Barrio Naco, Cortés
              </span>
              {!clientLocked && (
                <button
                  type="button"
                  onClick={handleBackToSelector}
                  className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 bg-white/15 hover:bg-white/25 text-white text-xs font-bold rounded-xl transition-colors whitespace-nowrap"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  Cambiar perfil
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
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
        <ToastStack />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F0] text-[#0A2E17]">
      <TopBar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        cartItemCount={cartItemCount}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-5 pb-24 md:py-8">
        {activeTab === 'catalogo' && (
          <CatalogSection onOpenCart={() => handleSelectTab('carrito')} />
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
        <div className="max-w-6xl mx-auto px-6 lg:px-8 py-6 flex items-center justify-between gap-4 text-sm">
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
          {!clientLocked && (
            <button
              type="button"
              onClick={handleBackToSelector}
              className="text-xs font-bold text-[#FDE047] hover:text-white transition-colors whitespace-nowrap"
            >
              Cambiar perfil
            </button>
          )}
        </div>
      </footer>

      <BottomNavBar
        activeTab={activeTab}
        cartItemCount={cartItemCount}
        onSelectTab={handleSelectTab}
      />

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
