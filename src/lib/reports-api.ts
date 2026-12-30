import { apiRequest } from "@/lib/api-client";
import type { ApiResult } from "@/lib/customers-api";
import type { ChecklistItemKey, ChecklistStatus } from "@/lib/checklist";

// What the owner sees after creating a report link
export type ReportLinkDto = {
  reportId: string;
  version: number; // 1, 2, 3... (a visit can have several report links)
  url: string; // a path like "/reports/<token>". The screen adds window.location.origin
  expiresAt: string; // ISO date-time
};

// One row of the owner's list of report links for a visit. The token itself is NEVER
// stored or returned again (the server keeps only a hash), so an old link cannot be shown again.
export type ReportVersionDto = {
  id: string;
  version: number;
  createdAt: string; // ISO date-time
  expiresAt: string; // ISO date-time
  revokedAt: string | null; // set when the owner revokes the link
};

// What the CUSTOMER sees on the public page. No ids, no businessId, nothing internal.
export type PublicReportDto = {
  businessName: string;
  businessPhone: string | null;
  customerName: string;
  planName: string;
  sequenceNumber: number;
  totalVisits: number;
  completedAt: string; // ISO date-time
  technicianName: string | null;
  summary: string;
  recommendations: string | null;
  checklist: { itemKey: ChecklistItemKey; status: ChecklistStatus; notes: string | null }[];
  photos: { id: string; url: string }[];
};

// REAL API. The function names, the types and what they return are unchanged,
// so the screens work as before.

// Creates a new report link for a COMPLETED visit (the server rejects other visits)
export async function generateReport(visitId: string): Promise<ApiResult<ReportLinkDto>> {
  const result = await apiRequest<ReportLinkDto>(`/api/visits/${encodeURIComponent(visitId)}/report`, {
    method: "POST",
  });
  return result.ok ? result : { ok: false, message: result.message };
}

// All report links of one visit, newest first (without the tokens)
export async function listReports(visitId: string): Promise<ReportVersionDto[]> {
  const result = await apiRequest<ReportVersionDto[]>(`/api/visits/${encodeURIComponent(visitId)}/report`);
  if (!result.ok) {
    console.error("listReports failed:", result.message);
    return [];
  }
  return result.data;
}

// The owner switches a link off. The customer's page then shows "link no longer valid".
export async function revokeReport(reportId: string): Promise<ApiResult<ReportVersionDto>> {
  const result = await apiRequest<ReportVersionDto>(`/api/reports/${encodeURIComponent(reportId)}/revoke`, {
    method: "POST",
  });
  return result.ok ? result : { ok: false, message: result.message };
}

// PUBLIC (no sign-in). Returns null when the link is unknown, expired or revoked:
// the page must not say which one (it would reveal information).
export async function getPublicReport(token: string): Promise<PublicReportDto | null> {
  const result = await apiRequest<PublicReportDto>(`/api/public/reports/${encodeURIComponent(token)}`);
  if (!result.ok) {
    if (result.status !== 404) console.error("getPublicReport failed:", result.message);
    return null;
  }
  return result.data;
}
