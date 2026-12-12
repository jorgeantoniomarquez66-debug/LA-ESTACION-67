import { Check, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function ToastStack() {
  const { toasts, dismissToast } = useStore();

  if (toasts.length === 0) return null;

  const compactToasts = toasts.filter((toast) => toast.compact);
  const standardToasts = toasts.filter((toast) => !toast.compact);

  return (
    <>
      {/* Standard System Notifications (errors, order confirmation, admin actions) */}
      {standardToasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed top-[4.5rem] sm:top-20 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-5 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
        >
          {standardToasts.map((toast) => (
            <div
              key={toast.id}
              className={`pointer-events-auto rounded-2xl px-4 py-3 shadow-[0_14px_30px_-10px_rgba(10,46,23,0.32)] border flex items-start justify-between gap-3 backdrop-blur-md ${
                toast.tone === 'error'
                  ? 'bg-[#FEF2F2]/95 border-[#DC2626]/30 text-[#7F1D1D]'
                  : toast.tone === 'success'
                    ? 'bg-[#0A3D1F]/95 border-[#FDE047]/65 text-white'
                    : 'bg-[#FFFBEB]/95 border-[#D97706]/35 text-[#0A2E17]'
              }`}
            >
              <div className="min-w-0">
                <p className="text-sm font-bold leading-snug">{toast.title}</p>
                {toast.detail && (
                  <p
                    className={`text-xs mt-0.5 leading-snug ${
                      toast.tone === 'success' ? 'text-[#FEF08A]' : 'opacity-85'
                    }`}
                  >
                    {toast.detail}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Cerrar notificación"
                className="p-1 rounded-lg hover:bg-black/10 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Fast 1-Second Mini Add-to-Cart Toast (non-blocking, stays out of the way at bottom-center) */}
      {compactToasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] left-1/2 -translate-x-1/2 z-40 pointer-events-none flex flex-col items-center gap-1.5 max-w-[88vw]"
        >
          {compactToasts.map((toast) => (
            <div
              key={toast.id}
              className="animate-mini-toast inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#08351A]/94 text-white border border-[#FDE047]/60 shadow-[0_10px_24px_-8px_rgba(6,29,15,0.45)] backdrop-blur-md max-w-full"
            >
              <span className="w-4 h-4 rounded-full bg-[#FDE047] text-[#0A2E17] inline-flex items-center justify-center shrink-0">
                <Check className="w-3 h-3 stroke-[3]" aria-hidden="true" />
              </span>
              <span className="text-xs font-bold leading-none truncate">{toast.title}</span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
