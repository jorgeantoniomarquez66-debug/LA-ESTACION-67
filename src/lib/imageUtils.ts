const MAX_DATA_URL_LENGTH = 420000;

function supportsWebpDataUrl(): boolean {
  try {
    const probe = document.createElement('canvas');
    probe.width = 2;
    probe.height = 2;
    return probe.toDataURL('image/webp', 0.85).startsWith('data:image/webp;base64,');
  } catch {
    return false;
  }
}

function encodeCanvasWithinLimit(
  canvas: HTMLCanvasElement,
  initialQuality = 0.9,
): string {
  const mimeType = supportsWebpDataUrl() ? 'image/webp' : 'image/jpeg';
  let quality = initialQuality;
  let dataUrl = canvas.toDataURL(mimeType, quality);

  while (dataUrl.length > MAX_DATA_URL_LENGTH && quality > 0.62) {
    quality = Number((quality - 0.06).toFixed(2));
    dataUrl = canvas.toDataURL(mimeType, quality);
  }

  // Fallback downscale only if still over ceiling so quality never becomes blocky/pixelated
  if (dataUrl.length > MAX_DATA_URL_LENGTH && Math.max(canvas.width, canvas.height) > 720) {
    const ratio = 0.82;
    const reduced = document.createElement('canvas');
    reduced.width = Math.max(1, Math.round(canvas.width * ratio));
    reduced.height = Math.max(1, Math.round(canvas.height * ratio));
    const rCtx = reduced.getContext('2d');
    if (rCtx) {
      rCtx.imageSmoothingEnabled = true;
      rCtx.imageSmoothingQuality = 'high';
      rCtx.fillStyle = '#FFFFFF';
      rCtx.fillRect(0, 0, reduced.width, reduced.height);
      rCtx.drawImage(canvas, 0, 0, reduced.width, reduced.height);
      dataUrl = reduced.toDataURL(mimeType, 0.84);
    }
  }

  return dataUrl;
}

/**
 * Progressive step-down canvas resampling prevents jagged/pixelated aliasing
 * when shrinking large phone camera photos (e.g., 4000x3000 -> 1000x750).
 */
function drawResampledToCanvas(
  source: HTMLImageElement | HTMLVideoElement,
  sourceWidth: number,
  sourceHeight: number,
  maxDim = 1000,
): HTMLCanvasElement {
  const safeW = Math.max(1, sourceWidth);
  const safeH = Math.max(1, sourceHeight);
  const scale = Math.min(1, maxDim / Math.max(safeW, safeH));
  const targetW = Math.max(1, Math.round(safeW * scale));
  const targetH = Math.max(1, Math.round(safeH * scale));

  let currentSource: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement = source;
  let curW = safeW;
  let curH = safeH;

  // Step down by half until within 2x of target dimensions for crisp high-frequency detail
  while (curW * 0.5 > targetW && curH * 0.5 > targetH) {
    const nextW = Math.max(targetW, Math.round(curW * 0.5));
    const nextH = Math.max(targetH, Math.round(curH * 0.5));
    const stepCanvas = document.createElement('canvas');
    stepCanvas.width = nextW;
    stepCanvas.height = nextH;
    const stepCtx = stepCanvas.getContext('2d');
    if (!stepCtx) {
      break;
    }
    stepCtx.imageSmoothingEnabled = true;
    stepCtx.imageSmoothingQuality = 'high';
    stepCtx.drawImage(currentSource, 0, 0, nextW, nextH);
    currentSource = stepCanvas;
    curW = nextW;
    curH = nextH;
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo procesar la imagen en este navegador.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(currentSource, 0, 0, targetW, targetH);
  return canvas;
}

export async function compressImageFileToDataUrl(
  file: File,
  maxDim = 1000,
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selecciona un archivo de imagen válido (JPG, PNG o WebP).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
      el.src = objectUrl;
    });

    const canvas = drawResampledToCanvas(img, img.naturalWidth, img.naturalHeight, maxDim);
    return encodeCanvasWithinLimit(canvas);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function captureVideoFrameToDataUrl(
  video: HTMLVideoElement,
  maxDim = 1000,
): string {
  const width = video.videoWidth || 1280;
  const height = video.videoHeight || 960;
  const canvas = drawResampledToCanvas(video, width, height, maxDim);
  return encodeCanvasWithinLimit(canvas);
}
