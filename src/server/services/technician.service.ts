import "server-only";
import { APIError } from "better-auth/api";
import type { TechnicianDto } from "@/lib/technicians-api";
import { assertOwner } from "@/server/auth/permissions";
import { auth } from "@/server/auth/auth";
import type { AuthUser } from "@/server/auth/session";
import { AppError } from "@/server/errors";
import { technicianRepo } from "@/server/repositories/technician.repository";
import { userRepo } from "@/server/repositories/user.repository";
import type { CreateTechnicianInput, UpdateTechnicianInput } from "@/server/validators/technician";

export const technicianService = {
  async list(user: AuthUser): Promise<TechnicianDto[]> {
    assertOwner(user);
    return technicianRepo.listByBusiness(user.businessId);
  },

  // Same pattern as registering an owner: Better Auth creates the account, then WE set the
  // role and the business on the server. The business comes from the owner's session.
  async create(user: AuthUser, input: CreateTechnicianInput): Promise<TechnicianDto> {
    assertOwner(user);
    const email = input.email.trim().toLowerCase();

    if (await userRepo.findByEmail(email)) {
      throw new AppError("EMAIL_TAKEN", "An account with this email already exists", 409);
    }

    let userId: string | undefined;
    try {
      // autoSignIn is off, so this does not sign anyone in: the owner stays signed in
      const result = await auth.api.signUpEmail({
        body: { name: input.name, email, password: input.password },
      });
      userId = result.user.id;

      await userRepo.assignToBusiness(userId, user.businessId, "TECHNICIAN");

      const created = await technicianRepo.findById(user.businessId, userId);
      if (!created) throw new Error("The technician was not created");
      return created;
    } catch (error) {
      // Never leave a half-created account behind (a user with no business has no access anyway)
      if (userId) await userRepo.deleteById(userId).catch(() => {});

      if (error instanceof APIError) {
        throw new AppError("TECHNICIAN_CREATION_FAILED", error.message, 400);
      }
      throw error;
    }
  },
  async update(user: AuthUser, id: string, input: UpdateTechnicianInput): Promise<TechnicianDto> {
    assertOwner(user);
    const technician = await technicianRepo.findById(user.businessId, id);
    if (!technician) throw new AppError("NOT_FOUND", "Technician not found", 404);
    const email = input.email.trim().toLowerCase();
    if (email !== technician.email && await userRepo.findByEmail(email)) throw new AppError("EMAIL_TAKEN", "An account with this email already exists", 409);
    return technicianRepo.update(user.businessId, id, { name: input.name, email });
  },
  async delete(user: AuthUser, id: string): Promise<void> {
    assertOwner(user);
    if (!await technicianRepo.findById(user.businessId, id)) throw new AppError("NOT_FOUND", "Technician not found", 404);
    if (!await technicianRepo.removeFromTeam(user.businessId, id)) throw new AppError("NOT_FOUND", "Technician not found", 404);
  },
};
