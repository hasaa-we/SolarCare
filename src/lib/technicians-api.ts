import { apiRequest } from "@/lib/api-client";
import type { ApiResult } from "@/lib/customers-api";
import type { CreateTechnicianInput } from "@/server/validators/technician";
import type { UpdateTechnicianInput } from "@/server/validators/technician";

export type TechnicianDto = {
  id: string;
  name: string;
  email: string;
};

// REAL API. The function names, the types and what they return are unchanged,
// so the screens work as before. The bodies now call /api/technicians.

export async function listTechnicians(): Promise<TechnicianDto[]> {
  const result = await apiRequest<TechnicianDto[]>("/api/technicians");
  if (!result.ok) {
    console.error("listTechnicians failed:", result.message);
    return [];
  }
  return result.data;
}

export async function createTechnician(input: CreateTechnicianInput): Promise<ApiResult<TechnicianDto>> {
  const result = await apiRequest<TechnicianDto>("/api/technicians", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return result.ok ? result : { ok: false, message: result.message };
}

export async function updateTechnician(id: string, input: UpdateTechnicianInput): Promise<ApiResult<TechnicianDto>> {
  const result = await apiRequest<TechnicianDto>(`/api/technicians/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(input) });
  return result.ok ? result : { ok: false, message: result.message };
}

export async function deleteTechnician(id: string): Promise<ApiResult<{ deleted: true }>> {
  const result = await apiRequest<{ deleted: true }>(`/api/technicians/${encodeURIComponent(id)}`, { method: "DELETE" });
  return result.ok ? result : { ok: false, message: result.message };
}
