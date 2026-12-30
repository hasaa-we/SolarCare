import "server-only";
import { prisma } from "@/server/db/prisma";

// Only code in this layer touches Prisma. Every function takes businessId first,
// EXCEPT findPublicByTokenHash: the public page has no signed-in business, the unguessable
// token IS the permission (it identifies exactly one report).

const versionSelect = {
  id: true,
  version: true,
  createdAt: true,
  expiresAt: true,
  revokedAt: true,
} as const;

export const reportRepo = {
  // What a report needs from the visit: it must be completed, and its findings are copied
  findVisitForReport: (businessId: string, visitId: string) =>
    prisma.maintenanceVisit.findFirst({
      where: { id: visitId, businessId },
      select: { id: true, status: true, summary: true, recommendations: true },
    }),

  listByVisit: (businessId: string, visitId: string) =>
    prisma.visitReport.findMany({
      where: { businessId, visitId },
      orderBy: { version: "desc" },
      select: versionSelect,
    }),

  findById: (businessId: string, id: string) =>
    prisma.visitReport.findFirst({
      where: { id, businessId },
      select: versionSelect,
    }),

  // The next version number and the insert happen in one transaction.
  // @@unique([visitId, version]) guarantees two links can never share a version.
  create: (
    businessId: string,
    visitId: string,
    data: { summary: string; recommendations: string | null; tokenHash: string; expiresAt: Date },
  ) =>
    prisma.$transaction(async (tx) => {
      const last = await tx.visitReport.aggregate({
        where: { businessId, visitId },
        _max: { version: true },
      });
      return tx.visitReport.create({
        data: { businessId, visitId, version: (last._max.version ?? 0) + 1, ...data },
        select: versionSelect,
      });
    }),

  // Returns how many rows changed (0 when it was already revoked)
  revoke: async (businessId: string, id: string) => {
    const result = await prisma.visitReport.updateMany({
      where: { id, businessId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return result.count;
  },

  // PUBLIC lookup. A revoked or expired link finds nothing, exactly like an unknown one.
  findPublicByTokenHash: (tokenHash: string, now: Date) =>
    prisma.visitReport.findFirst({
      where: { tokenHash, revokedAt: null, expiresAt: { gt: now } },
      select: {
        summary: true,
        recommendations: true,
        createdAt: true,
        business: { select: { name: true, phone: true } },
        visit: {
          select: {
            sequenceNumber: true,
            completedAt: true,
            technician: { select: { name: true } },
            checklistResults: { select: { itemKey: true, status: true, notes: true } },
            photos: { select: { id: true }, orderBy: { createdAt: "asc" as const } },
            subscription: {
              select: {
                plan: { select: { name: true } },
                _count: { select: { visits: true } },
                solarSystem: { select: { customer: { select: { name: true } } } },
              },
            },
          },
        },
      },
    }),

  // PUBLIC: which business and visit a valid link belongs to (used to serve the report's photos)
  findPublicScope: (tokenHash: string, now: Date) =>
    prisma.visitReport.findFirst({
      where: { tokenHash, revokedAt: null, expiresAt: { gt: now } },
      select: { businessId: true, visitId: true },
    }),
};
