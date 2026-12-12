/** Longest edge and quality of the copy sent to the server: sharp on a phone screen, a fraction of the camera file. */
export const UPLOAD_MAX_SIDE = 1600;
export const UPLOAD_QUALITY = 0.82;

/** Scale `width`x`height` down so the longest edge is at most `max` (never up). */
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

const toBlob = (canvas: HTMLCanvasElement) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", UPLOAD_QUALITY));

/**
 * Shrink and re-encode a photo as WebP before upload, saving the buyer's mobile data.
 * Falls back to the original file when the browser cannot decode/encode it or the result is not smaller;
 * the backend re-encodes every upload anyway, so this is purely a bandwidth optimisation.
 */
export async function compressImage(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const { width, height } = fitWithin(bitmap.width, bitmap.height, UPLOAD_MAX_SIDE);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const blob = await toBlob(canvas);
    if (!blob || blob.type !== "image/webp" || blob.size >= file.size) return file;
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.webp`, { type: "image/webp" });
  } catch {
    return file;
  }
}
