import { BarChart3, Lock, ScanBarcode, ShoppingBag, X } from 'lucide-react';

interface StaffAccessModalProps {
  open: boolean;
  currentPortal: 'cliente' | 'vendedor' | 'gerente';
  onSelectPortal: (portal: 'cliente' | 'vendedor' | 'gerente') => void;
  onClose: () => void;
}

export function StaffAccessModal({
  open,
  currentPortal,
  onSelectPortal,
  onClose,
}: StaffAccessModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#061D0F]/70 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Acceso privado para personal de La Estación 67"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-[#FAF7F0] rounded-3xl border border-[#DFD7BF] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-[#072312] via-[#0B3D1F] to-[#0E6D35] text-white px-5 py-4 flex items-center justify-between gap-3 border-b border-[#FDE047]/35">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/10 ring-1 ring-[#FDE047]/40 flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4 text-[#FDE047]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-[#FDE047] leading-tight truncate">
                Acceso de Personal
              </h2>
              <p className="text-[11px] text-white/80 truncate">
                Pulpería La Estación 67 · Uso interno
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar acceso de personal"
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          <button
            type="button"
            onClick={() => {
              onSelectPortal('vendedor');
              onClose();
            }}
            className={`w-full text-left p-4 rounded-2xl border transition-all flex items-center gap-3.5 min-h-[64px] ${
              currentPortal === 'vendedor'
                ? 'bg-[#FEFCE8] border-[#CA8A04] ring-1 ring-[#CA8A04]/40'
                : 'bg-white border-[#E5DEC9] hover:border-[#CA8A04]'
            }`}
          >
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#FEFCE8] to-[#FEF08A] text-[#92400E] flex items-center justify-center shrink-0">
              <ScanBarcode className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="font-display text-base font-bold text-[#0A2E17]">Vendedor Local (POS)</p>
              <p className="text-xs text-[#3A5643]">
                Caja, escáner, impresora Bluetooth y entregas
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectPortal('gerente');
              onClose();
            }}
            className={`w-full text-left p-4 rounded-2xl border transition-all flex items-center gap-3.5 min-h-[64px] ${
              currentPortal === 'gerente'
                ? 'bg-[#FEF2F2] border-[#C81E1E] ring-1 ring-[#C81E1E]/35'
                : 'bg-white border-[#E5DEC9] hover:border-[#C81E1E]'
            }`}
          >
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#FEF2F2] to-[#FEE2E2] text-[#C81E1E] flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="font-display text-base font-bold text-[#0A2E17]">Gerente</p>
              <p className="text-xs text-[#3A5643]">
                Finanzas, inventario, envíos, anuncios y equipo
              </p>
            </div>
          </button>

          {currentPortal !== 'cliente' && (
            <button
              type="button"
              onClick={() => {
                onSelectPortal('cliente');
                onClose();
              }}
              className="w-full text-left p-4 rounded-2xl border bg-white border-[#E5DEC9] hover:border-[#0E9F4A] transition-all flex items-center gap-3.5 min-h-[60px]"
            >
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#ECFDF5] to-[#D1FAE5] text-[#0D7A3A] flex items-center justify-center shrink-0">
                <ShoppingBag className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="font-display text-base font-bold text-[#0A2E17]">Volver a Tienda</p>
                <p className="text-xs text-[#3A5643]">Vista de cliente y catálogo público</p>
              </div>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
