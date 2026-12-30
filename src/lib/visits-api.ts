import { apiRequest } from "@/lib/api-client";
import type { ApiResult } from "@/lib/customers-api";
import type { VisitStatus } from "@/lib/visits";
import type { CompleteVisitInput } from "@/server/validators/visit";

export type VisitRecordDto = {
  summary: string;
  recommendations: string;
  results: Array<{ itemKey: string; status: "OK" | "ISSUE" | "NOT_APPLICABLE"; notes: string }>;
  canEdit: boolean;
};

export type VisitDto = {
  id: string;
  systemId: string;
  subscriptionId: string;
  customerId: string;
  customerName: string;
  customerPhone: string; // NEW: for the technician's "Call" button
  customerAddress: string | null; // NEW: where the visit happens
  planName: string;
  sequenceNumber: number; // 1, 2, 3...
  totalVisits: number; // visits in the whole plan
  dueDate: string; // "YYYY-MM-DD"
  status: VisitStatus;
  technicianId: string | null;
  technicianName: string | null;
  startedAt: string | null; // ISO date-time
  completedAt: string | null;
  summary: string | null; // the technician's findings, set when completed
};

// REAL API. The function names, the types and what they return are unchanged,
// so the screens work as before. The bodies now call /api/visits.

// Owner: every visit of the business, soonest first
export async function listVisits(): Promise<VisitDto[]> {
  const result = await apiRequest<VisitDto[]>("/api/visits");
  if (!result.ok) {
    console.error("listVisits failed:", result.message);
    return [];
  }
  return result.data;
}

// Technician: only the visits assigned to the signed-in technician
export async function listMyVisits(): Promise<VisitDto[]> {
  const result = await apiRequest<VisitDto[]>("/api/visits?assignedToMe=true");
  if (!result.ok) {
    console.error("listMyVisits failed:", result.message);
    return [];
  }
  return result.data;
}

export async function getVisit(id: string): Promise<VisitDto | null> {
  const result = await apiRequest<VisitDto>(`/api/visits/${encodeURIComponent(id)}`);
  if (!result.ok) {
    if (result.status !== 404) console.error("getVisit failed:", result.message);
    return null;
  }
  return result.data;
}

// Owner: SCHEDULED or ASSIGNED -> ASSIGNED
export async function assignVisit(id: string, technicianId: string): Promise<ApiResult<VisitDto>> {
  const result = await apiRequest<VisitDto>(`/api/visits/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ technicianId }),
  });
  return result.ok ? result : { ok: false, message: result.message };
}

export async function unassignVisit(id: string): Promise<ApiResult<VisitDto>> {
  const result = await apiRequest<VisitDto>(`/api/visits/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ technicianId: null }),
  });
  return result.ok ? result : { ok: false, message: result.message };
}

// Technician: ASSIGNED -> IN_PROGRESS
export async function startVisit(id: string): Promise<ApiResult<VisitDto>> {
  const result = await apiRequest<VisitDto>(`/api/visits/${encodeURIComponent(id)}/start`, {
    method: "POST",
  });
  return result.ok ? result : { ok: false, message: result.message };
}

// Technician: IN_PROGRESS -> COMPLETED (the checklist and findings are saved with it)
export async function completeVisit(id: string, input: CompleteVisitInput): Promise<ApiResult<VisitDto>> {
  const result = await apiRequest<VisitDto>(`/api/visits/${encodeURIComponent(id)}/complete`, {
    method: "POST",
    body: JSON.stringify(input),
  });
  return result.ok ? result : { ok: false, message: result.message };
}

export async function getVisitRecord(id: string): Promise<ApiResult<VisitRecordDto>> {
  const result = await apiRequest<VisitRecordDto>(`/api/visits/${encodeURIComponent(id)}/record`);
  return result.ok ? result : { ok: false, message: result.message };
}

export async function updateVisitRecord(id: string, input: CompleteVisitInput): Promise<ApiResult<VisitDto>> {
  const result = await apiRequest<VisitDto>(`/api/visits/${encodeURIComponent(id)}/record`, { method: "PATCH", body: JSON.stringify(input) });
  return result.ok ? result : { ok: false, message: result.message };
}

export async function deleteVisitRecord(id: string): Promise<ApiResult<{ deleted: true }>> {
  const result = await apiRequest<{ deleted: true }>(`/api/visits/${encodeURIComponent(id)}/record`, { method: "DELETE" });
  return result.ok ? result : { ok: false, message: result.message };
}
