import "server-only";
import { prisma } from "@/server/db/prisma";

// Only code in this layer touches Prisma. EVERY function takes businessId first.

const planSelect = {
  id: true,
  name: true,
  price: true,
  currency: true,
  intervalMonths: true,
  durationMonths: true,
  createdAt: true,
} as const;

export const planRepo = {
  listByBusiness: (businessId: string) =>
    prisma.maintenancePlan.findMany({
      where: { businessId },
      orderBy: { createdAt: "desc" },
      select: planSelect,
    }),

  findById: (businessId: string, id: string) =>
    prisma.maintenancePlan.findFirst({
      where: { id, businessId },
      select: planSelect,
    }),

  create: (
    businessId: string,
    data: { name: string; price: number; currency: string; intervalMonths: number; durationMonths: number },
  ) =>
    prisma.maintenancePlan.create({
      data: { businessId, ...data },
      select: planSelect,
    }),
  update: (businessId: string, id: string, data: { name: string; price: number; currency: string; intervalMonths: number; durationMonths: number }) =>
    prisma.maintenancePlan.update({ where: { id, businessId }, data, select: planSelect }),
  deleteUnused: (businessId: string, id: string) =>
    prisma.maintenancePlan.deleteMany({ where: { id, businessId, subscriptions: { none: {} } } }),
};
