/** Shrinks a chosen photo so it is small enough to store (max 900px, JPEG). */
export async function fileToDataUrl(file: File, maxSide = 900, quality = 0.85): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('That file is not a valid image.'));
      el.src = objectUrl;
    });
    const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Image processing is not available in this browser.');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/** Validates a chosen file, then shrinks it. Throws a readable message when it is not usable. */
export async function pickPhoto(file: File | undefined | null): Promise<string | null> {
  if (!file) return null;
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
    throw new Error('Please choose a PNG, JPG or WebP photo.');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('That photo is too large. Please choose one under 12 MB.');
  }
  return fileToDataUrl(file);
}
