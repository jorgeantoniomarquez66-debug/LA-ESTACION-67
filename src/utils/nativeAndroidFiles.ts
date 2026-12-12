// Puente TypeScript hacia window.AndroidNativeFiles inyectado en MainActivity.java.
// Permite guardar archivos en Descargas (Scoped Storage Android 10+ y Android <=9)
// y compartir imágenes por WhatsApp mediante FileProvider sin FileUriExposedException.

interface AndroidNativeFilesInterface {
  isAvailable?: () => boolean;
  saveBase64ToDownloads?: (fileName: string, mimeType: string, base64Content: string) => string;
  shareImageToWhatsApp?: (fileName: string, base64Image: string, caption: string) => string;
}

declare global {
  interface Window {
    AndroidNativeFiles?: AndroidNativeFilesInterface;
  }
}

export interface NativeFileActionResult {
  ok: boolean;
  savedPath?: string;
  error?: string;
}

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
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

export function isNativeAndroidFilesAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return Boolean(window.AndroidNativeFiles && window.AndroidNativeFiles.isAvailable?.());
  } catch {
    return false;
  }
}

export function saveTextFileCrossPlatform(
  fileName: string,
  content: string,
  mimeType = 'text/csv;charset=utf-8;',
): NativeFileActionResult {
  if (isNativeAndroidFilesAvailable() && window.AndroidNativeFiles?.saveBase64ToDownloads) {
    try {
      const base64 = utf8ToBase64(content);
      const raw = window.AndroidNativeFiles.saveBase64ToDownloads(fileName, mimeType, base64);
      const parsed = JSON.parse(raw) as { ok?: boolean; path?: string; error?: string };
      if (parsed.ok) {
        return { ok: true, savedPath: parsed.path };
      }
      return { ok: false, error: parsed.error || 'No se pudo guardar en Descargas.' };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'Error al guardar en Descargas.',
      };
    }
  }

  // Fallback estándar para navegador web
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return { ok: true };
}

export function saveDataUrlFileCrossPlatform(
  fileName: string,
  dataUrl: string,
  mimeType = 'image/png',
): NativeFileActionResult {
  if (isNativeAndroidFilesAvailable() && window.AndroidNativeFiles?.saveBase64ToDownloads) {
    try {
      const raw = window.AndroidNativeFiles.saveBase64ToDownloads(fileName, mimeType, dataUrl);
      const parsed = JSON.parse(raw) as { ok?: boolean; path?: string; error?: string };
      if (parsed.ok) {
        return { ok: true, savedPath: parsed.path };
      }
      return { ok: false, error: parsed.error || 'No se pudo guardar la imagen en Descargas.' };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'Error al guardar la imagen.',
      };
    }
  }

  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return { ok: true };
}

export async function shareDataUrlToWhatsAppCrossPlatform(
  fileName: string,
  dataUrl: string,
  caption = '',
): Promise<NativeFileActionResult> {
  if (isNativeAndroidFilesAvailable() && window.AndroidNativeFiles?.shareImageToWhatsApp) {
    try {
      const raw = window.AndroidNativeFiles.shareImageToWhatsApp(fileName, dataUrl, caption);
      const parsed = JSON.parse(raw) as { ok?: boolean; error?: string };
      if (parsed.ok) {
        return { ok: true };
      }
      return { ok: false, error: parsed.error || 'No se pudo compartir la imagen.' };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'Error al compartir por WhatsApp.',
      };
    }
  }

  // Fallback web: Web Share API si está disponible o descarga directa
  try {
    const response = await fetch(dataUrl);
    const blob = await response.blob();
    const file = new File([blob], fileName, { type: blob.type || 'image/png' });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      const shareData: ShareData = { files: [file] };
      if (caption.trim()) {
        shareData.text = caption.trim();
      }
      await navigator.share(shareData);
      return { ok: true };
    }
  } catch {
    // Fallback a descarga si el navegador cancela o no soporta archivos en Web Share
  }

  return saveDataUrlFileCrossPlatform(fileName, dataUrl, 'image/png');
}
