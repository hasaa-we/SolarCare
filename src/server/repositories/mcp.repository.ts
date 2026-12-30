import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db/prisma";
import { dayToDate } from "@/server/dates";
import type { McpEntity, McpSearch } from "@/server/validators/mcp";

// Explicit allowlists: never select auth credentials, report tokens, or storage keys.
const customer = { id: true, name: true, phone: true, address: true } as const;
const system = {
  id: true, customerId: true, customer: { select: { name: true } }, installedAt: true,
  panelBrand: true, panelModel: true, panelType: true, panelCount: true, panelWattage: true,
  inverterBrand: true, inverterModel: true, inverterType: true, inverterPowerWatts: true, inverterCount: true,
  batteryBrand: true, batteryModel: true, batteryType: true, batteryCount: true, batteryVoltage: true, batteryCapacityAh: true,
  notes: true,
} as const;
const plan = { id: true, name: true, price: true, currency: true, intervalMonths: true, durationMonths: true } as const;
const subscription = {
  id: true, solarSystemId: true, planId: true, startDate: true, endDate: true,
  priceSnapshot: true, currency: true, status: true,
  plan: { select: { name: true } },
  solarSystem: { select: { customerId: true, customer: { select: { name: true } } } },
} as const;
const visit = {
  id: true, subscriptionId: true, dueDate: true, status: true, sequenceNumber: true,
  technicianId: true, technician: { select: { name: true } }, startedAt: true, completedAt: true,
  subscription: { select: {
    id: true, solarSystemId: true, startDate: true, endDate: true,
    plan: { select: { name: true } },
    solarSystem: { select: { customerId: true, customer: { select: { name: true } } } },
  } },
} as const;
const report = {
  id: true, visitId: true, version: true, createdAt: true, expiresAt: true, revokedAt: true,
  visit: { select: visit },
} as const;

function visitWhere(businessId: string, input: McpSearch, assignedTechnicianId?: string): Prisma.MaintenanceVisitWhereInput {
  return {
    businessId,
    ...(assignedTechnicianId ? { technicianId: assignedTechnicianId, technicianHiddenAt: null } : input.technicianId ? { technicianId: input.technicianId } : {}),
    ...(input.status ? { status: input.status } : { status: { not: "CANCELED" } }),
    ...(input.from || input.to ? { dueDate: {
      ...(input.from ? { gte: dayToDate(input.from) } : {}), ...(input.to ? { lte: dayToDate(input.to) } : {}),
    } } : {}),
    subscription: {
      ...(input.systemId ? { solarSystemId: input.systemId } : {}),
      solarSystem: {
        ...(input.customerId ? { customerId: input.customerId } : {}),
        ...(input.query ? { customer: { name: { contains: input.query, mode: "insensitive" } } } : {}),
      },
    },
  };
}

export const mcpRepo = {
  // Account resolution is the same pre-tenancy exception as user.repository.ts.
  // The verified token subject is an identity, never an input supplied to a tool.
  findActor: (userId: string) => prisma.user.findUnique({
    where: { id: userId }, select: { id: true, name: true, email: true, role: true, businessId: true },
  }),

  async search(businessId: string, input: McpSearch, assignedTechnicianId?: string) {
    const paging = { skip: (input.page - 1) * input.pageSize, take: input.pageSize + 1 };
    const text = { contains: input.query, mode: "insensitive" as const };
    switch (input.entity) {
      case "customers": return prisma.customer.findMany({
        where: { businessId, ...(input.customerId ? { id: input.customerId } : {}),
          ...(input.query ? { OR: [{ name: text }, { phone: text }] } : {}) },
        select: { ...customer, _count: { select: { systems: true } } }, orderBy: [{ name: "asc" }, { id: "asc" }], ...paging,
      });
      case "systems": return prisma.solarSystem.findMany({
        where: { businessId, ...(input.customerId ? { customerId: input.customerId } : {}),
          ...(input.systemId ? { id: input.systemId } : {}), ...(input.query ? { customer: { name: text } } : {}) },
        select: { id: true, customerId: true, customer: { select: { name: true } }, installedAt: true,
          panelCount: true, panelWattage: true, batteryCount: true, batteryVoltage: true, batteryCapacityAh: true },
        orderBy: [{ installedAt: "desc" }, { id: "asc" }], ...paging,
      });
      case "plans": return prisma.maintenancePlan.findMany({
        where: { businessId, ...(input.query ? { name: text } : {}) }, select: plan,
        orderBy: [{ name: "asc" }, { id: "asc" }], ...paging,
      });
      case "subscriptions": return prisma.subscription.findMany({
        where: { businessId, ...(input.systemId ? { solarSystemId: input.systemId } : {}),
          solarSystem: { ...(input.customerId ? { customerId: input.customerId } : {}),
            ...(input.query ? { customer: { name: text } } : {}) } },
        select: subscription, orderBy: [{ startDate: "desc" }, { id: "asc" }], ...paging,
      });
      case "visits": return prisma.maintenanceVisit.findMany({
        where: visitWhere(businessId, input, assignedTechnicianId), select: visit,
        orderBy: [{ dueDate: "asc" }, { id: "asc" }], ...paging,
      });
      case "reports": return prisma.visitReport.findMany({
        where: { businessId, visit: visitWhere(businessId, { ...input, from: undefined, to: undefined }),
          ...(input.from || input.to ? { createdAt: {
            ...(input.from ? { gte: dayToDate(input.from) } : {}),
            // Exclusive next midnight includes all timestamps on the selected last day.
            ...(input.to ? { lt: new Date(dayToDate(input.to).getTime() + 86_400_000) } : {}),
          } } : {}) },
        select: report, orderBy: [{ createdAt: "desc" }, { id: "asc" }], ...paging,
      });
      case "technicians": return prisma.user.findMany({
        where: { businessId, role: "TECHNICIAN", ...(input.technicianId ? { id: input.technicianId } : {}),
          ...(input.query ? { name: text } : {}) },
        select: { id: true, name: true, email: true }, orderBy: [{ name: "asc" }, { id: "asc" }], ...paging,
      });
    }
  },

  async get(businessId: string, entity: McpEntity, id: string, assignedTechnicianId?: string) {
    const where = { businessId, id };
    switch (entity) {
      case "customers": return prisma.customer.findFirst({ where,
        select: { ...customer, createdAt: true, _count: { select: { systems: true } } },
      });
      case "systems": return prisma.solarSystem.findFirst({ where, select: system });
      case "plans": return prisma.maintenancePlan.findFirst({ where, select: plan });
      case "subscriptions": return prisma.subscription.findFirst({ where, select: subscription });
      case "visits": return prisma.maintenanceVisit.findFirst({
        where: { ...where, ...(assignedTechnicianId ? { technicianId: assignedTechnicianId, technicianHiddenAt: null } : {}) },
        select: { ...visit, summary: true, recommendations: true,
          checklistResults: { select: { itemKey: true, status: true, notes: true }, orderBy: { itemKey: "asc" } },
          _count: { select: { photos: true, reports: true } },
          subscription: { select: { ...visit.subscription.select,
            solarSystem: { select: { customerId: true, customer: { select: customer } } } } },
        },
      });
      case "reports": return prisma.visitReport.findFirst({ where,
        select: { ...report, summary: true, recommendations: true },
      });
      case "technicians": return prisma.user.findFirst({ where: { ...where, role: "TECHNICIAN" },
        select: { id: true, name: true, email: true },
      });
    }
  },
};
