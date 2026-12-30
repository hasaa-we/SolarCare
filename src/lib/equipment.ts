export const PANEL_TYPES = ["MONOCRYSTALLINE", "POLYCRYSTALLINE", "THIN_FILM", "OTHER"] as const;
export const INVERTER_TYPES = ["HYBRID", "ON_GRID", "OFF_GRID", "OTHER"] as const;
export const BATTERY_TYPES = ["LITHIUM", "LEAD_ACID", "GEL", "AGM", "OTHER"] as const;

export type PanelType = (typeof PANEL_TYPES)[number];
export type InverterType = (typeof INVERTER_TYPES)[number];
export type BatteryType = (typeof BATTERY_TYPES)[number];

export const PANEL_TYPE_LABELS: Record<PanelType, string> = {
  MONOCRYSTALLINE: "Monocrystalline",
  POLYCRYSTALLINE: "Polycrystalline",
  THIN_FILM: "Thin film",
  OTHER: "Other",
};

export const INVERTER_TYPE_LABELS: Record<InverterType, string> = {
  HYBRID: "Hybrid",
  ON_GRID: "On-grid",
  OFF_GRID: "Off-grid",
  OTHER: "Other",
};

export const BATTERY_TYPE_LABELS: Record<BatteryType, string> = {
  LITHIUM: "Lithium",
  LEAD_ACID: "Lead-acid",
  GEL: "Gel",
  AGM: "AGM",
  OTHER: "Other",
};

// Derived values are never stored in the database. kW with 2 decimals.
export function totalPanelKw(count?: number | null, wattage?: number | null): number | null {
  if (!count || !wattage) return null;
  return Math.round((count * wattage) / 10) / 100;
}

// kWh with 2 decimals: count x volts x Ah / 1000
export function totalBatteryKwh(
  count?: number | null,
  voltage?: number | null,
  capacityAh?: number | null,
): number | null {
  if (!count || !voltage || !capacityAh) return null;
  return Math.round((count * voltage * capacityAh) / 10) / 100;
}
