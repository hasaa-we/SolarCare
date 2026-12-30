import "server-only";
import { prisma } from "@/server/db/prisma";
import { AppError } from "@/server/errors";

// Only code in this layer touches Prisma. EVERY function takes businessId first.

// Everything VisitDto needs: the plan name, the customer's contact details, the
// technician's name and how many visits the whole subscription has.
export const visitSelect = {
  id: true,
  subscriptionId: true,
  sequenceNumber: true,
  dueDate: true,
  status: true,
  technicianId: true,
  startedAt: true,
  completedAt: true,
  summary: true,
  technician: { select: { name: true } },
  subscription: {
    select: {
      plan: { select: { name: true } },
      solarSystem: {
        select: {
          id: true,
          customerId: true,
          customer: { select: { name: true, phone: true, address: true } },
        },
      },
      _count: { select: { visits: true } },
    },
  },
} as const;

export type CompletionData = {
  summary: string;
  recommendations: string | null;
  results: { itemKey: string; status: "OK" | "ISSUE" | "NOT_APPLICABLE"; notes?: string }[];
};

export const visitRepo = {
  listBySubscription: (businessId: string, subscriptionId: string) =>
    prisma.maintenanceVisit.findMany({
      where: { businessId, subscriptionId },
      orderBy: { sequenceNumber: "asc" },
      select: visitSelect,
    }),

  // All visits of the business, or only the ones assigned to one technician
  list: (businessId: string, technicianId?: string) =>
    prisma.maintenanceVisit.findMany({
      // A technician never sees visits they removed from their own Logs (technicianHiddenAt)
      where: { businessId, status: { not: "CANCELED" }, ...(technicianId ? { technicianId, technicianHiddenAt: null } : {}) },
      orderBy: [{ dueDate: "asc" }, { sequenceNumber: "asc" }],
      select: visitSelect,
    }),

  // findFirst with businessId (and the technician's id for technicians):
  // a guessed id from another business, or another technician's visit, finds nothing
  findById: (businessId: string, id: string, technicianId?: string) =>
    prisma.maintenanceVisit.findFirst({
      where: { id, businessId, ...(technicianId ? { technicianId } : {}) },
      select: visitSelect,
    }),

  findRecord: (businessId: string, id: string, technicianId: string) =>
    prisma.maintenanceVisit.findFirst({
      where: { id, businessId, technicianId },
      select: {
        status: true,
        summary: true,
        recommendations: true,
        checklistResults: { select: { itemKey: true, status: true, notes: true } },
        _count: { select: { reports: true } },
      },
    }),

  updateCompleted: (businessId: string, id: string, technicianId: string, data: CompletionData) =>
    prisma.$transaction(async (tx) => {
      const changed = await tx.maintenanceVisit.updateMany({
        where: { id, businessId, technicianId, status: "COMPLETED", reports: { none: {} } },
        data: { summary: data.summary, recommendations: data.recommendations },
      });
      if (changed.count !== 1) return false;
      await tx.checklistResult.deleteMany({ where: { businessId, visitId: id } });
      await tx.checklistResult.createMany({
        data: data.results.map((result) => ({
          businessId, visitId: id, itemKey: result.itemKey,
          status: result.status, notes: result.notes || null,
        })),
      });
      return true;
    }),

  removeCompletedFromLogs: (businessId: string, id: string, technicianId: string) =>
    prisma.$transaction(async (tx) => {
      const row = await tx.maintenanceVisit.findFirst({
        where: { id, businessId, technicianId },
        select: {
          status: true,
          _count: { select: { reports: true } },
        },
      });
      if (!row) return null;
      if (row.status !== "COMPLETED") throw new AppError("INVALID_TRANSITION", "Only completed visits can be removed from Logs.", 409);
      if (row._count.reports > 0) throw new AppError("HAS_REPORT", "This visit has a customer report and cannot be removed from Logs.", 409);

      const claimed = await tx.maintenanceVisit.updateMany({
        where: { id, businessId, technicianId, status: "COMPLETED", reports: { none: {} } },
        // Only HIDES the visit from this technician's Logs. The visit stays COMPLETED, assigned and counted,
        // so the owner keeps the record, the plan keeps its visit, and a report can still be created.
        data: { technicianHiddenAt: new Date() },
      });
      if (claimed.count !== 1) throw new AppError("VISIT_CHANGED", "This visit changed. Refresh and try again.", 409);
      return true;
    }),

  // SCHEDULED or ASSIGNED -> ASSIGNED. The status is part of the filter, so a visit that
  // changed in the meantime is not touched. Returns how many rows changed (0 or 1).
  assign: async (businessId: string, id: string, technicianId: string) => {
    const result = await prisma.maintenanceVisit.updateMany({
      where: { id, businessId, status: { in: ["SCHEDULED", "ASSIGNED"] } },
      data: { technicianId, status: "ASSIGNED" },
    });
    return result.count;
  },

  unassign: async (businessId: string, id: string) => {
    const result = await prisma.maintenanceVisit.updateMany({
      where: { id, businessId, status: "ASSIGNED" },
      data: { technicianId: null, status: "SCHEDULED" },
    });
    return result.count;
  },

  // ASSIGNED -> IN_PROGRESS, only for the assigned technician
  start: async (businessId: string, id: string, technicianId: string) => {
    const result = await prisma.maintenanceVisit.updateMany({
      where: { id, businessId, technicianId, status: "ASSIGNED" },
      data: { status: "IN_PROGRESS", startedAt: new Date() },
    });
    return result.count;
  },

  // IN_PROGRESS -> COMPLETED and the checklist answers, in ONE transaction.
  // Returns false (and saves nothing) when the visit was not in progress.
  complete: (businessId: string, id: string, technicianId: string, data: CompletionData) =>
    prisma.$transaction(async (tx) => {
      const updated = await tx.maintenanceVisit.updateMany({
        where: { id, businessId, technicianId, status: "IN_PROGRESS" },
        data: {
          status: "COMPLETED",
          completedAt: new Date(),
          summary: data.summary,
          recommendations: data.recommendations,
        },
      });
      if (updated.count !== 1) return false;

      await tx.checklistResult.createMany({
        data: data.results.map((result) => ({
          businessId,
          visitId: id,
          itemKey: result.itemKey,
          status: result.status,
          notes: result.notes || null,
        })),
      });
      return true;
    }),
};
