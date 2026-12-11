import { useEffect, useState } from 'react';
import { Bluetooth, Printer, Settings2, X } from 'lucide-react';
import { formatLps, type PrintableReceipt } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import {
  getPrinterPaperWidth,
  getSavedPrinter,
  isNativeAndroidPrinterAvailable,
  printEscPosDirect,
  type SavedPrinterConfig,
  type ThermalPaperWidth,
} from '../utils/nativeBluetoothBridge';
import { buildEscPosReceipt } from '../utils/escPosReceipt';
import { BluetoothPrinterModal } from './BluetoothPrinterModal';

interface ThermalReceiptProps {
  receipt: PrintableReceipt | null;
  onClose: () => void;
}

export function ThermalReceipt({ receipt, onClose }: ThermalReceiptProps) {
  const { notify } = useStore();
  const isNative = isNativeAndroidPrinterAvailable();

  const [savedPrinter, setSavedPrinter] = useState<SavedPrinterConfig | null>(() => getSavedPrinter());
  const [paperWidth, setPaperWidth] = useState<ThermalPaperWidth>(() => getPrinterPaperWidth());
  const [printingBt, setPrintingBt] = useState(false);
  const [printerModalOpen, setPrinterModalOpen] = useState(false);

  useEffect(() => {
    if (!receipt) return;
    setSavedPrinter(getSavedPrinter());
    setPaperWidth(getPrinterPaperWidth());
  }, [receipt]);

  if (!receipt) return null;

  async function handleDirectBluetoothPrint() {
    if (!receipt) return;
    if (!savedPrinter) {
      setPrinterModalOpen(true);
      return;
    }

    setPrintingBt(true);
    try {
      const escPosBytes = buildEscPosReceipt(receipt, paperWidth);
      await printEscPosDirect(escPosBytes, savedPrinter.address);
      notify('success', 'Ticket impreso', `Enviado a ${savedPrinter.name} (${paperWidth}).`);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'No se pudo imprimir en la impresora Bluetooth.';
      notify('error', 'Error al imprimir', message);
    } finally {
      setPrintingBt(false);
    }
  }

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A2E17]/60 backdrop-blur-[2px] p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Vista previa de ticket térmico"
        onClick={onClose}
      >
        <div
          className="w-full max-w-sm bg-[#FBF9F3] rounded-2xl border-2 border-[#0D7A3A]/30 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-5 py-3.5 bg-[#0D7A3A] text-white flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Printer className="w-4 h-4 text-[#FDE047] shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <h3 className="font-display text-lg font-bold leading-tight truncate">
                  Ticket Térmico {paperWidth}
                </h3>
                {savedPrinter && (
                  <p className="text-[11px] text-[#FEF08A] truncate">BT: {savedPrinter.name}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar ticket"
              className="w-9 h-9 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-5 overflow-y-auto flex-1 flex justify-center">
            {/* Printable thermal receipt region */}
            <div
              id="thermal-receipt-print-area"
              className="w-full max-w-[300px] bg-white border border-dashed border-[#9CA3AF] rounded-lg p-4 font-mono text-xs text-black space-y-3 shadow-xs"
            >
              <div className="text-center space-y-0.5 border-b border-dashed border-black pb-2.5">
                <p className="text-sm font-bold tracking-tight">PULPERÍA LA ESTACIÓN 67</p>
                <p>Barrio Naco, Cortés, Honduras</p>
                <p>Horario: 6:00 AM a 12:00 PM</p>
              </div>

              <div className="space-y-0.5 text-[11px] border-b border-dashed border-black pb-2.5">
                <div className="flex justify-between gap-2">
                  <span>Ticket:</span>
                  <span className="font-bold">{receipt.ticketId}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Fecha:</span>
                  <span>{receipt.dateLabel}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Tipo:</span>
                  <span>{receipt.channelLabel}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Atendió:</span>
                  <span className="truncate max-w-[160px] text-right">{receipt.cashierName}</span>
                </div>
                {receipt.customerName && (
                  <div className="flex justify-between gap-2">
                    <span>Cliente:</span>
                    <span className="font-bold truncate max-w-[160px] text-right">
                      {receipt.customerName}
                    </span>
                  </div>
                )}
                {receipt.address && (
                  <p className="pt-1">
                    <strong>Dir:</strong> {receipt.address}
                  </p>
                )}
              </div>

              <div className="space-y-1.5 border-b border-dashed border-black pb-2.5">
                <div className="flex justify-between font-bold text-[11px]">
                  <span>CANT · PRODUCTO</span>
                  <span>IMPORTE</span>
                </div>
                {receipt.items.map((item, idx) => (
                  <div key={`${item.name}-${idx}`} className="flex justify-between gap-2 text-[11px]">
                    <span className="break-words">
                      {item.quantity}x {item.name}
                    </span>
                    <span className="shrink-0 tabular-nums">{formatLps(item.lineTotal)}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatLps(receipt.subtotal)}</span>
                </div>
                {receipt.deliveryFee > 0 && (
                  <div className="flex justify-between">
                    <span>Envío moto</span>
                    <span className="tabular-nums">{formatLps(receipt.deliveryFee)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold pt-1 border-t border-black">
                  <span>TOTAL</span>
                  <span className="tabular-nums">{formatLps(receipt.total)}</span>
                </div>
                {receipt.cashReceived !== undefined && receipt.cashReceived > 0 && (
                  <>
                    <div className="flex justify-between pt-1">
                      <span>Efectivo</span>
                      <span className="tabular-nums">{formatLps(receipt.cashReceived)}</span>
                    </div>
                    <div className="flex justify-between font-bold">
                      <span>Cambio</span>
                      <span className="tabular-nums">{formatLps(receipt.changeGiven ?? 0)}</span>
                    </div>
                  </>
                )}
              </div>

              <div className="text-center pt-2 border-t border-dashed border-black text-[11px] space-y-0.5">
                <p className="font-bold">¡Gracias por su compra!</p>
                <p>Pulpería La Estación 67 · Barrio Naco</p>
              </div>
            </div>
          </div>

          <div className="px-5 py-4 bg-white border-t border-[#E6DFCA] space-y-2.5">
            <div className="flex items-center gap-2">
              {isNative ? (
                <button
                  type="button"
                  disabled={printingBt}
                  onClick={() => void handleDirectBluetoothPrint()}
                  className="btn-emerald flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-white text-sm font-bold rounded-xl disabled:opacity-50 whitespace-nowrap"
                >
                  <Bluetooth className="w-4 h-4" aria-hidden="true" />
                  {printingBt
                    ? 'Imprimiendo...'
                    : savedPrinter
                      ? 'Imprimir por Bluetooth'
                      : 'Elegir impresora BT'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="btn-emerald flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-white text-sm font-bold rounded-xl whitespace-nowrap"
                >
                  <Printer className="w-4 h-4" aria-hidden="true" />
                  Imprimir ticket
                </button>
              )}

              <button
                type="button"
                onClick={() => setPrinterModalOpen(true)}
                aria-label="Configurar impresora Bluetooth"
                title="Configurar impresora Bluetooth"
                className="min-h-[48px] w-12 inline-flex items-center justify-center bg-[#FEF3C7] border border-[#D97706]/35 text-[#0A2E17] rounded-xl hover:bg-[#FDE047] transition-colors shrink-0"
              >
                <Settings2 className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              {isNative && (
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-[#FAF7F0] border border-[#DFD7BF] text-[#0A2E17] text-xs font-bold rounded-xl hover:bg-[#EFEAD8] transition-colors whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  Impresión del sistema
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className={`${isNative ? 'px-4' : 'w-full'} min-h-[40px] py-2 bg-[#EFEAD8] text-[#0A2E17] text-xs font-bold rounded-xl hover:bg-[#E5DEC6] transition-colors whitespace-nowrap`}
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      </div>

      <BluetoothPrinterModal
        open={printerModalOpen}
        onClose={() => setPrinterModalOpen(false)}
        onPrinterChange={(nextPrinter, nextWidth) => {
          setSavedPrinter(nextPrinter);
          setPaperWidth(nextWidth);
        }}
      />
    </>
  );
}

