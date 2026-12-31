export interface CompressedImageResult {
  blob: Blob;
  mimeType: string;
  width: number;
  height: number;
  size: number;
}

/**
 * Compress an uploaded/captured image on the client before storing in IndexedDB.
 * Caps the longest side to `maxDimension` (default 1200px) and prefers WebP with JPEG fallback.
 */
export async function compressImage(
  file: File,
  maxDimension = 1200,
  quality = 0.8
): Promise<CompressedImageResult> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('无法读取图片文件'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.naturalWidth, img.naturalHeight));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('无法创建画布');
    ctx.drawImage(img, 0, 0, width, height);

    const toBlob = (type: string) =>
      new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

    let blob = await toBlob('image/webp');
    let mimeType = 'image/webp';
    if (!blob || blob.size === 0) {
      blob = await toBlob('image/jpeg');
      mimeType = 'image/jpeg';
    }
    if (!blob) throw new Error('图片压缩失败');

    return {
      blob,
      mimeType,
      width,
      height,
      size: blob.size,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
