import { apiRequest } from "@/lib/api-client";
import type { ApiResult } from "@/lib/customers-api";

export type PhotoDto = {
  id: string;
  visitId: string;
  url: string; // where to show it: an authorized route like "/api/photos/<id>"
  contentType: string; // "image/jpeg"
  sizeBytes: number;
  createdAt: string; // ISO date-time
};

// REAL API. The function names, the types and what they return are unchanged,
// so the screens work as before. The bodies now call /api/visits/:id/photos.

export async function listVisitPhotos(visitId: string): Promise<PhotoDto[]> {
  const result = await apiRequest<PhotoDto[]>(`/api/visits/${encodeURIComponent(visitId)}/photos`);
  if (!result.ok) {
    console.error("listVisitPhotos failed:", result.message);
    return [];
  }
  return result.data;
}

// Uploads ONE photo (the screen has already shrunk it). The server checks the real file type,
// the size, the limit per visit, and that the visit is the technician's own and in progress.
export async function uploadVisitPhoto(visitId: string, file: File): Promise<ApiResult<PhotoDto>> {
  const form = new FormData();
  form.append("file", file);
  const result = await apiRequest<PhotoDto>(`/api/visits/${encodeURIComponent(visitId)}/photos`, {
    method: "POST",
    body: form,
  });
  return result.ok ? result : { ok: false, message: result.message };
}

export async function replaceVisitPhoto(id: string, file: File): Promise<ApiResult<PhotoDto>> {
  const form = new FormData();
  form.append("file", file);
  const result = await apiRequest<PhotoDto>(`/api/photos/${encodeURIComponent(id)}`, { method: "PUT", body: form });
  return result.ok ? result : { ok: false, message: result.message };
}

export async function removeVisitPhoto(id: string): Promise<ApiResult<{ deleted: true }>> {
  const result = await apiRequest<{ deleted: true }>(`/api/photos/${encodeURIComponent(id)}`, { method: "DELETE" });
  return result.ok ? result : { ok: false, message: result.message };
}
