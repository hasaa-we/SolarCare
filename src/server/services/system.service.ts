import "server-only";
import type { SystemDto } from "@/lib/systems-api";
import { assertOwner } from "@/server/auth/permissions";
import type { AuthUser } from "@/server/auth/session";
import { AppError } from "@/server/errors";
import { customerRepo } from "@/server/repositories/customer.repository";
import { systemRepo } from "@/server/repositories/system.repository";
import type { SystemInput } from "@/server/validators/system";

type SystemRow = Awaited<ReturnType<typeof systemRepo.listByBusiness>>[number];

// installedAt is a calendar date (@db.Date). We always read and write it as UTC midnight,
// so the day can never shift with the server's time zone or Lebanon's daylight saving.
const toDay = (date: Date) => date.toISOString().slice(0, 10);

const orNull = (value: string | undefined) => value || null;

function formData(input: SystemInput) {
  return {
    customerId: input.customerId,
    panelBrand: orNull(input.panelBrand), panelModel: orNull(input.panelModel), panelType: input.panelType ?? null,
    panelCount: input.panelCount ?? null, panelWattage: input.panelWattage ?? null,
    inverterBrand: orNull(input.inverterBrand), inverterModel: orNull(input.inverterModel), inverterType: input.inverterType ?? null,
    inverterPowerWatts: input.inverterPowerWatts ?? null, inverterCount: input.inverterCount,
    batteryBrand: orNull(input.batteryBrand), batteryModel: orNull(input.batteryModel), batteryType: input.batteryType ?? null,
    batteryCount: input.batteryCount, batteryVoltage: input.batteryVoltage ?? null, batteryCapacityAh: input.batteryCapacityAh ?? null,
    installedAt: new Date(`${input.installedAt}T00:00:00.000Z`), notes: orNull(input.notes),
  };
}

function toDto(row: SystemRow): SystemDto {
  return {
    id: row.id,
    customerId: row.customerId,
    customerName: row.customer.name,
    panelBrand: row.panelBrand,
    panelModel: row.panelModel,
    panelType: row.panelType,
    panelCount: row.panelCount,
    panelWattage: row.panelWattage,
    inverterBrand: row.inverterBrand,
    inverterModel: row.inverterModel,
    inverterType: row.inverterType,
    inverterPowerWatts: row.inverterPowerWatts,
    inverterCount: row.inverterCount,
    batteryBrand: row.batteryBrand,
    batteryModel: row.batteryModel,
    batteryType: row.batteryType,
    batteryCount: row.batteryCount,
    batteryVoltage: row.batteryVoltage,
    batteryCapacityAh: row.batteryCapacityAh,
    installedAt: toDay(row.installedAt),
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
  };
}

export const systemService = {
  async list(user: AuthUser, customerId?: string): Promise<SystemDto[]> {
    assertOwner(user);
    const rows = await systemRepo.listByBusiness(user.businessId, customerId);
    return rows.map(toDto);
  },

  async create(user: AuthUser, input: SystemInput): Promise<SystemDto> {
    assertOwner(user);

    // The customer must belong to THIS business. A guessed id from another business
    // gets the same answer as an id that does not exist.
    const customer = await customerRepo.findById(user.businessId, input.customerId);
    if (!customer) throw new AppError("NOT_FOUND", "Customer not found", 404);

    const row = await systemRepo.create(user.businessId, {
      customerId: input.customerId,
      panelBrand: orNull(input.panelBrand),
      panelModel: orNull(input.panelModel),
      panelType: input.panelType ?? null,
      panelCount: input.panelCount ?? null,
      panelWattage: input.panelWattage ?? null,
      inverterBrand: orNull(input.inverterBrand),
      inverterModel: orNull(input.inverterModel),
      inverterType: input.inverterType ?? null,
      inverterPowerWatts: input.inverterPowerWatts ?? null,
      inverterCount: input.inverterCount,
      batteryBrand: orNull(input.batteryBrand),
      batteryModel: orNull(input.batteryModel),
      batteryType: input.batteryType ?? null,
      batteryCount: input.batteryCount,
      batteryVoltage: input.batteryVoltage ?? null,
      batteryCapacityAh: input.batteryCapacityAh ?? null,
      installedAt: new Date(`${input.installedAt}T00:00:00.000Z`),
      notes: orNull(input.notes),
    });
    return toDto(row);
  },
  async update(user: AuthUser, id: string, input: SystemInput): Promise<SystemDto> {
    assertOwner(user);
    if (!await systemRepo.findById(user.businessId, id)) throw new AppError("NOT_FOUND", "System not found", 404);
    if (!await customerRepo.findById(user.businessId, input.customerId)) throw new AppError("NOT_FOUND", "Customer not found", 404);
    return toDto(await systemRepo.update(user.businessId, id, formData(input)));
  },
  async delete(user: AuthUser, id: string): Promise<void> {
    assertOwner(user);
    if (!await systemRepo.findById(user.businessId, id)) throw new AppError("NOT_FOUND", "System not found", 404);
    if (!(await systemRepo.deleteUnused(user.businessId, id)).count) throw new AppError("HAS_PLANS", "This system has a maintenance plan history and cannot be deleted.", 409);
  },
};
