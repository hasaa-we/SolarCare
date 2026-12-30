import { apiRequest } from "@/lib/api-client";
import type { ApiResult } from "@/lib/customers-api";
import type { BatteryType, InverterType, PanelType } from "@/lib/equipment";
import type { SystemInput } from "@/server/validators/system";

export type SystemDto = {
  id: string;
  customerId: string;
  customerName: string;
  panelBrand: string | null;
  panelModel: string | null;
  panelType: PanelType | null;
  panelCount: number | null;
  panelWattage: number | null;
  inverterBrand: string | null;
  inverterModel: string | null;
  inverterType: InverterType | null;
  inverterPowerWatts: number | null;
  inverterCount: number;
  batteryBrand: string | null;
  batteryModel: string | null;
  batteryType: BatteryType | null;
  batteryCount: number;
  batteryVoltage: number | null;
  batteryCapacityAh: number | null;
  installedAt: string; // "YYYY-MM-DD"
  notes: string | null;
  createdAt: string;
};

// REAL API. The function names, the types and what they return are unchanged,
// so the screens work as before. The bodies now call /api/systems.

// All systems, or only the systems of one customer
export async function listSystems(customerId?: string): Promise<SystemDto[]> {
  const query = customerId ? `?customerId=${encodeURIComponent(customerId)}` : "";
  const result = await apiRequest<SystemDto[]>(`/api/systems${query}`);
  if (!result.ok) {
    console.error("listSystems failed:", result.message);
    return [];
  }
  return result.data;
}

export async function createSystem(input: SystemInput): Promise<ApiResult<SystemDto>> {
  const result = await apiRequest<SystemDto>("/api/systems", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return result.ok ? result : { ok: false, message: result.message };
}

export async function updateSystem(id: string, input: SystemInput): Promise<ApiResult<SystemDto>> {
  const result = await apiRequest<SystemDto>(`/api/systems/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(input) });
  return result.ok ? result : { ok: false, message: result.message };
}

export async function deleteSystem(id: string): Promise<ApiResult<{ deleted: true }>> {
  const result = await apiRequest<{ deleted: true }>(`/api/systems/${encodeURIComponent(id)}`, { method: "DELETE" });
  return result.ok ? result : { ok: false, message: result.message };
}
