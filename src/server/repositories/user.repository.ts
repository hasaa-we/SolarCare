import "server-only";
import { prisma } from "@/server/db/prisma";

// Account lookups happen before a user has a business, so these are the
// only repository functions that are not scoped by businessId.
export const userRepo = {
  findByEmail: (email: string) =>
    prisma.user.findUnique({ where: { email }, select: { id: true } }),

  assignToBusiness: (userId: string, businessId: string, role: "OWNER" | "TECHNICIAN") =>
    prisma.user.update({ where: { id: userId }, data: { businessId, role } }),

  deleteById: (id: string) => prisma.user.delete({ where: { id } }),
};