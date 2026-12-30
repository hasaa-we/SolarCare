import "server-only";
import { prisma } from "@/server/db/prisma";
import { AppError } from "@/server/errors";

// Technicians are users with role TECHNICIAN. EVERY function takes businessId first.
const technicianSelect = { id: true, name: true, email: true } as const;

export const technicianRepo = {
  listByBusiness: (businessId: string) =>
    prisma.user.findMany({
      where: { businessId, role: "TECHNICIAN" },
      orderBy: { name: "asc" },
      select: technicianSelect,
    }),

  // Used to prove a technician belongs to THIS business (the database does not enforce it)
  findById: (businessId: string, id: string) =>
    prisma.user.findFirst({
      where: { id, businessId, role: "TECHNICIAN" },
      select: technicianSelect,
    }),
  update: (businessId: string, id: string, data: { name: string; email: string }) =>
    prisma.user.update({ where: { id, businessId, role: "TECHNICIAN" }, data, select: technicianSelect }),
  removeFromTeam: (businessId: string, id: string) =>
    prisma.$transaction(async (tx) => {
      const member = await tx.user.findFirst({ where: { id, businessId, role: "TECHNICIAN" }, select: { id: true } });
      if (!member) return false;
      await tx.maintenanceVisit.updateMany({
        where: { businessId, technicianId: id, status: "ASSIGNED" },
        data: { technicianId: null, status: "SCHEDULED" },
      });
      const active = await tx.maintenanceVisit.count({ where: { businessId, technicianId: id, status: "IN_PROGRESS" } });
      if (active) throw new AppError("VISIT_IN_PROGRESS", "This technician has a visit in progress. Complete it before removing their access.", 409);
      await tx.session.deleteMany({ where: { userId: id } });
      const history = await tx.maintenanceVisit.count({ where: { businessId, technicianId: id } });
      if (history) {
        await tx.user.update({ where: { id }, data: { businessId: null } });
      } else {
        await tx.user.delete({ where: { id } });
      }
      return true;
    }),
};
