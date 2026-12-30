import { apiRequest } from "@/lib/api-client";
import type { ApiResult } from "@/lib/customers-api";
import type { VisitDto } from "@/lib/visits-api";
import type { SellPlanInput } from "@/server/validators/subscription";

export type SubscriptionDto = {
  id: string;
  solarSystemId: string;
  customerName: string;
  planId: string;
  planName: string;
  startDate: string; // "YYYY-MM-DD"
  endDate: string; // "YYYY-MM-DD"
  priceSnapshot: number; // the price at the time of the sale
  currency: string;
  status: "ACTIVE" | "EXPIRED" | "CANCELED";
  visitCount: number;
};

// REAL API. The function names, the types and what they return are unchanged,
// so the screens work as before. The bodies now call /api/subscriptions.

// All subscriptions, or only the ones of one system
export async function listSubscriptions(solarSystemId?: string): Promise<SubscriptionDto[]> {
  const query = solarSystemId ? `?solarSystemId=${encodeURIComponent(solarSystemId)}` : "";
  const result = await apiRequest<SubscriptionDto[]>(`/api/subscriptions${query}`);
  if (!result.ok) {
    console.error("listSubscriptions failed:", result.message);
    return [];
  }
  return result.data;
}

export async function removeSoldPlan(id: string): Promise<ApiResult<{ deleted: true }>> {
  const result = await apiRequest<{ deleted: true }>(`/api/subscriptions/${encodeURIComponent(id)}`, { method: "DELETE" });
  return result.ok ? result : { ok: false, message: result.message };
}

// Sells a plan to one system AND generates its visits (the server does both in one transaction)
export async function sellPlan(
  input: SellPlanInput,
): Promise<ApiResult<{ subscription: SubscriptionDto; visits: VisitDto[] }>> {
  const result = await apiRequest<{ subscription: SubscriptionDto; visits: VisitDto[] }>(
    "/api/subscriptions",
    { method: "POST", body: JSON.stringify(input) },
  );
  return result.ok ? result : { ok: false, message: result.message };
}
