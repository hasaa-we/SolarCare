import "server-only";
import type { VisitDto } from "@/lib/visits-api";
import { canAssign } from "@/lib/visits";
import { assertOwner, assertTechnician } from "@/server/auth/permissions";
import type { AuthUser } from "@/server/auth/session";
import { AppError } from "@/server/errors";
import { technicianRepo } from "@/server/repositories/technician.repository";
import { visitRepo } from "@/server/repositories/visit.repository";
import { toVisitDto } from "@/server/services/visit.dto";
import type { CompleteVisitInput } from "@/server/validators/visit";

// Technicians only ever see their own visits. Owners see every visit of their business.
const technicianFilter = (user: AuthUser) => (user.role === "TECHNICIAN" ? user.id : undefined);

async function loadVisit(user: AuthUser, id: string): Promise<VisitDto> {
  const row = await visitRepo.findById(user.businessId, id, technicianFilter(user));
  // Missing, another business's visit, or another technician's visit: the same answer
  if (!row) throw new AppError("NOT_FOUND", "Visit not found", 404);
  return toVisitDto(row);
}

export const visitService = {
  async list(user: AuthUser, options: { assignedToMe?: boolean } = {}): Promise<VisitDto[]> {
    const technicianId = technicianFilter(user) ?? (options.assignedToMe ? user.id : undefined);
    const rows = await visitRepo.list(user.businessId, technicianId);
    return rows.map(toVisitDto);
  },

  get: (user: AuthUser, id: string) => loadVisit(user, id),

  async getRecord(user: AuthUser, id: string) {
    assertTechnician(user);
    const record = await visitRepo.findRecord(user.businessId, id, user.id);
    if (!record) throw new AppError("NOT_FOUND", "Visit not found", 404);
    if (record.status !== "COMPLETED") throw new AppError("INVALID_TRANSITION", "Complete the visit before opening its record.", 409);
    return {
      summary: record.summary ?? "",
      recommendations: record.recommendations ?? "",
      results: record.checklistResults.map((item) => ({ itemKey: item.itemKey, status: item.status, notes: item.notes ?? "" })),
      canEdit: record._count.reports === 0,
    };
  },

  async updateRecord(user: AuthUser, id: string, input: CompleteVisitInput) {
    assertTechnician(user);
    const visit = await visitRepo.findRecord(user.businessId, id, user.id);
    if (!visit) throw new AppError("NOT_FOUND", "Visit not found", 404);
    if (visit.status !== "COMPLETED") throw new AppError("INVALID_TRANSITION", "Only completed visits can be edited here.", 409);
    if (visit._count.reports > 0) throw new AppError("HAS_REPORT", "A customer report already exists. This visit can no longer be edited.", 409);
    const changed = await visitRepo.updateCompleted(user.businessId, id, user.id, {
      summary: input.summary,
      recommendations: input.recommendations || null,
      results: input.results,
    });
    if (!changed) throw new AppError("VISIT_CHANGED", "This visit changed. Refresh and try again.", 409);
    return loadVisit(user, id);
  },

  async deleteRecord(user: AuthUser, id: string) {
    assertTechnician(user);
    const removed = await visitRepo.removeCompletedFromLogs(user.businessId, id, user.id);
    if (!removed) throw new AppError("NOT_FOUND", "Visit not found", 404);
  },

  // Owner: assign (or reassign) a technician. SCHEDULED or ASSIGNED -> ASSIGNED.
  async assign(user: AuthUser, id: string, technicianId: string): Promise<VisitDto> {
    assertOwner(user);

    const visit = await loadVisit(user, id);
    if (!canAssign(visit.status)) {
      throw new AppError("INVALID_TRANSITION", "This visit can no longer be assigned", 409);
    }

    // The database does not check that the user is a TECHNICIAN of this business: we do
    const technician = await technicianRepo.findById(user.businessId, technicianId);
    if (!technician) throw new AppError("NOT_FOUND", "Technician not found", 404);

    const changed = await visitRepo.assign(user.businessId, id, technician.id);
    if (changed !== 1) {
      throw new AppError("INVALID_TRANSITION", "This visit can no longer be assigned", 409);
    }
    return loadVisit(user, id);
  },

  async unassign(user: AuthUser, id: string): Promise<VisitDto> {
    assertOwner(user);
    const visit = await loadVisit(user, id);
    if (visit.status !== "ASSIGNED") throw new AppError("INVALID_TRANSITION", "Only an assigned visit can be unassigned", 409);
    if (await visitRepo.unassign(user.businessId, id) !== 1) throw new AppError("VISIT_CHANGED", "This visit changed. Refresh and try again.", 409);
    return loadVisit(user, id);
  },

  // Technician: ASSIGNED -> IN_PROGRESS
  async start(user: AuthUser, id: string): Promise<VisitDto> {
    assertTechnician(user);
    await loadVisit(user, id); // 404 unless it is assigned to this technician

    const changed = await visitRepo.start(user.businessId, id, user.id);
    if (changed !== 1) {
      throw new AppError("INVALID_TRANSITION", "Only an assigned visit can be started", 409);
    }
    return loadVisit(user, id);
  },

  // Technician: IN_PROGRESS -> COMPLETED, saving the checklist, notes and findings together
  async complete(user: AuthUser, id: string, input: CompleteVisitInput): Promise<VisitDto> {
    assertTechnician(user);
    await loadVisit(user, id);

    const done = await visitRepo.complete(user.businessId, id, user.id, {
      summary: input.summary,
      recommendations: input.recommendations || null,
      results: input.results,
    });
    if (!done) {
      throw new AppError("INVALID_TRANSITION", "Start the visit before completing it", 409);
    }
    return loadVisit(user, id);
  },
};
