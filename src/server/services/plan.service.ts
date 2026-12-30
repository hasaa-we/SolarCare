import "server-only";
import type { PlanDto } from "@/lib/plans-api";
import { assertOwner } from "@/server/auth/permissions";
import type { AuthUser } from "@/server/auth/session";
import { planRepo } from "@/server/repositories/plan.repository";
import { AppError } from "@/server/errors";
import type { PlanInput } from "@/server/validators/plan";

type PlanRow = Awaited<ReturnType<typeof planRepo.listByBusiness>>[number];

// The database price is a Decimal object. The screens get a plain number,
// so it is converted here (Decimal cannot be passed to client components).
function toDto(row: PlanRow): PlanDto {
  return {
    id: row.id,
    name: row.name,
    price: row.price.toNumber(),
    currency: row.currency,
    intervalMonths: row.intervalMonths,
    durationMonths: row.durationMonths,
    createdAt: row.createdAt.toISOString(),
  };
}

export const planService = {
  async list(user: AuthUser): Promise<PlanDto[]> {
    assertOwner(user);
    const rows = await planRepo.listByBusiness(user.businessId);
    return rows.map(toDto);
  },

  async create(user: AuthUser, input: PlanInput): Promise<PlanDto> {
    assertOwner(user);
    const row = await planRepo.create(user.businessId, input);
    return toDto(row);
  },
  async update(user: AuthUser, id: string, input: PlanInput): Promise<PlanDto> {
    assertOwner(user);
    if (!await planRepo.findById(user.businessId, id)) throw new AppError("NOT_FOUND", "Plan not found", 404);
    return toDto(await planRepo.update(user.businessId, id, input));
  },
  async delete(user: AuthUser, id: string): Promise<void> {
    assertOwner(user);
    if (!await planRepo.findById(user.businessId, id)) throw new AppError("NOT_FOUND", "Plan not found", 404);
    if (!(await planRepo.deleteUnused(user.businessId, id)).count) throw new AppError("PLAN_IN_USE", "This plan has been sold and cannot be deleted.", 409);
  },
};
