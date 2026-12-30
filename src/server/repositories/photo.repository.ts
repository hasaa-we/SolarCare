import "server-only";
import { prisma } from "@/server/db/prisma";

// Only code in this layer touches Prisma. Every function takes businessId first.

const photoSelect = {
  id: true,
  visitId: true,
  contentType: true,
  sizeBytes: true,
  createdAt: true,
} as const;

export const photoRepo = {
  listByVisit: (businessId: string, visitId: string) =>
    prisma.visitPhoto.findMany({
      where: { businessId, visitId },
      orderBy: { createdAt: "asc" },
      select: photoSelect,
    }),

  countByVisit: (businessId: string, visitId: string) =>
    prisma.visitPhoto.count({ where: { businessId, visitId } }),

  create: (
    businessId: string,
    data: { visitId: string; storageKey: string; contentType: string; sizeBytes: number },
  ) =>
    prisma.visitPhoto.create({
      data: { businessId, ...data },
      select: photoSelect,
    }),

  // For the signed-in download route: also returns the visit's technician so the service can
  // check that a technician only reads photos of their own visits
  findForDownload: (businessId: string, id: string) =>
    prisma.visitPhoto.findFirst({
      where: { id, businessId },
      select: { storageKey: true, contentType: true, visit: { select: { technicianId: true } } },
    }),

  findEditable: (businessId: string, id: string, technicianId: string) =>
    prisma.visitPhoto.findFirst({
      where: { id, businessId, visit: { technicianId } },
      select: { id: true, visitId: true, storageKey: true, visit: { select: { status: true } } },
    }),

  replaceEditable: async (businessId: string, id: string, technicianId: string, oldKey: string, data: { storageKey: string; contentType: string; sizeBytes: number }) => {
    const changed = await prisma.visitPhoto.updateMany({
      where: { id, businessId, storageKey: oldKey, visit: { technicianId, status: "IN_PROGRESS" } },
      data,
    });
    if (changed.count !== 1) return null;
    return prisma.visitPhoto.findFirst({ where: { id, businessId }, select: photoSelect });
  },

  deleteEditable: (businessId: string, id: string, technicianId: string, oldKey: string) =>
    prisma.visitPhoto.deleteMany({
      where: { id, businessId, storageKey: oldKey, visit: { technicianId, status: "IN_PROGRESS" } },
    }),

  // For the PUBLIC report route: the report already proved which business and visit it is about
  findInVisit: (businessId: string, visitId: string, id: string) =>
    prisma.visitPhoto.findFirst({
      where: { id, businessId, visitId },
      select: { storageKey: true, contentType: true },
    }),
};
