import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db/prisma";
import { AppError } from "@/server/errors";

// Only code in this layer touches Prisma. EVERY function takes businessId first.

const subscriptionSelect = {
  id: true,
  solarSystemId: true,
  planId: true,
  startDate: true,
  endDate: true,
  priceSnapshot: true,
  currency: true,
  status: true,
  plan: { select: { name: true } },
  solarSystem: { select: { customer: { select: { name: true } } } },
  _count: { select: { visits: true } },
} as const;

export const subscriptionRepo = {
  listByBusiness: (businessId: string, solarSystemId?: string) =>
    prisma.subscription.findMany({
      where: { businessId, ...(solarSystemId ? { solarSystemId } : {}) },
      orderBy: { createdAt: "desc" },
      select: subscriptionSelect,
    }),

  findById: (businessId: string, id: string) =>
    prisma.subscription.findFirst({
      where: { id, businessId },
      select: subscriptionSelect,
    }),

  // Remove a sale and its generated visits together. A visit that has been assigned,
  // started, completed, or given work records makes the whole transaction roll back.
  deleteUnassigned: (businessId: string, id: string) =>
    prisma.$transaction(async (tx) => {
      const subscription = await tx.subscription.findFirst({
        where: { id, businessId },
        select: { _count: { select: { visits: true } } },
      });
      if (!subscription) return false;

      const removed = await tx.maintenanceVisit.deleteMany({
        where: {
          businessId,
          subscriptionId: id,
          status: "SCHEDULED",
          technicianId: null,
          startedAt: null,
          completedAt: null,
          checklistResults: { none: {} },
          photos: { none: {} },
          reports: { none: {} },
        },
      });
      if (removed.count !== subscription._count.visits) {
        throw new AppError("PLAN_IN_USE", "This plan has a technician assigned or a visit already started. Its visit history cannot be removed.", 409);
      }

      const deleted = await tx.subscription.deleteMany({
        where: { id, businessId, visits: { none: {} } },
      });
      if (!deleted.count) {
        throw new AppError("PLAN_IN_USE", "This plan changed while you were removing it. Please try again.", 409);
      }
      return true;
    }),

  // A new plan may not overlap a plan the system already has. A renewal that starts exactly
  // on the day the old plan ends is allowed (the old end date is not "after" the new start).
  findOverlapping: (businessId: string, solarSystemId: string, startDate: Date, endDate: Date) =>
    prisma.subscription.findFirst({
      where: {
        businessId,
        solarSystemId,
        status: "ACTIVE",
        startDate: { lt: endDate },
        endDate: { gt: startDate },
      },
      select: { id: true },
    }),

  // The subscription AND its visits are created in ONE transaction: either both exist or
  // neither does. skipDuplicates + the unique key (subscriptionId, sequenceNumber) make the
  // generation idempotent: running it again can never create a second copy of a visit.
  // Unchecked creates set businessId on every row, so the composite foreign keys apply.
  createWithVisits: (
    businessId: string,
    data: {
      solarSystemId: string;
      planId: string;
      startDate: Date;
      endDate: Date;
      priceSnapshot: Prisma.Decimal;
      currency: string;
    },
    visits: { sequenceNumber: number; dueDate: Date }[],
  ) =>
    prisma.$transaction(async (tx) => {
      const subscription = await tx.subscription.create({
        data: { businessId, ...data },
        select: { id: true },
      });
      await tx.maintenanceVisit.createMany({
        data: visits.map((visit) => ({ businessId, subscriptionId: subscription.id, ...visit })),
        skipDuplicates: true,
      });
      return subscription.id;
    }),
};
