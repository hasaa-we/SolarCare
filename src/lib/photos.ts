// Rules and helpers for inspection photos. Shared by the phone screen and the server.
// Free storage is limited, so photos are shrunk IN THE BROWSER before they are uploaded.

export const MAX_PHOTOS_PER_VISIT = 6;
export const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024; // the size the SERVER accepts (after shrinking)
export const MAX_ORIGINAL_BYTES = 20 * 1024 * 1024; // refuse absurd originals before processing

// Returns a message for the person, or null when the file is fine to process
export function validatePhotoFile(file: File): string | null {
  if (!file.type.startsWith("image/")) return "Choose a photo (an image file).";
  if (file.size > MAX_ORIGINAL_BYTES) return "That photo is too large. Try a smaller one.";
  return null;
}

// Shrinks a photo to at most `maxSize` pixels on the long side and saves it as a JPEG.
// A 4 MB phone photo becomes about 300 KB. Runs in the browser only (uses a canvas).
export async function resizeImage(file: File, maxSize = 1600, quality = 0.8): Promise<File> {
  const bitmap = await createImageBitmap(file); // also applies the camera's rotation
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser cannot process photos.");
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
  if (!blob) throw new Error("Could not process the photo.");

  const name = file.name.replace(/\.[^.]+$/, "") || "photo";
  return new File([blob], `${name}.jpg`, { type: "image/jpeg" });
}
