import "server-only";
import { APIError } from "better-auth/api";
import { auth } from "@/server/auth/auth";
import { AppError } from "@/server/errors";
import { businessRepo } from "@/server/repositories/business.repository";
import { userRepo } from "@/server/repositories/user.repository";
import type { RegisterInput } from "@/server/validators/auth";

export const authService = {
  async registerOwner(input: RegisterInput) {
    const email = input.email.trim().toLowerCase();

    if (await userRepo.findByEmail(email)) {
      throw new AppError("EMAIL_TAKEN", "An account with this email already exists", 409);
    }

    const business = await businessRepo.create({
      name: input.businessName,
      email,
      phone: input.businessPhone || undefined,
    });

    let userId: string | undefined;
    try {
      // Better Auth hashes the password and creates the user and account rows
      const result = await auth.api.signUpEmail({
        body: { name: input.name, email, password: input.password },
      });
      userId = result.user.id;

      // The role and business are set here on the server, never from the client
      await userRepo.assignToBusiness(userId, business.id, "OWNER");

      return { businessId: business.id };
    } catch (error) {
      // Never leave a half-created company behind
      if (userId) await userRepo.deleteById(userId).catch(() => {});
      await businessRepo.deleteById(business.id).catch(() => {});

      if (error instanceof APIError) {
        throw new AppError("REGISTRATION_FAILED", error.message, 400);
      }
      throw error;
    }
  },
};