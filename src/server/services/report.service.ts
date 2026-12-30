import "server-only";
import { addDays } from "date-fns";
import { CHECKLIST_ITEMS } from "@/lib/checklist";
import type { PublicReportDto, ReportLinkDto, ReportVersionDto } from "@/lib/reports-api";
import { assertOwner } from "@/server/auth/permissions";
import type { AuthUser } from "@/server/auth/session";
import { AppError } from "@/server/errors";
import { photoRepo } from "@/server/repositories/photo.repository";
import { reportRepo } from "@/server/repositories/report.repository";
import { storage } from "@/server/storage";
import { generateToken, hashToken } from "@/server/tokens";

// A report link works for this many days (the owner can switch it off earlier)
const REPORT_LINK_DAYS = 30;

// What a real token looks like (base64url, 43 characters). Anything else cannot exist.
const TOKEN_FORMAT = /^[A-Za-z0-9_-]{20,100}$/;

type VersionRow = NonNullable<Awaited<ReturnType<typeof reportRepo.findById>>>;

function toVersionDto(row: VersionRow): ReportVersionDto {
  return {
    id: row.id,
    version: row.version,
    createdAt: row.createdAt.toISOString(),
    expiresAt: row.expiresAt.toISOString(),
    revokedAt: row.revokedAt?.toISOString() ?? null,
  };
}

// Unknown, malformed, expired and revoked links ALL get this same answer, so nobody can
// learn which links exist.
const invalidLink = () => new AppError("NOT_FOUND", "This link is no longer valid", 404);

export const reportService = {
  // Owner: create a new report link for a COMPLETED visit.
  // The raw token is returned ONCE (inside the url). Only its hash is stored.
  async generate(user: AuthUser, visitId: string): Promise<ReportLinkDto> {
    assertOwner(user);

    const visit = await reportRepo.findVisitForReport(user.businessId, visitId);
    if (!visit) throw new AppError("NOT_FOUND", "Visit not found", 404);
    if (visit.status !== "COMPLETED") {
      throw new AppError("VISIT_NOT_COMPLETED", "Complete the visit before creating a report", 409);
    }

    const token = generateToken();
    const created = await reportRepo.create(user.businessId, visit.id, {
      // The report freezes the findings as they are now. Editing the visit later
      // does not change what the customer was sent.
      summary: visit.summary ?? "",
      recommendations: visit.recommendations,
      tokenHash: hashToken(token),
      expiresAt: addDays(new Date(), REPORT_LINK_DAYS),
    });

    return {
      reportId: created.id,
      version: created.version,
      url: `/reports/${token}`,
      expiresAt: created.expiresAt.toISOString(),
    };
  },

  // Owner: every link of a visit, newest first (never the tokens: they are not stored)
  async list(user: AuthUser, visitId: string): Promise<ReportVersionDto[]> {
    assertOwner(user);
    const visit = await reportRepo.findVisitForReport(user.businessId, visitId);
    if (!visit) throw new AppError("NOT_FOUND", "Visit not found", 404);
    const rows = await reportRepo.listByVisit(user.businessId, visit.id);
    return rows.map(toVersionDto);
  },

  // Owner: switch a link off. Switching off an already revoked link is fine (same result).
  async revoke(user: AuthUser, reportId: string): Promise<ReportVersionDto> {
    assertOwner(user);
    const existing = await reportRepo.findById(user.businessId, reportId);
    if (!existing) throw new AppError("NOT_FOUND", "Report not found", 404);

    await reportRepo.revoke(user.businessId, reportId);

    const updated = await reportRepo.findById(user.businessId, reportId);
    if (!updated) throw new AppError("NOT_FOUND", "Report not found", 404);
    return toVersionDto(updated);
  },

  // PUBLIC: what the customer sees. No user, no session: the token is the permission.
  async getPublic(token: string): Promise<PublicReportDto> {
    if (!TOKEN_FORMAT.test(token)) throw invalidLink();

    const row = await reportRepo.findPublicByTokenHash(hashToken(token), new Date());
    if (!row) throw invalidLink();

    const { visit } = row;
    // In the official order of the checklist. Nothing internal (no ids) leaves the server.
    const checklist = CHECKLIST_ITEMS.flatMap((item) => {
      const result = visit.checklistResults.find((r) => r.itemKey === item.key);
      return result ? [{ itemKey: item.key, status: result.status, notes: result.notes }] : [];
    });

    return {
      businessName: row.business.name,
      businessPhone: row.business.phone,
      customerName: visit.subscription.solarSystem.customer.name,
      planName: visit.subscription.plan.name,
      sequenceNumber: visit.sequenceNumber,
      totalVisits: visit.subscription._count.visits,
      completedAt: (visit.completedAt ?? row.createdAt).toISOString(),
      technicianName: visit.technician?.name ?? null,
      summary: row.summary,
      recommendations: row.recommendations,
      checklist,
      // Each picture is served by the PUBLIC photo route, which re-checks that this link is still valid
      photos: visit.photos.map((photo) => ({ id: photo.id, url: `/api/public/reports/${token}/photos/${photo.id}` })),
    };
  },

  // PUBLIC: one picture of a report. Only while the link is valid, and only a photo of THAT visit.
  async getPublicPhoto(token: string, photoId: string): Promise<{ bytes: Uint8Array; contentType: string }> {
    if (!TOKEN_FORMAT.test(token)) throw invalidLink();

    const scope = await reportRepo.findPublicScope(hashToken(token), new Date());
    if (!scope) throw invalidLink();

    const photo = await photoRepo.findInVisit(scope.businessId, scope.visitId, photoId);
    if (!photo) throw invalidLink();

    const bytes = await storage.get(photo.storageKey);
    if (!bytes) throw invalidLink();
    return { bytes, contentType: photo.contentType };
  },
};
