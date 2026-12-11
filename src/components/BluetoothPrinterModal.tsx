import { useEffect, useState } from 'react';
import {
  Bluetooth,
  CheckCircle2,
  Printer,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import {
  clearSavedPrinter,
  connectBluetoothPrinter,
  disconnectBluetoothPrinter,
  getPrinterPaperWidth,
  getSavedPrinter,
  isNativeAndroidPrinterAvailable,
  listPairedBluetoothPrinters,
  printEscPosDirect,
  savePrinter,
  setPrinterPaperWidth,
  type PairedBluetoothPrinter,
  type SavedPrinterConfig,
  type ThermalPaperWidth,
} from '../utils/nativeBluetoothBridge';
import { buildEscPosTestTicket } from '../utils/escPosReceipt';
import { useStore } from '../context/StoreContext';

interface BluetoothPrinterModalProps {
  open: boolean;
  onClose: () => void;
  onPrinterChange?: (printer: SavedPrinterConfig | null, width: ThermalPaperWidth) => void;
}

export function BluetoothPrinterModal({
  open,
  onClose,
  onPrinterChange,
}: BluetoothPrinterModalProps) {
  const { notify } = useStore();
  const isNative = isNativeAndroidPrinterAvailable();

  const [savedPrinter, setSavedPrinter] = useState<SavedPrinterConfig | null>(() => getSavedPrinter());
  const [paperWidth, setPaperWidthState] = useState<ThermalPaperWidth>(() => getPrinterPaperWidth());
  const [pairedPrinters, setPairedPrinters] = useState<PairedBluetoothPrinter[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [connectingMac, setConnectingMac] = useState<string | null>(null);
  const [testingPrint, setTestingPrint] = useState(false);
  const [inlineError, setInlineError] = useState('');

  useEffect(() => {
    if (!open) return;
    setSavedPrinter(getSavedPrinter());
    setPaperWidthState(getPrinterPaperWidth());
    setInlineError('');
    if (isNative) {
      void loadPairedPrinters();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isNative]);

  if (!open) return null;

  async function loadPairedPrinters() {
    setLoadingList(true);
    setInlineError('');
    try {
      const devices = await listPairedBluetoothPrinters();
      setPairedPrinters(devices);
      if (devices.length === 0) {
        setInlineError(
          'No se encontraron impresoras emparejadas. Empareja tu impresora primero en Ajustes → Bluetooth del teléfono.',
        );
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'No se pudo consultar el Bluetooth.';
      setInlineError(message);
    } finally {
      setLoadingList(false);
    }
  }

  function handleSelectPaperWidth(nextWidth: ThermalPaperWidth) {
    setPaperWidthState(nextWidth);
    setPrinterPaperWidth(nextWidth);
    onPrinterChange?.(savedPrinter, nextWidth);
  }

  async function handleConnectAndSave(device: PairedBluetoothPrinter) {
    setConnectingMac(device.address);
    setInlineError('');
    try {
      await connectBluetoothPrinter(device.address);
      const nextSaved: SavedPrinterConfig = {
        name: device.name,
        address: device.address,
      };
      savePrinter(nextSaved);
      setSavedPrinter(nextSaved);
      onPrinterChange?.(nextSaved, paperWidth);
      notify('success', 'Impresora conectada', `${device.name} lista para imprimir tickets.`);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'No se pudo conectar con la impresora.';
      setInlineError(message);
      notify('error', 'Error de conexión Bluetooth', message);
    } finally {
      setConnectingMac(null);
    }
  }

  async function handlePrintTest() {
    if (!savedPrinter) return;
    setTestingPrint(true);
    setInlineError('');
    try {
      const bytes = buildEscPosTestTicket(paperWidth, savedPrinter.name);
      await printEscPosDirect(bytes, savedPrinter.address);
      notify('success', 'Prueba enviada', `Ticket de prueba impreso en ${savedPrinter.name}.`);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'No se pudo enviar el ticket de prueba.';
      setInlineError(message);
      notify('error', 'Error al imprimir prueba', message);
    } finally {
      setTestingPrint(false);
    }
  }

  async function handleForgetPrinter() {
    try {
      await disconnectBluetoothPrinter();
    } catch {
      // Ignore disconnect errors when clearing saved printer
    }
    clearSavedPrinter();
    setSavedPrinter(null);
    onPrinterChange?.(null, paperWidth);
    notify('info', 'Impresora removida', 'Puedes elegir otra impresora cuando gustes.');
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#061D0F]/65 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Configurar impresora térmica Bluetooth"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#FAF7F0] rounded-3xl border border-[#DFD7BF] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-[#08351A] via-[#0D6B33] to-[#0E9F4A] text-white px-5 py-4 flex items-center justify-between gap-3 border-b border-[#FDE047]/35">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Bluetooth className="w-5 h-5 text-[#FDE047]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-lg font-bold leading-tight truncate">
                Impresora Térmica Bluetooth
              </h3>
              <p className="text-[11px] text-[#FEF08A] truncate">
                Bluetooth Classic ESC/POS · 58mm y 80mm
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar configuración de impresora"
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* Paper Width Selector */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-[#0A2E17] uppercase tracking-wider">
              Ancho del rollo térmico
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {(['58mm', '80mm'] as ThermalPaperWidth[]).map((width) => {
                const active = paperWidth === width;
                return (
                  <button
                    key={width}
                    type="button"
                    onClick={() => handleSelectPaperWidth(width)}
                    className={`min-h-[44px] px-4 py-2.5 rounded-xl font-bold text-sm border transition-all ${
                      active
                        ? 'btn-emerald text-white border-transparent'
                        : 'bg-white text-[#0A2E17] border-[#DFD7BF] hover:border-[#0E9F4A]'
                    }`}
                  >
                    Papel {width}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Saved Printer Card */}
          {savedPrinter && (
            <div className="surface-card rounded-2xl p-4 space-y-3 border-[#0E9F4A]/35 bg-[#ECFDF5]/60">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0">
                  <CheckCircle2 className="w-5 h-5 text-[#0D7A3A] shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#0D7A3A] uppercase tracking-wide">
                      Impresora guardada
                    </p>
                    <p className="text-sm font-bold text-[#0A2E17] truncate">{savedPrinter.name}</p>
                    <p className="font-mono text-xs text-[#355340]">{savedPrinter.address}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleForgetPrinter()}
                  aria-label="Quitar impresora guardada"
                  className="w-9 h-9 rounded-xl bg-white border border-[#DFD7BF] text-[#5B6B60] hover:text-[#C81E1E] hover:border-[#C81E1E]/40 flex items-center justify-center shrink-0 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {isNative && (
                <button
                  type="button"
                  disabled={testingPrint}
                  onClick={() => void handlePrintTest()}
                  className="btn-gold w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 text-[#0A2E17] text-sm font-bold rounded-xl disabled:opacity-50"
                >
                  <Printer className="w-4 h-4" aria-hidden="true" />
                  {testingPrint ? 'Imprimiendo prueba...' : 'Imprimir ticket de prueba'}
                </button>
              )}
            </div>
          )}

          {/* Native Android Bluetooth Paired Printers List */}
          {isNative ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#0A2E17] uppercase tracking-wider">
                  Impresoras emparejadas
                </p>
                <button
                  type="button"
                  disabled={loadingList}
                  onClick={() => void loadPairedPrinters()}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#DFD7BF] rounded-xl text-xs font-bold text-[#0A2E17] hover:border-[#0E9F4A] disabled:opacity-50 transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`} />
                  {loadingList ? 'Buscando...' : 'Actualizar'}
                </button>
              </div>

              {inlineError && (
                <p className="text-xs font-medium text-[#7C2D12] bg-[#FEF3C7] border border-[#D97706]/35 rounded-xl px-3.5 py-2.5 leading-relaxed">
                  {inlineError}
                </p>
              )}

              {pairedPrinters.length > 0 && (
                <ul className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {pairedPrinters.map((device) => {
                    const isSelected = savedPrinter?.address === device.address;
                    const isBusy = connectingMac === device.address;
                    return (
                      <li
                        key={device.address}
                        className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-colors ${
                          isSelected
                            ? 'bg-[#ECFDF5] border-[#0E9F4A]'
                            : 'bg-white border-[#E5DEC9]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#0A2E17] truncate">{device.name}</p>
                          <p className="font-mono text-xs text-[#355340]">{device.address}</p>
                        </div>
                        <button
                          type="button"
                          disabled={Boolean(connectingMac)}
                          onClick={() => void handleConnectAndSave(device)}
                          className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all disabled:opacity-50 ${
                            isSelected
                              ? 'bg-[#0D7A3A] text-white'
                              : 'btn-emerald text-white'
                          }`}
                        >
                          {isBusy ? 'Conectando...' : isSelected ? 'Reconectar' : 'Conectar'}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}

              <p className="text-[11px] text-[#355340] leading-relaxed">
                Consejo: Empareja tu impresora térmica una sola vez en{' '}
                <strong>Ajustes → Bluetooth</strong> de Android y acepta el permiso{' '}
                <strong>Dispositivos cercanos</strong>.
              </p>
            </div>
          ) : (
            <div className="surface-card rounded-2xl p-4 space-y-2">
              <p className="text-sm font-bold text-[#0A2E17]">
                Modo navegador detectado
              </p>
              <p className="text-xs text-[#355340] leading-relaxed">
                La impresión directa por Bluetooth Classic (58mm/80mm) se activa automáticamente al
                abrir la app desde el APK instalado en Android. En el navegador puedes seguir
                imprimiendo con el diálogo estándar y dejar guardado tu ancho de papel.
              </p>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 bg-white border-t border-[#E6DFCA] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2 bg-[#EFEAD8] text-[#0A2E17] text-sm font-bold rounded-xl hover:bg-[#E5DEC6] transition-colors"
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  );
}
