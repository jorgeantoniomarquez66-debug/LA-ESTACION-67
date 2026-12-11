// Puente TypeScript hacia el motor Java Bluetooth Classic (SPP/RFCOMM)
// inyectado en MainActivity.java dentro del APK de Capacitor 6.
// No usa Web Bluetooth ni cordova-plugin-bluetooth-serial.

export interface PairedBluetoothPrinter {
  name: string;
  address: string;
  bonded: boolean;
}

export interface SavedPrinterConfig {
  name: string;
  address: string;
}

export type ThermalPaperWidth = '58mm' | '80mm';

interface AndroidPrinterNativeInterface {
  isAvailable?: () => boolean;
  isConnected?: () => boolean;
  getConnectedAddress?: () => string;
  getPairedPrinters?: () => string;
  connectAsync?: (macAddress: string, requestId: string) => void;
  disconnectAsync?: (requestId: string) => void;
  printBase64Async?: (base64Data: string, macAddress: string, requestId: string) => void;
}

interface NativeBluetoothPermissionsInterface {
  hasPermissions?: () => boolean;
  requestPermissions?: () => void;
}

interface AndroidPrinterEventDetail {
  requestId?: string;
  action?: 'connect' | 'disconnect' | 'print';
  ok?: boolean;
  address?: string;
  error?: string;
}

declare global {
  interface Window {
    AndroidPrinter?: AndroidPrinterNativeInterface;
    NativeBluetoothPermissions?: NativeBluetoothPermissionsInterface;
  }
}

const STORAGE_PRINTER_KEY = 'la_estacion_67_bt_printer_v1';
const STORAGE_PAPER_WIDTH_KEY = 'la_estacion_67_bt_paper_width_v1';

let requestCounter = 0;

function createRequestId(prefix: string): string {
  requestCounter += 1;
  return `${prefix}-${Date.now()}-${requestCounter}`;
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  const step = 0x4000;
  for (let i = 0; i < bytes.length; i += step) {
    const slice = bytes.subarray(i, Math.min(i + step, bytes.length));
    let chunk = '';
    for (let j = 0; j < slice.length; j += 1) {
      chunk += String.fromCharCode(slice[j]);
    }
    binary += chunk;
  }
  return btoa(binary);
}

function waitForPrinterEvent(requestId: string, timeoutMs = 18000): Promise<AndroidPrinterEventDetail> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      window.removeEventListener('android-printer-event', handleEvent as EventListener);
      reject(new Error('Tiempo de espera agotado al comunicar con la impresora Bluetooth.'));
    }, timeoutMs);

    function handleEvent(event: Event) {
      const custom = event as CustomEvent<AndroidPrinterEventDetail>;
      const detail = custom.detail;
      if (!detail || detail.requestId !== requestId) return;

      window.clearTimeout(timer);
      window.removeEventListener('android-printer-event', handleEvent as EventListener);

      if (detail.ok) {
        resolve(detail);
      } else {
        reject(new Error(detail.error || 'No se pudo completar la operación con la impresora.'));
      }
    }

    window.addEventListener('android-printer-event', handleEvent as EventListener);
  });
}

export function isNativeAndroidPrinterAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return Boolean(window.AndroidPrinter && window.AndroidPrinter.isAvailable?.());
  } catch {
    return false;
  }
}

export function hasBluetoothPermissions(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return Boolean(window.NativeBluetoothPermissions?.hasPermissions?.());
  } catch {
    return false;
  }
}

export function requestBluetoothPermissions(): Promise<boolean> {
  if (typeof window === 'undefined' || !window.NativeBluetoothPermissions?.requestPermissions) {
    return Promise.resolve(false);
  }

  if (hasBluetoothPermissions()) {
    return Promise.resolve(true);
  }

  return new Promise((resolve) => {
    const timer = window.setTimeout(() => {
      window.removeEventListener('native-bt-permissions-result', handleResult as EventListener);
      resolve(hasBluetoothPermissions());
    }, 30000);

    function handleResult(event: Event) {
      const custom = event as CustomEvent<{ granted?: boolean }>;
      window.clearTimeout(timer);
      window.removeEventListener('native-bt-permissions-result', handleResult as EventListener);
      resolve(Boolean(custom.detail?.granted));
    }

    window.addEventListener('native-bt-permissions-result', handleResult as EventListener);
    window.NativeBluetoothPermissions?.requestPermissions?.();
  });
}

export async function listPairedBluetoothPrinters(): Promise<PairedBluetoothPrinter[]> {
  if (!isNativeAndroidPrinterAvailable() || !window.AndroidPrinter?.getPairedPrinters) {
    return [];
  }

  const granted = await requestBluetoothPermissions();
  if (!granted) {
    throw new Error('Debes aceptar el permiso "Dispositivos cercanos" para ver tus impresoras Bluetooth.');
  }

  const rawJson = window.AndroidPrinter.getPairedPrinters();
  try {
    const parsed = JSON.parse(rawJson) as PairedBluetoothPrinter[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function connectBluetoothPrinter(macAddress: string): Promise<void> {
  if (!isNativeAndroidPrinterAvailable() || !window.AndroidPrinter?.connectAsync) {
    throw new Error('El motor nativo Bluetooth solo está disponible dentro de la app Android instalada.');
  }

  const granted = await requestBluetoothPermissions();
  if (!granted) {
    throw new Error('Debes aceptar el permiso "Dispositivos cercanos" para conectar la impresora.');
  }

  const requestId = createRequestId('connect');
  const pending = waitForPrinterEvent(requestId, 16000);
  window.AndroidPrinter.connectAsync(macAddress.trim(), requestId);
  await pending;
}

export async function disconnectBluetoothPrinter(): Promise<void> {
  if (!isNativeAndroidPrinterAvailable() || !window.AndroidPrinter?.disconnectAsync) {
    return;
  }
  const requestId = createRequestId('disconnect');
  const pending = waitForPrinterEvent(requestId, 6000);
  window.AndroidPrinter.disconnectAsync(requestId);
  await pending;
}

export async function printEscPosDirect(
  escPosUint8Array: Uint8Array,
  macAddress?: string,
): Promise<void> {
  if (!isNativeAndroidPrinterAvailable() || !window.AndroidPrinter?.printBase64Async) {
    throw new Error('La impresión térmica Bluetooth directa solo funciona en el APK Android nativo.');
  }

  const granted = await requestBluetoothPermissions();
  if (!granted) {
    throw new Error('Acepta el permiso "Dispositivos cercanos" para imprimir el ticket.');
  }

  const targetMac = macAddress?.trim() || getSavedPrinter()?.address || getConnectedPrinterAddress();
  if (!targetMac) {
    throw new Error('Selecciona primero una impresora Bluetooth térmica en la configuración.');
  }

  const base64Payload = uint8ArrayToBase64(escPosUint8Array);
  const requestId = createRequestId('print');
  const pending = waitForPrinterEvent(requestId, 20000);
  window.AndroidPrinter.printBase64Async(base64Payload, targetMac, requestId);
  await pending;
}

export function isPrinterConnected(): boolean {
  if (!isNativeAndroidPrinterAvailable()) return false;
  try {
    return Boolean(window.AndroidPrinter?.isConnected?.());
  } catch {
    return false;
  }
}

export function getConnectedPrinterAddress(): string {
  if (!isNativeAndroidPrinterAvailable()) return '';
  try {
    return window.AndroidPrinter?.getConnectedAddress?.() || '';
  } catch {
    return '';
  }
}

export function getSavedPrinter(): SavedPrinterConfig | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_PRINTER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedPrinterConfig;
    if (parsed && typeof parsed.address === 'string' && parsed.address.trim()) {
      return {
        name: parsed.name || 'Impresora Bluetooth',
        address: parsed.address.trim(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function savePrinter(printer: SavedPrinterConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_PRINTER_KEY, JSON.stringify(printer));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearSavedPrinter(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_PRINTER_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getPrinterPaperWidth(): ThermalPaperWidth {
  if (typeof window === 'undefined') return '80mm';
  try {
    const raw = window.localStorage.getItem(STORAGE_PAPER_WIDTH_KEY);
    return raw === '58mm' ? '58mm' : '80mm';
  } catch {
    return '80mm';
  }
}

export function setPrinterPaperWidth(width: ThermalPaperWidth): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_PAPER_WIDTH_KEY, width);
  } catch {
    // Ignore storage errors
  }
}
