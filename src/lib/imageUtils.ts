const MAX_DATA_URL_LENGTH = 112000;

function encodeCanvasWithinLimit(canvas: HTMLCanvasElement, initialQuality = 0.82): string {
  let quality = initialQuality;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  while (dataUrl.length > MAX_DATA_URL_LENGTH && quality > 0.35) {
    quality = Number((quality - 0.08).toFixed(2));
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }
  return dataUrl;
}

function drawCroppedToCanvas(
  source: HTMLImageElement | HTMLVideoElement,
  sourceWidth: number,
  sourceHeight: number,
  maxDim = 640,
): HTMLCanvasElement {
  const safeW = Math.max(1, sourceWidth);
  const safeH = Math.max(1, sourceHeight);
  const scale = Math.min(1, maxDim / Math.max(safeW, safeH));
  const targetW = Math.max(1, Math.round(safeW * scale));
  const targetH = Math.max(1, Math.round(safeH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo procesar la imagen en este navegador.');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(source, 0, 0, targetW, targetH);
  return canvas;
}

export async function compressImageFileToDataUrl(file: File, maxDim = 640): Promise<string> {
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

    const canvas = drawCroppedToCanvas(img, img.naturalWidth, img.naturalHeight, maxDim);
    return encodeCanvasWithinLimit(canvas);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function captureVideoFrameToDataUrl(video: HTMLVideoElement, maxDim = 640): string {
  const width = video.videoWidth || 640;
  const height = video.videoHeight || 480;
  const canvas = drawCroppedToCanvas(video, width, height, maxDim);
  return encodeCanvasWithinLimit(canvas);
}
