import "server-only";
import type { CustomerDto } from "@/lib/customers-api";
import { assertOwner } from "@/server/auth/permissions";
import type { AuthUser } from "@/server/auth/session";
import { AppError } from "@/server/errors";
import { customerRepo } from "@/server/repositories/customer.repository";
import type { CustomerInput } from "@/server/validators/customer";

type CustomerRow = NonNullable<Awaited<ReturnType<typeof customerRepo.findById>>>;

// Prisma returns Date objects. The screens get plain JSON, so dates become strings here.
function toDto(row: CustomerRow): CustomerDto {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    address: row.address,
    createdAt: row.createdAt.toISOString(),
    systemCount: row._count.systems,
  };
}

// Business rules and permissions live here. The businessId always comes from the
// signed-in user (the server session), never from the request.
export const customerService = {
  async list(user: AuthUser): Promise<CustomerDto[]> {
    assertOwner(user);
    const rows = await customerRepo.listByBusiness(user.businessId);
    return rows.map(toDto);
  },

  async get(user: AuthUser, id: string): Promise<CustomerDto> {
    assertOwner(user);
    const row = await customerRepo.findById(user.businessId, id);
    // Not found AND "belongs to another business" give the same answer on purpose
    if (!row) throw new AppError("NOT_FOUND", "Customer not found", 404);
    return toDto(row);
  },

  async create(user: AuthUser, input: CustomerInput): Promise<CustomerDto> {
    assertOwner(user);
    const row = await customerRepo.create(user.businessId, {
      name: input.name,
      phone: input.phone,
      address: input.address || null,
    });
    return toDto(row);
  },

  async update(user: AuthUser, id: string, input: CustomerInput): Promise<CustomerDto> {
    assertOwner(user);
    if (!await customerRepo.findById(user.businessId, id)) throw new AppError("NOT_FOUND", "Customer not found", 404);
    return toDto(await customerRepo.update(user.businessId, id, {
      name: input.name,
      phone: input.phone,
      address: input.address || null,
    }));
  },
  async delete(user: AuthUser, id: string): Promise<void> {
    assertOwner(user);
    const customer = await customerRepo.findById(user.businessId, id);
    if (!customer) throw new AppError("NOT_FOUND", "Customer not found", 404);
    if (customer._count.systems > 0) throw new AppError("HAS_SYSTEMS", "Remove this customer's systems before deleting them.", 409);
    const result = await customerRepo.deleteIfEmpty(user.businessId, id);
    if (!result.count) throw new AppError("HAS_SYSTEMS", "This customer now has a system and cannot be deleted.", 409);
  },
};
