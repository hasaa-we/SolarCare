import { z } from "zod";

export const components = {
  inverter: "Inverter",
  panels: "Panels / solar input",
  battery: "Battery",
  wiring: "Wiring / protection",
  other: "Equipment",
} as const;

export const snapshotSchema = z.strictObject({
  observedAt: z.iso.datetime({ offset: true }),
  status: z.enum(["online", "offline", "warning", "fault", "unknown"]),
  pvWatts: z.number().nonnegative().optional(),
  loadWatts: z.number().nonnegative().optional(),
  batteryPercent: z.number().min(0).max(100).optional(),
  // Omitted = the source cannot report alarms. [] = the source reported an empty list.
  alarms: z.array(z.strictObject({
    component: z.enum(["inverter", "panels", "battery", "wiring", "other"]),
    severity: z.enum(["warning", "fault"]),
    message: z.string().trim().min(1).max(240),
    code: z.string().trim().min(1).max(40).optional(),
  })).max(64).optional(),
});

export type EquipmentSnapshot = z.infer<typeof snapshotSchema>;
export type MonitoredSystem = {
  id: string;
  customerId: string;
  customerName: string;
  model: string | null;
  snapshot: EquipmentSnapshot | null;
};

export function monitoringStatus(snapshot: EquipmentSnapshot | null, now: number) {
  if (!snapshot) return "Waiting for first reading";
  if (now - Date.parse(snapshot.observedAt) > 15 * 60_000) return "Reading overdue";
  if (snapshot.status === "offline") return "Monitoring offline";
  if (snapshot.status === "fault" || snapshot.alarms?.some(a => a.severity === "fault")) return "Fault reported";
  if (snapshot.status === "warning" || snapshot.alarms?.length) return "Warning reported";
  return snapshot.status === "online" ? "Online" : "Status unknown";
}
