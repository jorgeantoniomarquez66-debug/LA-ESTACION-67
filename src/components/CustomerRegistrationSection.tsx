import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  LogOut,
  MapPin,
  MessageCircle,
  Sparkles,
  User,
  UserCheck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

interface CustomerRegistrationSectionProps {
  onGoToCatalog: () => void;
  onRegistered?: () => void;
  lockedGate?: boolean;
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3c-1.08.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.96H1.28v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28V6.63H1.28a12 12 0 0 0 0 10.74l4-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.63l4 3.09c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function stripHondurasPrefixForInput(rawPhone: string): string {
  const trimmed = rawPhone.trim();
  if (trimmed.startsWith('+504')) {
    return trimmed.slice(4).trim();
  }
  return trimmed;
}

export function CustomerRegistrationSection({
  onGoToCatalog,
  onRegistered,
  lockedGate = false,
}: CustomerRegistrationSectionProps) {
  const {
    user,
    authBusy,
    customerProfile,
    loginWithGoogle,
    logout,
    saveCustomerProfile,
  } = useStore();

  const [fullName, setFullName] = useState(
    customerProfile?.fullName || user?.displayName || '',
  );
  const [phone, setPhone] = useState(
    stripHondurasPrefixForInput(customerProfile?.phone || ''),
  );
  const [address, setAddress] = useState(customerProfile?.address || '');
  const [saving, setSaving] = useState(false);
  const [savedNow, setSavedNow] = useState(false);

  const isEditingCompleteProfile = Boolean(
    customerProfile &&
      customerProfile.fullName.trim().length > 0 &&
      customerProfile.phone.trim().length > 0 &&
      customerProfile.address.trim().length > 0,
  );

  useEffect(() => {
    if (customerProfile) {
      setFullName(customerProfile.fullName || user?.displayName || '');
      setPhone(stripHondurasPrefixForInput(customerProfile.phone));
      setAddress(customerProfile.address);
    } else if (user?.displayName) {
      setFullName((prev) => prev || user.displayName || '');
    }
  }, [customerProfile, user]);

  async function handleGoogleSignIn() {
    const signedIn = await loginWithGoogle();
    if (signedIn?.displayName) {
      setFullName((prev) => prev || signedIn.displayName || '');
    }
  }

  async function handleSubmitProfile(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const ok = await saveCustomerProfile({
        fullName,
        phone,
        address,
      });
      if (ok) {
        setSavedNow(true);
        if (onRegistered) {
          onRegistered();
        }
      }
    } finally {
      setSaving(false);
    }
  }

  const busy = saving || authBusy;

  return (
    <section className="w-full max-w-lg mx-auto space-y-5">
      {/* Welcoming Centered Client-First Hero Card */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#072613] via-[#0B4D25] to-[#0E8F43] text-white rounded-3xl px-6 py-6 sm:px-8 sm:py-7 text-center shadow-[0_18px_42px_-16px_rgba(6,32,16,0.45)] ring-1 ring-[#FDE047]/30 space-y-2.5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-20 w-56 h-56 rounded-full bg-[#FDE047]/12 blur-3xl"
        />

        <p className="relative z-10 text-xs sm:text-sm font-bold text-[#FDE047] inline-flex items-center justify-center gap-1.5">
          <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Pulpería La Estación 67 · Barrio Naco, Cortés</span>
        </p>

        <h1 className="relative z-10 font-display text-2xl sm:text-3xl font-bold leading-tight">
          {isEditingCompleteProfile
            ? 'Tus datos de entrega'
            : user
              ? 'Completa tu registro rápido'
              : '¡Bienvenido! Tu pulpería en línea'}
        </h1>

        <p className="relative z-10 text-sm sm:text-[15px] text-white/90 leading-relaxed max-w-md mx-auto">
          {isEditingCompleteProfile
            ? 'Actualiza tu nombre completo, número de WhatsApp o barrio cuando gustes.'
            : user
              ? 'Guarda estos 3 datos una sola vez para coordinar la entrega de tus pedidos directo a tu puerta.'
              : 'Entra directo con tu cuenta de Google y registra tus datos en segundos para pedir a domicilio.'}
        </p>

        <div
          aria-hidden="true"
          className="absolute bottom-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#FDE047] via-[#FACC15] to-[#C81E1E]"
        />
      </div>

      {savedNow && !onRegistered && (
        <div className="bg-[#DCFCE7] border border-[#0D7A3A]/35 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-[#0D7A3A] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#0A2E17]">
                ¡Todo listo en Pulpería La Estación 67!
              </h2>
              <p className="text-sm text-[#14532D] mt-0.5">
                Tus datos quedaron registrados automáticamente para coordinar tus entregas.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoToCatalog}
            className="btn-emerald min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-white text-sm font-bold rounded-xl whitespace-nowrap shrink-0"
          >
            Ir al catálogo
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="surface-card rounded-3xl p-6 sm:p-8 space-y-6">
        {!user ? (
          /* Step 1: Direct Free Google Account Verification */
          <div className="space-y-5">
            <div className="space-y-1.5 text-center">
              <h2 className="font-display text-xl font-bold text-[#0A2E17]">
                Inicia con tu cuenta de Google
              </h2>
              <p className="text-sm text-[#3A5643] leading-relaxed">
                Al entrar pasarás directo a tu registro rápido con tu nombre, WhatsApp y barrio o
                colonia.
              </p>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => void handleGoogleSignIn()}
              className="w-full min-h-[56px] inline-flex items-center justify-center gap-3 px-6 py-4 bg-white border-2 border-[#0D7A3A]/35 hover:border-[#0D7A3A] hover:bg-[#FAF7F0] text-[#0A2E17] text-base font-bold rounded-2xl shadow-sm transition-all disabled:opacity-50 whitespace-nowrap"
            >
              <GoogleMark />
              <span>
                {authBusy ? 'Conectando con Google...' : 'Continuar con cuenta de Google'}
              </span>
            </button>

            <div className="bg-[#FAF7F0] border border-[#E6DFCA] rounded-2xl p-4 space-y-2">
              <p className="text-xs font-bold text-[#0D7A3A]">
                Después de entrar solo te pediremos:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-semibold text-[#0A2E17]">
                <div className="flex items-center gap-2 bg-white border border-[#ECE6D4] rounded-xl px-3 py-2">
                  <User className="w-3.5 h-3.5 text-[#0D7A3A] shrink-0" aria-hidden="true" />
                  <span>Nombre Completo</span>
                </div>
                <div className="flex items-center gap-2 bg-white border border-[#ECE6D4] rounded-xl px-3 py-2">
                  <MessageCircle className="w-3.5 h-3.5 text-[#0D7A3A] shrink-0" aria-hidden="true" />
                  <span>Número WhatsApp</span>
                </div>
                <div className="flex items-center gap-2 bg-white border border-[#ECE6D4] rounded-xl px-3 py-2">
                  <MapPin className="w-3.5 h-3.5 text-[#0D7A3A] shrink-0" aria-hidden="true" />
                  <span>Barrio o Colonia</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Step 2: Immediate 3-Field Registration Form (Nombre Completo, Número WhatsApp, Barrio o Colonia) */
          <form onSubmit={handleSubmitProfile} className="space-y-4">
            <div className="bg-[#ECFDF5] border border-[#0D7A3A]/25 rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <UserCheck className="w-5 h-5 text-[#0D7A3A] shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#0D7A3A]">Cuenta de Google verificada</p>
                  {user.email && (
                    <p className="text-xs text-[#3A5643] truncate">{user.email}</p>
                  )}
                </div>
              </div>
              {lockedGate && (
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#3A5643] hover:text-[#C81E1E] shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Cambiar</span>
                </button>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reg-name"
                className="flex items-center gap-2 text-sm font-bold text-[#0A2E17]"
              >
                <User className="w-4 h-4 text-[#0D7A3A]" aria-hidden="true" />
                <span>Nombre Completo</span>
              </label>
              <input
                id="reg-name"
                type="text"
                required
                maxLength={80}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ej. María Elena López"
                className="w-full min-h-[50px] px-4 py-3 bg-white border border-[#DFD7BF] rounded-xl text-base text-[#0A2E17] focus:border-[#0E9F4A] focus:ring-2 focus:ring-[#0E9F4A]/15 focus:outline-none transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reg-phone"
                className="flex items-center gap-2 text-sm font-bold text-[#0A2E17]"
              >
                <MessageCircle className="w-4 h-4 text-[#0D7A3A]" aria-hidden="true" />
                <span>Número WhatsApp</span>
              </label>
              <div className="flex items-stretch gap-2">
                <span className="min-h-[50px] px-3.5 rounded-xl bg-[#EFEAD8] border border-[#DFD7BF] text-sm font-mono font-bold text-[#0A2E17] inline-flex items-center shrink-0">
                  +504
                </span>
                <input
                  id="reg-phone"
                  type="tel"
                  inputMode="tel"
                  required
                  maxLength={24}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Ej. 9988-7766"
                  className="flex-1 min-w-0 min-h-[50px] px-4 py-3 bg-white border border-[#DFD7BF] rounded-xl text-base font-mono text-[#0A2E17] focus:border-[#0E9F4A] focus:ring-2 focus:ring-[#0E9F4A]/15 focus:outline-none transition-all"
                />
              </div>
              <p className="text-[11px] text-[#5B6B60]">
                Usaremos este WhatsApp para avisarte y coordinar la entrega de tu pedido.
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reg-address"
                className="flex items-center gap-2 text-sm font-bold text-[#0A2E17]"
              >
                <MapPin className="w-4 h-4 text-[#0D7A3A]" aria-hidden="true" />
                <span>Barrio o Colonia</span>
              </label>
              <input
                id="reg-address"
                type="text"
                required
                maxLength={160}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Ej. Barrio Naco, cerca de la iglesia"
                className="w-full min-h-[50px] px-4 py-3 bg-white border border-[#DFD7BF] rounded-xl text-base text-[#0A2E17] focus:border-[#0E9F4A] focus:ring-2 focus:ring-[#0E9F4A]/15 focus:outline-none transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="btn-emerald w-full min-h-[54px] inline-flex items-center justify-center gap-2 px-6 py-3.5 text-white text-base font-bold rounded-2xl disabled:opacity-50 whitespace-nowrap"
            >
              <span>
                {saving
                  ? 'Guardando registro...'
                  : isEditingCompleteProfile
                    ? 'Guardar cambios'
                    : 'Guardar y entrar a la tienda'}
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </form>
        )}

        {!lockedGate && (
          <button
            type="button"
            onClick={onGoToCatalog}
            className="w-full min-h-[46px] px-5 py-2.5 bg-[#FEF3C7] text-[#0A2E17] text-sm font-bold rounded-xl border border-[#D97706]/30 hover:bg-[#FDE047] transition-colors whitespace-nowrap"
          >
            Volver al catálogo
          </button>
        )}
      </div>
    </section>
  );
}
