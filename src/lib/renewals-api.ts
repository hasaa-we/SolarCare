import { apiRequest } from "@/lib/api-client";

export { RENEWAL_WINDOW_DAYS } from "@/lib/renewals";

// A subscription that ends soon, or already ended, and may need to be renewed
export type RenewalDto = {
  subscriptionId: string;
  solarSystemId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  planName: string;
  endDate: string; // "YYYY-MM-DD"
  daysLeft: number; // negative when the plan has already ended
  priceSnapshot: number; // what the customer paid (number)
  currency: string;
  state: "DUE_SOON" | "EXPIRED";
};

// REAL API. The function names, the types and what they return are unchanged,
// so the screens work as before.

// Due soon (soonest first), then expired (most recently ended first).
// A plan that was already renewed is not listed.
export async function listRenewals(): Promise<RenewalDto[]> {
  const result = await apiRequest<RenewalDto[]>("/api/renewals");
  if (!result.ok) {
    console.error("listRenewals failed:", result.message);
    return [];
  }
  return result.data;
}
