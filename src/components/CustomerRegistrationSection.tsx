import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Home, Phone, Sparkles, UserCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';

interface CustomerRegistrationSectionProps {
  onGoToCatalog: () => void;
  onRegistered?: () => void;
  lockedGate?: boolean;
}

export function CustomerRegistrationSection({
  onGoToCatalog,
  onRegistered,
  lockedGate = false,
}: CustomerRegistrationSectionProps) {
  const { user, authBusy, customerProfile, saveCustomerProfile } = useStore();

  const [fullName, setFullName] = useState(
    customerProfile?.fullName || user?.displayName || '',
  );
  const [phone, setPhone] = useState(customerProfile?.phone || '');
  const [address, setAddress] = useState(customerProfile?.address || '');
  const [reference, setReference] = useState(customerProfile?.reference || '');
  const [saving, setSaving] = useState(false);
  const [savedNow, setSavedNow] = useState(false);

  useEffect(() => {
    if (customerProfile) {
      setFullName(customerProfile.fullName);
      setPhone(customerProfile.phone);
      setAddress(customerProfile.address);
      setReference(customerProfile.reference);
    } else if (user?.displayName) {
      setFullName((prev) => prev || user.displayName || '');
    }
  }, [customerProfile, user]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const ok = await saveCustomerProfile({
        fullName,
        phone,
        address,
        reference,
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

  return (
    <section className="max-w-2xl mx-auto space-y-6">
      <div className="bg-[#0E9F4A] text-white rounded-3xl p-6 sm:p-8 border-2 border-[#0D7A3A] space-y-3">
        <p className="text-sm font-bold text-[#FDE047] flex items-center gap-2">
          <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Pulpería La Estación 67 · Barrio Naco, Cortés</span>
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold leading-tight">
          {customerProfile
            ? 'Tus datos de cliente'
            : lockedGate
              ? '¡Bienvenido! Regístrate para ver el catálogo'
              : 'Regístrate como cliente'}
        </h1>
        <p className="text-sm sm:text-base text-white/95 leading-relaxed">
          Guarda tu nombre y tu dirección una sola vez. Al guardar entrarás directo al catálogo de
          productos para hacer tus pedidos a domicilio.
        </p>
      </div>

      {savedNow && !onRegistered && (
        <div className="bg-[#DCFCE7] border-2 border-[#0D7A3A]/35 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-7 h-7 text-[#0D7A3A] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="font-display text-xl font-bold text-[#0A2E17]">
                ¡Bienvenido a Pulpería La Estación 67!
              </h2>
              <p className="text-sm sm:text-base text-[#14532D] mt-0.5">
                Tus datos ya quedaron guardados de forma segura. Puedes empezar a hacer tu pedido.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoToCatalog}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#0D7A3A] text-white text-base font-bold rounded-xl hover:bg-[#0A622E] transition-colors whitespace-nowrap shrink-0"
          >
            Ir al catálogo
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-[#FFFDF8] border-2 border-[#E2DAC2] rounded-3xl p-6 sm:p-8 space-y-5 shadow-[0_4px_16px_rgba(10,46,23,0.05)]"
      >
        {customerProfile && (
          <div className="bg-[#FEF9C3] border border-[#CA8A04]/30 rounded-xl px-4 py-3 flex items-center gap-2.5 text-sm font-bold text-[#0A2E17]">
            <UserCheck className="w-5 h-5 text-[#0D7A3A] shrink-0" aria-hidden="true" />
            <span>Ya estás registrado. Puedes actualizar tus datos cuando gustes.</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="reg-name" className="block text-sm sm:text-base font-bold text-[#0A2E17]">
            Tu nombre completo
          </label>
          <input
            id="reg-name"
            type="text"
            required
            maxLength={80}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Ej. María Elena López"
            className="w-full min-h-[50px] px-4 py-3 bg-white border-2 border-[#D8D1BA] rounded-xl text-base text-[#0A2E17] focus:border-[#0E9F4A] focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="reg-phone"
            className="flex items-center gap-2 text-sm sm:text-base font-bold text-[#0A2E17]"
          >
            <Phone className="w-4 h-4 text-[#0D7A3A]" aria-hidden="true" />
            <span>Teléfono o WhatsApp</span>
          </label>
          <input
            id="reg-phone"
            type="tel"
            maxLength={30}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Ej. 9988-7766"
            className="w-full min-h-[50px] px-4 py-3 bg-white border-2 border-[#D8D1BA] rounded-xl text-base font-mono text-[#0A2E17] focus:border-[#0E9F4A] focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="reg-address"
            className="flex items-center gap-2 text-sm sm:text-base font-bold text-[#0A2E17]"
          >
            <Home className="w-4 h-4 text-[#0D7A3A]" aria-hidden="true" />
            <span>Bloque y número de casa en Barrio Naco</span>
          </label>
          <input
            id="reg-address"
            type="text"
            required
            maxLength={160}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Ej. Bloque 7, casa 14"
            className="w-full min-h-[50px] px-4 py-3 bg-white border-2 border-[#D8D1BA] rounded-xl text-base text-[#0A2E17] focus:border-[#0E9F4A] focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="reg-ref" className="block text-sm sm:text-base font-bold text-[#0A2E17]">
            Referencia para el repartidor (opcional)
          </label>
          <input
            id="reg-ref"
            type="text"
            maxLength={160}
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="Ej. Portón verde frente a la esquina"
            className="w-full min-h-[50px] px-4 py-3 bg-white border-2 border-[#D8D1BA] rounded-xl text-base text-[#0A2E17] focus:border-[#0E9F4A] focus:outline-none"
          />
        </div>

        <div className="pt-2 flex flex-col sm:flex-row gap-3">
          <button
            type="submit"
            disabled={saving || authBusy}
            className="flex-1 min-h-[52px] inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#0E9F4A] text-white text-base font-bold rounded-xl hover:bg-[#0D7A3A] disabled:opacity-50 transition-colors whitespace-nowrap"
          >
            <span>
              {saving
                ? 'Guardando registro...'
                : user
                  ? customerProfile
                    ? 'Actualizar mis datos'
                    : 'Guardar y entrar al catálogo'
                  : 'Registrarme con Google y entrar'}
            </span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>

          {!lockedGate && (
            <button
              type="button"
              onClick={onGoToCatalog}
              className="min-h-[52px] px-5 py-3.5 bg-[#FEF3C7] text-[#0A2E17] text-base font-bold rounded-xl border-2 border-[#D97706]/30 hover:bg-[#FDE047] transition-colors whitespace-nowrap"
            >
              Ver catálogo
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
