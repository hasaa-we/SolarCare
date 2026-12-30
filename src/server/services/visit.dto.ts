import "server-only";
import type { VisitDto } from "@/lib/visits-api";
import { toDay } from "@/server/dates";
import type { visitRepo } from "@/server/repositories/visit.repository";

export type VisitRow = Awaited<ReturnType<typeof visitRepo.listBySubscription>>[number];

// Prisma gives Date objects and nested relations. The screens get this flat JSON shape.
export function toVisitDto(row: VisitRow): VisitDto {
  const { solarSystem, plan } = row.subscription;
  return {
    id: row.id,
    systemId: solarSystem.id,
    subscriptionId: row.subscriptionId,
    customerId: solarSystem.customerId,
    customerName: solarSystem.customer.name,
    customerPhone: solarSystem.customer.phone,
    customerAddress: solarSystem.customer.address,
    planName: plan.name,
    sequenceNumber: row.sequenceNumber,
    totalVisits: row.subscription._count.visits,
    dueDate: toDay(row.dueDate),
    status: row.status,
    technicianId: row.technicianId,
    technicianName: row.technician?.name ?? null,
    startedAt: row.startedAt?.toISOString() ?? null,
    completedAt: row.completedAt?.toISOString() ?? null,
    summary: row.summary,
  };
}
