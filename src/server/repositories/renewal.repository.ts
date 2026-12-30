import "server-only";
import { prisma } from "@/server/db/prisma";

// Only code in this layer touches Prisma. EVERY function takes businessId first.

export const renewalRepo = {
  // Subscriptions that end on or before `windowEnd` and were never canceled.
  // ("Expired" is derived from endDate: no background job changes the status.)
  listCandidates: (businessId: string, windowEnd: Date) =>
    prisma.subscription.findMany({
      where: { businessId, status: "ACTIVE", endDate: { lte: windowEnd } },
      orderBy: { endDate: "asc" },
      select: {
        id: true,
        solarSystemId: true,
        endDate: true,
        priceSnapshot: true,
        currency: true,
        plan: { select: { name: true } },
        solarSystem: {
          select: { customerId: true, customer: { select: { name: true, phone: true } } },
        },
      },
    }),

  // The latest end date of each of these systems' plans. A candidate that is NOT the latest
  // of its system was already renewed, so it must not be listed again.
  latestEndDates: (businessId: string, solarSystemIds: string[]) =>
    prisma.subscription.groupBy({
      by: ["solarSystemId"],
      where: { businessId, status: "ACTIVE", solarSystemId: { in: solarSystemIds } },
      _max: { endDate: true },
    }),
};
