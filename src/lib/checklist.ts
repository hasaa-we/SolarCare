// The checklist items are constants in code, not a database table.
// The backend imports the same keys. Never rename a key once it is in use.
export const CHECKLIST_ITEMS = [
  { key: "panels_cleaned", label: "Panels cleaned" },
  { key: "panels_condition", label: "Panels free of cracks and hot spots" },
  { key: "mounting_secure", label: "Mounting structure and fixings secure" },
  { key: "wiring_connections", label: "Wiring and connectors in good condition" },
  { key: "inverter_status", label: "Inverter running with no error codes" },
  { key: "battery_voltage", label: "Battery voltage and charge normal" },
  { key: "battery_terminals", label: "Battery terminals clean and tight" },
  { key: "earthing_breakers", label: "Earthing and breakers checked" },
] as const;

export type ChecklistItemKey = (typeof CHECKLIST_ITEMS)[number]["key"];

export const CHECKLIST_ITEM_KEYS = CHECKLIST_ITEMS.map((item) => item.key) as [
  ChecklistItemKey,
  ...ChecklistItemKey[],
];

export const CHECKLIST_STATUSES = ["OK", "ISSUE", "NOT_APPLICABLE"] as const;
export type ChecklistStatus = (typeof CHECKLIST_STATUSES)[number];

export const CHECKLIST_STATUS_LABELS: Record<ChecklistStatus, string> = {
  OK: "OK",
  ISSUE: "Issue",
  NOT_APPLICABLE: "N/A",
};
