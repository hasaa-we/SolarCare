import { apiRequest } from "@/lib/api-client";
import type { CustomerInput } from "@/server/validators/customer";

export type CustomerDto = {
  id: string;
  name: string;
  phone: string;
  address: string | null;
  createdAt: string; // ISO date-time
  systemCount: number;
};

export type ApiResult<T> = { ok: true; data: T } | { ok: false; message: string };

// REAL API. The function names, the types and what they return are unchanged,
// so the screens work as before. The bodies now call /api/customers.

export async function listCustomers(): Promise<CustomerDto[]> {
  const result = await apiRequest<CustomerDto[]>("/api/customers");
  if (!result.ok) {
    console.error("listCustomers failed:", result.message);
    return [];
  }
  return result.data;
}

export async function getCustomer(id: string): Promise<CustomerDto | null> {
  const result = await apiRequest<CustomerDto>(`/api/customers/${encodeURIComponent(id)}`);
  if (!result.ok) {
    // 404 just means "not found" (or another business's id): the page shows its own message
    if (result.status !== 404) console.error("getCustomer failed:", result.message);
    return null;
  }
  return result.data;
}

export async function createCustomer(input: CustomerInput): Promise<ApiResult<CustomerDto>> {
  const result = await apiRequest<CustomerDto>("/api/customers", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return result.ok ? result : { ok: false, message: result.message };
}

export async function updateCustomer(id: string, input: CustomerInput): Promise<ApiResult<CustomerDto>> {
  const result = await apiRequest<CustomerDto>(`/api/customers/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
  return result.ok ? result : { ok: false, message: result.message };
}

export async function deleteCustomer(id: string): Promise<ApiResult<{ deleted: true }>> {
  const result = await apiRequest<{ deleted: true }>(`/api/customers/${encodeURIComponent(id)}`, { method: "DELETE" });
  return result.ok ? result : { ok: false, message: result.message };
}
