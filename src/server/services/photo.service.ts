import "server-only";
import { randomUUID } from "node:crypto";
import { detectPhotoType } from "@/lib/photo-type";
import { MAX_PHOTOS_PER_VISIT, MAX_PHOTO_BYTES } from "@/lib/photos";
import type { PhotoDto } from "@/lib/photos-api";
import { assertTechnician } from "@/server/auth/permissions";
import type { AuthUser } from "@/server/auth/session";
import { AppError } from "@/server/errors";
import { photoRepo } from "@/server/repositories/photo.repository";
import { visitRepo } from "@/server/repositories/visit.repository";
import { storage } from "@/server/storage";

type PhotoRow = Awaited<ReturnType<typeof photoRepo.listByVisit>>[number];

// The address the screens use. It is OUR authorized route, never a storage address.
const toDto = (row: PhotoRow): PhotoDto => ({
  id: row.id,
  visitId: row.visitId,
  url: `/api/photos/${row.id}`,
  contentType: row.contentType,
  sizeBytes: row.sizeBytes,
  createdAt: row.createdAt.toISOString(),
});

// Technicians only ever see their own visits. Owners see every visit of their business.
const technicianFilter = (user: AuthUser) => (user.role === "TECHNICIAN" ? user.id : undefined);

export const photoService = {
  async list(user: AuthUser, visitId: string): Promise<PhotoDto[]> {
    const visit = await visitRepo.findById(user.businessId, visitId, technicianFilter(user));
    if (!visit) throw new AppError("NOT_FOUND", "Visit not found", 404);
    const rows = await photoRepo.listByVisit(user.businessId, visit.id);
    return rows.map(toDto);
  },

  // The assigned technician adds ONE photo to a visit that is in progress
  async upload(user: AuthUser, visitId: string, file: File): Promise<PhotoDto> {
    assertTechnician(user);

    const visit = await visitRepo.findById(user.businessId, visitId, user.id);
    if (!visit) throw new AppError("NOT_FOUND", "Visit not found", 404);
    if (visit.status !== "IN_PROGRESS") {
      throw new AppError("INVALID_TRANSITION", "Start the visit before adding photos", 409);
    }

    if (file.size > MAX_PHOTO_BYTES) {
      throw new AppError("VALIDATION_ERROR", "The photo is too large", 400);
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    // The real format comes from the file's first bytes, not from what the browser claims
    const type = detectPhotoType(bytes);
    if (!type) throw new AppError("VALIDATION_ERROR", "Only JPEG, PNG or WebP photos are allowed", 400);

    if ((await photoRepo.countByVisit(user.businessId, visit.id)) >= MAX_PHOTOS_PER_VISIT) {
      throw new AppError(
        "PHOTO_LIMIT_REACHED",
        `A visit can have at most ${MAX_PHOTOS_PER_VISIT} photos`,
        409,
      );
    }

    // The key starts with the business and the visit, followed by a random name nobody can guess
    const storageKey = `${user.businessId}/${visit.id}/${randomUUID()}.${type.extension}`;
    await storage.put(storageKey, bytes, type.contentType);

    try {
      const row = await photoRepo.create(user.businessId, {
        visitId: visit.id,
        storageKey,
        contentType: type.contentType,
        sizeBytes: bytes.length,
      });
      return toDto(row);
    } catch (error) {
      // Never leave a file in storage that no row points to
      await storage.remove(storageKey).catch(() => {});
      throw error;
    }
  },

  async replace(user: AuthUser, photoId: string, file: File): Promise<PhotoDto> {
    assertTechnician(user);
    const photo = await photoRepo.findEditable(user.businessId, photoId, user.id);
    if (!photo) throw new AppError("NOT_FOUND", "Photo not found", 404);
    if (photo.visit.status !== "IN_PROGRESS") throw new AppError("INVALID_TRANSITION", "Photos can only be changed during a visit in progress.", 409);
    if (file.size > MAX_PHOTO_BYTES) throw new AppError("VALIDATION_ERROR", "The photo is too large", 400);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = detectPhotoType(bytes);
    if (!type) throw new AppError("VALIDATION_ERROR", "Only JPEG, PNG or WebP photos are allowed", 400);

    const storageKey = `${user.businessId}/${photo.visitId}/${randomUUID()}.${type.extension}`;
    await storage.put(storageKey, bytes, type.contentType);
    try {
      const updated = await photoRepo.replaceEditable(user.businessId, photoId, user.id, photo.storageKey, {
        storageKey, contentType: type.contentType, sizeBytes: bytes.length,
      });
      if (!updated) throw new AppError("PHOTO_CHANGED", "This photo changed. Refresh and try again.", 409);
      await storage.remove(photo.storageKey).catch((error) => console.error("Old photo cleanup failed", error));
      return toDto(updated);
    } catch (error) {
      await storage.remove(storageKey).catch(() => {});
      throw error;
    }
  },

  async remove(user: AuthUser, photoId: string): Promise<void> {
    assertTechnician(user);
    const photo = await photoRepo.findEditable(user.businessId, photoId, user.id);
    if (!photo) throw new AppError("NOT_FOUND", "Photo not found", 404);
    if (photo.visit.status !== "IN_PROGRESS") throw new AppError("INVALID_TRANSITION", "Photos can only be removed during a visit in progress.", 409);
    const deleted = await photoRepo.deleteEditable(user.businessId, photoId, user.id, photo.storageKey);
    if (deleted.count !== 1) throw new AppError("PHOTO_CHANGED", "This photo changed. Refresh and try again.", 409);
    await storage.remove(photo.storageKey).catch((error) => console.error("Photo cleanup failed", error));
  },

  // Signed-in download: the owner (any photo of the business) or the visit's own technician
  async getFile(user: AuthUser, photoId: string): Promise<{ bytes: Uint8Array; contentType: string }> {
    const photo = await photoRepo.findForDownload(user.businessId, photoId);
    const notYours = user.role === "TECHNICIAN" && photo?.visit.technicianId !== user.id;
    if (!photo || notYours) throw new AppError("NOT_FOUND", "Photo not found", 404);

    const bytes = await storage.get(photo.storageKey);
    if (!bytes) throw new AppError("NOT_FOUND", "Photo not found", 404);
    return { bytes, contentType: photo.contentType };
  },
};
