import { describe, expect, it } from "vitest";
import { detectPhotoType } from "@/lib/photo-type";

// The server never trusts the file type the browser claims: it reads the first bytes instead.
describe("detectPhotoType", () => {
  it("recognises a JPEG", () => {
    expect(detectPhotoType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00]))?.contentType).toBe("image/jpeg");
  });

  it("recognises a PNG", () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    expect(detectPhotoType(png)?.contentType).toBe("image/png");
  });

  it("recognises a WebP", () => {
    const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
    expect(detectPhotoType(webp)?.extension).toBe("webp");
  });

  it("refuses a text file even if it is named .jpg", () => {
    expect(detectPhotoType(new TextEncoder().encode("this is not a picture"))).toBeNull();
  });

  it("refuses an empty file and a file that is too short", () => {
    expect(detectPhotoType(new Uint8Array([]))).toBeNull();
    expect(detectPhotoType(new Uint8Array([0xff, 0xd8]))).toBeNull();
  });

  it("refuses a RIFF file that is not WebP (for example a WAV sound)", () => {
    const wav = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x41, 0x56, 0x45]);
    expect(detectPhotoType(wav)).toBeNull();
  });
});
