import { format, parseISO } from "date-fns";

export type VisitStatus = "SCHEDULED" | "ASSIGNED" | "IN_PROGRESS" | "COMPLETED" | "CANCELED";

export const VISIT_STATUS_LABELS: Record<VisitStatus, string> = {
  SCHEDULED: "Scheduled",
  ASSIGNED: "Assigned",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  CANCELED: "Canceled",
};

export const VISIT_STATUS_BADGE: Record<
  VisitStatus,
  "default" | "secondary" | "outline" | "destructive"
> = {
  SCHEDULED: "outline",
  ASSIGNED: "secondary",
  IN_PROGRESS: "default",
  COMPLETED: "secondary",
  CANCELED: "destructive",
};

// "2026-11-12" -> "12 Nov 2026". Calendar dates are plain strings: never build a
// JS Date from them with new Date("2026-11-12") (it can shift the day).
export function formatDate(iso: string): string {
  return format(parseISO(iso), "d MMM yyyy");
}

// A visit is overdue when its due date has passed and it is not finished.
export function isOverdue(dueDate: string, status: VisitStatus): boolean {
  if (status === "COMPLETED" || status === "CANCELED") return false;
  return dueDate < format(new Date(), "yyyy-MM-dd");
}

// Only these statuses can still be (re)assigned to a technician.
export function canAssign(status: VisitStatus): boolean {
  return status === "SCHEDULED" || status === "ASSIGNED";
}
