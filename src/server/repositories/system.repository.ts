import "server-only";
import { prisma } from "@/server/db/prisma";

// Only code in this layer touches Prisma. EVERY function takes businessId first.

// Every field the screens need, plus the customer's name (SystemDto.customerName)
const systemSelect = {
  id: true,
  customerId: true,
  customer: { select: { name: true } },
  panelBrand: true,
  panelModel: true,
  panelType: true,
  panelCount: true,
  panelWattage: true,
  inverterBrand: true,
  inverterModel: true,
  inverterType: true,
  inverterPowerWatts: true,
  inverterCount: true,
  batteryBrand: true,
  batteryModel: true,
  batteryType: true,
  batteryCount: true,
  batteryVoltage: true,
  batteryCapacityAh: true,
  installedAt: true,
  notes: true,
  createdAt: true,
} as const;

// What the service hands over for a new system (empty text already turned into null)
export type NewSystemData = {
  customerId: string;
  panelBrand: string | null;
  panelModel: string | null;
  panelType: "MONOCRYSTALLINE" | "POLYCRYSTALLINE" | "THIN_FILM" | "OTHER" | null;
  panelCount: number | null;
  panelWattage: number | null;
  inverterBrand: string | null;
  inverterModel: string | null;
  inverterType: "HYBRID" | "ON_GRID" | "OFF_GRID" | "OTHER" | null;
  inverterPowerWatts: number | null;
  inverterCount: number;
  batteryBrand: string | null;
  batteryModel: string | null;
  batteryType: "LITHIUM" | "LEAD_ACID" | "GEL" | "AGM" | "OTHER" | null;
  batteryCount: number;
  batteryVoltage: number | null;
  batteryCapacityAh: number | null;
  installedAt: Date;
  notes: string | null;
};

export const systemRepo = {
  // All systems of the business, or only one customer's. businessId is ALWAYS in the filter.
  listByBusiness: (businessId: string, customerId?: string) =>
    prisma.solarSystem.findMany({
      where: { businessId, ...(customerId ? { customerId } : {}) },
      orderBy: { createdAt: "desc" },
      select: systemSelect,
    }),

  // Used by other services to prove a system belongs to THIS business
  findById: (businessId: string, id: string) =>
    prisma.solarSystem.findFirst({
      where: { id, businessId },
      select: { id: true },
    }),

  // Unchecked create: we set BOTH customerId and businessId. The composite foreign key
  // (customerId, businessId) makes the database itself refuse a customer of another business.
  create: (businessId: string, data: NewSystemData) =>
    prisma.solarSystem.create({
      data: { businessId, ...data },
      select: systemSelect,
    }),
  update: (businessId: string, id: string, data: NewSystemData) =>
    prisma.solarSystem.update({ where: { id, businessId }, data, select: systemSelect }),
  deleteUnused: (businessId: string, id: string) =>
    prisma.solarSystem.deleteMany({ where: { id, businessId, subscriptions: { none: {} } } }),
};
