import { useState, type ReactNode } from 'react';
import {
  Database,
  Lock,
  LogIn,
  LogOut,
  ScanBarcode,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

interface AdminAccessGateProps {
  sectionTitle: string;
  requiredRole?: 'admin' | 'staff';
  children: ReactNode;
}

export function AdminAccessGate({
  sectionTitle,
  requiredRole = 'admin',
  children,
}: AdminAccessGateProps) {
  const {
    authReady,
    user,
    isAdmin,
    isVendor,
    isStaff,
    authBusy,
    isCloudCatalogEmpty,
    hasMissingSnacks,
    loginWithGoogle,
    logout,
    seedInitialCatalog,
    seedMissingSnacks,
  } = useStore();
  const [seeding, setSeeding] = useState(false);

  const isVendorPortal = requiredRole === 'staff';
  const hasAccess = isVendorPortal ? isStaff : isAdmin;

  if (!authReady) {
    return (
      <div className="bg-[#FFFDF8] border-2 border-[#D8D1BA] rounded-2xl p-10 text-center text-base text-[#355340]">
        Verificando credenciales...
      </div>
    );
  }

  if (!user) {
    return (
      <div
        className={`max-w-lg mx-auto bg-[#FFFDF8] border-2 rounded-2xl p-8 space-y-5 ${
          isVendorPortal ? 'border-[#0D7A3A]/35' : 'border-[#C81E1E]/35'
        }`}
      >
        <div
          className={`w-12 h-12 rounded-xl flex items-center justify-center ${
            isVendorPortal
              ? 'bg-[#DCFCE7] text-[#0D7A3A]'
              : 'bg-[#FEE2E2] text-[#C81E1E]'
          }`}
        >
          {isVendorPortal ? (
            <ScanBarcode className="w-6 h-6" aria-hidden="true" />
          ) : (
            <Lock className="w-5 h-5" aria-hidden="true" />
          )}
        </div>
        <div className="space-y-2">
          <p
            className={`text-xs font-bold uppercase tracking-wider ${
              isVendorPortal ? 'text-[#0D7A3A]' : 'text-[#C81E1E]'
            }`}
          >
            {isVendorPortal ? 'Sesión separada · Vendedor Local' : 'Sesión exclusiva · Gerente / Dueño'}
          </p>
          <h1 className="font-display text-2xl font-bold text-[#0A2E17]">
            Iniciar sesión en {sectionTitle}
          </h1>
          <p className="text-base text-[#355340] leading-relaxed">
            {isVendorPortal
              ? 'Ingresa con la cuenta de Google autorizada como vendedor local para usar el punto de venta (POS), escáner de códigos, impresora de tickets y entregas.'
              : 'Esta sección es exclusiva para el dueño de Pulpería La Estación 67. Controla el inventario, reposición de stock, alertas de vencimiento, ventas totales y cuentas de vendedores.'}
          </p>
        </div>
        <button
          type="button"
          disabled={authBusy}
          onClick={() => void loginWithGoogle()}
          className={`min-h-[50px] inline-flex items-center justify-center gap-2 px-5 py-3 text-white text-base font-bold rounded-xl disabled:opacity-50 transition-colors whitespace-nowrap ${
            isVendorPortal
              ? 'bg-[#0FA94E] hover:bg-[#0D7A3A]'
              : 'bg-[#C81E1E] hover:bg-[#A61717]'
          }`}
        >
          <LogIn className="w-5 h-5" aria-hidden="true" />
          {authBusy
            ? 'Conectando...'
            : isVendorPortal
              ? 'Entrar como Vendedor Local'
              : 'Entrar como Gerente'}
        </button>
      </div>
    );
  }

  if (!hasAccess) {
    return (
      <div className="max-w-lg mx-auto bg-[#FFFDF8] border-2 border-[#EAB308]/45 rounded-2xl p-8 space-y-5">
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-bold text-[#0A2E17]">
            {isVendorPortal
              ? 'Cuenta sin acceso de Vendedor Local'
              : 'Acceso exclusivo del Gerente'}
          </h1>
          <p className="text-base text-[#355340] leading-relaxed">
            Iniciaste sesión como <span className="font-bold text-[#0A2E17]">{user.email}</span>.{' '}
            {!isVendorPortal && isVendor
              ? 'Tu cuenta tiene permisos de Vendedor Local (POS), pero el Panel de Gerente es exclusivo del propietario.'
              : isVendorPortal
                ? 'Pide al gerente de Pulpería La Estación 67 que autorice tu correo en Panel de Gerente → Vendedores Locales.'
                : 'Solo el propietario de Pulpería La Estación 67 puede abrir el Panel de Gerente.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="min-h-[48px] inline-flex items-center gap-2 px-4 py-2.5 bg-[#FEF08A] text-[#0A2E17] text-base font-bold rounded-xl hover:bg-[#FDE047] transition-colors whitespace-nowrap"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          Cambiar de cuenta
        </button>
      </div>
    );
  }

  async function handleSeedAll() {
    setSeeding(true);
    try {
      await seedInitialCatalog();
    } finally {
      setSeeding(false);
    }
  }

  async function handleSeedSnacks() {
    setSeeding(true);
    try {
      await seedMissingSnacks();
    } finally {
      setSeeding(false);
    }
  }

  return (
    <div className="space-y-6">
      <div
        className={`flex flex-wrap items-center justify-between gap-4 px-5 py-3 border rounded-xl ${
          isVendorPortal
            ? 'bg-[#DCFCE7] border-[#0D7A3A]/25'
            : 'bg-[#FEF3C7] border-[#D97706]/35'
        }`}
      >
        <div className="flex items-center gap-2.5 text-sm font-medium text-[#14532D]">
          <ShieldCheck
            className={`w-4 h-4 shrink-0 ${isVendorPortal ? 'text-[#0D7A3A]' : 'text-[#C81E1E]'}`}
            aria-hidden="true"
          />
          <span>
            {isVendorPortal
              ? isAdmin
                ? 'Modo POS (Gerente)'
                : 'Sesión de Vendedor Local'
              : 'Sesión de Gerente (Propietario)'}{' '}
            · <span className="text-[#0A2E17] font-bold">{user.email}</span>
          </span>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0A2E17] hover:text-[#C81E1E] transition-colors whitespace-nowrap"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          Cerrar sesión
        </button>
      </div>

      {isCloudCatalogEmpty && isAdmin && (
        <div className="bg-[#FEF08A] border-2 border-[#EAB308]/50 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-base font-bold text-[#0A2E17]">
              Tu base de datos en Firebase está lista para el inventario inicial
            </p>
            <p className="text-sm text-[#355340]">
              Carga los 15 productos iniciales con códigos de barras y fechas de vencimiento para
              habilitar cobros en POS y control de stock en vivo.
            </p>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={() => void handleSeedAll()}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#0D7A3A] text-white text-sm font-bold rounded-xl hover:bg-[#0A622E] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Database className="w-4 h-4" aria-hidden="true" />
            {seeding ? 'Cargando...' : 'Cargar 15 productos iniciales'}
          </button>
        </div>
      )}

      {isCloudCatalogEmpty && !isAdmin && (
        <div className="bg-[#FEF08A] border-2 border-[#EAB308]/50 rounded-2xl p-5 text-sm font-semibold text-[#0A2E17]">
          El inventario en la nube aún no ha sido inicializado. Pide al gerente que presione
          &quot;Cargar 15 productos iniciales&quot; en el Panel de Gerente.
        </div>
      )}

      {hasMissingSnacks && isAdmin && (
        <div className="bg-[#FEE2E2] border-2 border-[#C81E1E]/30 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-base font-bold text-[#0A2E17]">
              Agrega los 5 snacks navideños a tu inventario en la nube
            </p>
            <p className="text-sm text-[#5C1A1A]">
              Sincroniza Tortillitas, Tajaditas, Maní, Galletas Navideñas y Churros para controlar
              su stock y códigos en POS y Gerente.
            </p>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={() => void handleSeedSnacks()}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#C81E1E] text-white text-sm font-bold rounded-xl hover:bg-[#A61717] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            {seeding ? 'Guardando...' : 'Guardar 5 snacks en Firebase'}
          </button>
        </div>
      )}

      {children}
    </div>
  );
}
