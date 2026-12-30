import "server-only";
import { prisma } from "@/server/db/prisma";

// Business is the tenant root itself, so these functions are not scoped by businessId.
export const businessRepo = {
  create: (data: { name: string; email: string; phone?: string }) =>
    prisma.business.create({ data }),

  deleteById: (id: string) => prisma.business.delete({ where: { id } }),
};