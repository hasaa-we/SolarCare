import "server-only";
import { prisma } from "@/server/db/prisma";

// Only code in this layer touches Prisma. EVERY function takes businessId first.

export const dashboardRepo = {
  counts: async (businessId: string, today: Date, monthStart: Date) => {
    // "Running" plan: ACTIVE and today is between its start and end date
    const running = { businessId, status: "ACTIVE" as const, startDate: { lte: today }, endDate: { gte: today } };
    const openVisit = { in: ["SCHEDULED", "ASSIGNED", "IN_PROGRESS"] as ("SCHEDULED" | "ASSIGNED" | "IN_PROGRESS")[] };

    const [customers, systems, activePlans, plansSoldThisMonth, visitsBooked, visitsCompleted, visitsOverdue] =
      await Promise.all([
        prisma.customer.count({ where: { businessId } }),
        prisma.solarSystem.count({ where: { businessId } }),
        prisma.subscription.count({ where: running }),
        prisma.subscription.count({ where: { businessId, createdAt: { gte: monthStart } } }),
        prisma.maintenanceVisit.count({ where: { businessId, status: { not: "CANCELED" } } }),
        prisma.maintenanceVisit.count({ where: { businessId, status: "COMPLETED" } }),
        prisma.maintenanceVisit.count({ where: { businessId, status: openVisit, dueDate: { lt: today } } }),
      ]);

    return { customers, systems, activePlans, plansSoldThisMonth, visitsBooked, visitsCompleted, visitsOverdue };
  },

  // What the running plans were SOLD for (priceSnapshot) and the dates of each sale. The length of a sale
  // comes from ITS OWN dates, never from the plan, because a plan can be edited after it was sold.
  runningSubscriptions: (businessId: string, today: Date) =>
    prisma.subscription.findMany({
      where: { businessId, status: "ACTIVE", startDate: { lte: today }, endDate: { gte: today } },
      select: { priceSnapshot: true, currency: true, startDate: true, endDate: true },
    }),
};
