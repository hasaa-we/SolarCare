import { apiRequest } from "@/lib/api-client";
import type { ApiResult } from "@/lib/customers-api";
import type { PlanInput } from "@/server/validators/plan";

export type PlanDto = {
  id: string;
  name: string;
  price: number; // the backend converts the database Decimal to a plain number
  currency: string; // "USD" or "LBP"
  intervalMonths: number; // months between visits
  durationMonths: number; // total length in months
  createdAt: string; // ISO date-time
};

// REAL API. The function names, the types and what they return are unchanged,
// so the screens work as before. The bodies now call /api/plans.

export async function listPlans(): Promise<PlanDto[]> {
  const result = await apiRequest<PlanDto[]>("/api/plans");
  if (!result.ok) {
    console.error("listPlans failed:", result.message);
    return [];
  }
  return result.data;
}

export async function createPlan(input: PlanInput): Promise<ApiResult<PlanDto>> {
  const result = await apiRequest<PlanDto>("/api/plans", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return result.ok ? result : { ok: false, message: result.message };
}

export async function updatePlan(id: string, input: PlanInput): Promise<ApiResult<PlanDto>> {
  const result = await apiRequest<PlanDto>(`/api/plans/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(input) });
  return result.ok ? result : { ok: false, message: result.message };
}

export async function deletePlan(id: string): Promise<ApiResult<{ deleted: true }>> {
  const result = await apiRequest<{ deleted: true }>(`/api/plans/${encodeURIComponent(id)}`, { method: "DELETE" });
  return result.ok ? result : { ok: false, message: result.message };
}
