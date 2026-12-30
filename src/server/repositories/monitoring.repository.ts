import "server-only";
import type { AuthUser } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";
import { Prisma } from "@/generated/prisma/client";
import { AppError } from "@/server/errors";
import { generateToken, hashToken } from "@/server/tokens";
import { snapshotSchema, type EquipmentSnapshot, type MonitoredSystem } from "@/lib/monitoring";

function accessibleSystem(user: AuthUser, id: string): Prisma.SolarSystemWhereUniqueInput {
  return {
    id, businessId: user.businessId,
    ...(user.role === "TECHNICIAN" && {
      subscriptions: { some: { visits: { some: {
        technicianId: user.id, status: { in: ["ASSIGNED", "IN_PROGRESS"] },
      } } } },
    }),
  };
}

export async function connectionStatus(user: AuthUser, id: string) {
  const system = await prisma.solarSystem.findUnique({
    where: accessibleSystem(user, id), select: { monitoring: { select: { systemId: true } } },
  });
  if (!system) throw new AppError("NOT_FOUND", "System unavailable", 404);
  return { connected: Boolean(system.monitoring) };
}

export async function pairSystem(user: AuthUser, id: string) {
  const token = generateToken();
  try {
    await prisma.solarSystem.update({
      where: { ...accessibleSystem(user, id), monitoring: { is: null } },
      data: { monitoring: { create: { tokenHash: hashToken(token) } } },
      select: { id: true },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2025", "P2002"].includes(error.code)) {
      throw new AppError("UNAVAILABLE", "System unavailable or already paired. Reopen monitoring to check.", 409);
    }
    throw error;
  }
  return { token };
}

export async function disconnectSystem(businessId: string, systemId: string) {
  await prisma.monitoringConnection.deleteMany({ where: { systemId, system: { businessId } } });
}

export async function listMonitoredSystems(businessId: string): Promise<MonitoredSystem[]> {
  const rows = await prisma.monitoringConnection.findMany({
    where: { system: { businessId } },
    orderBy: [{ system: { customer: { name: "asc" } } }, { systemId: "asc" }],
    select: {
      systemId: true, snapshot: true,
      system: { select: { customerId: true, customer: { select: { name: true } }, inverterModel: true } },
    },
  });
  return rows.map(({ systemId, system, snapshot }) => ({
    id: systemId, customerId: system.customerId, customerName: system.customer.name,
    model: system.inverterModel, snapshot: snapshot === null ? null : snapshotSchema.parse(snapshot),
  }));
}

export function gatewayExists(tokenHash: string) {
  return prisma.monitoringConnection.findUnique({ where: { tokenHash }, select: { systemId: true } });
}

export async function recordSnapshot(tokenHash: string, snapshot: EquipmentSnapshot) {
  const observedAt = new Date(snapshot.observedAt);
  // Recheck the credential at write time. A late packet or retry must never undo a newer alarm.
  const result = await prisma.monitoringConnection.updateMany({
    where: { tokenHash, OR: [{ observedAt: null }, { observedAt: { lt: observedAt } }] },
    data: { observedAt, snapshot },
  });
  return result.count === 1;
}
