/** Target max compressed size (~500 KiB) for Storage on free-tier budgets */
export const STORAGE_IMAGE_MAX_BYTES = 500 * 1024;

async function blobFromCanvasJPEG(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((b) => resolve(b), 'image/jpeg', quality);
  });
  if (!blob) throw new Error('Walang nabuo na larawan.');
  return blob;
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Hindi nabasa ang imahe'));
    };
    img.src = url;
  });
}

function scaleDimensions(w: number, h: number, maxSide: number): { cw: number; ch: number } {
  const m = Math.max(w, h);
  if (m <= maxSide) return { cw: w, ch: h };
  const r = maxSide / m;
  return { cw: Math.max(1, Math.round(w * r)), ch: Math.max(1, Math.round(h * r)) };
}

async function rasterizeToCanvas(
  file: File,
  canvas: HTMLCanvasElement,
  maxSide: number,
): Promise<void> {
  let w = 0;
  let h = 0;
  try {
    const bmp = await createImageBitmap(file);
    w = bmp.width;
    h = bmp.height;
    const { cw, ch } = scaleDimensions(w, h, maxSide);
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Walang canvas context');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(bmp, 0, 0, cw, ch);
    bmp.close();
    return;
  } catch {
    const img = await loadImageElement(file);
    w = img.naturalWidth;
    h = img.naturalHeight;
    const { cw, ch } = scaleDimensions(w, h, maxSide);
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Walang canvas context');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, 0, 0, cw, ch);
  }
}

/** Shrinks to JPEG aiming at maxBytes via quality tweak + shrinking longest edge. */
export async function compressImageFileToMaxBytes(
  file: File,
  maxBytes: number = STORAGE_IMAGE_MAX_BYTES,
): Promise<Blob> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Mag-upload lamang ng image file.');
  }

  const canvas = document.createElement('canvas');
  let maxSide = 1920;

  while (maxSide >= 480) {
    await rasterizeToCanvas(file, canvas, maxSide);

    let low = 0.42;
    let high = 0.9;
    let best: Blob | null = null;

    for (let i = 0; i < 12; i++) {
      const q = (low + high) / 2;
      const blob = await blobFromCanvasJPEG(canvas, q);
      if (blob.size <= maxBytes) {
        best = blob;
        low = q;
      } else {
        high = q;
      }
    }

    if (best && best.size <= maxBytes) {
      return best;
    }

    const smallest = await blobFromCanvasJPEG(canvas, 0.42);
    if (smallest.size <= maxBytes) {
      return smallest;
    }

    maxSide = Math.floor(maxSide * 0.82);
  }

  await rasterizeToCanvas(file, canvas, 480);
  return blobFromCanvasJPEG(canvas, 0.4);
}
