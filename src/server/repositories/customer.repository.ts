import "server-only";
import { prisma } from "@/server/db/prisma";

// Only code in this layer touches Prisma. EVERY function takes businessId as its
// first argument and puts it in the query, so one business can never see another's rows.

// The fields the screens need, plus how many systems the customer has
const customerSelect = {
  id: true,
  name: true,
  phone: true,
  address: true,
  createdAt: true,
  _count: { select: { systems: true } },
} as const;

export const customerRepo = {
  listByBusiness: (businessId: string) =>
    prisma.customer.findMany({
      where: { businessId },
      orderBy: { createdAt: "desc" },
      select: customerSelect,
    }),

  // findFirst with BOTH id and businessId: a guessed id from another business finds nothing
  findById: (businessId: string, id: string) =>
    prisma.customer.findFirst({
      where: { id, businessId },
      select: customerSelect,
    }),

  create: (businessId: string, data: { name: string; phone: string; address: string | null }) =>
    prisma.customer.create({
      data: { businessId, ...data },
      select: customerSelect,
    }),

  update: (businessId: string, id: string, data: { name: string; phone: string; address: string | null }) =>
    prisma.customer.update({
      where: { id, businessId },
      data,
      select: customerSelect,
    }),
  deleteIfEmpty: (businessId: string, id: string) =>
    prisma.customer.deleteMany({ where: { id, businessId, systems: { none: {} } } }),
};
