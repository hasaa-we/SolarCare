import "server-only";
import { AppError } from "@/server/errors";
import type { AuthUser } from "@/server/auth/session";

// Call at the top of any service function that only owners may use.
export function assertOwner(user: AuthUser): void {
  if (user.role !== "OWNER") {
    throw new AppError("FORBIDDEN", "Only the business owner can do this", 403);
  }
}

// Call at the top of any service function that only technicians may use
// (starting and completing a visit: the field work).
export function assertTechnician(user: AuthUser): void {
  if (user.role !== "TECHNICIAN") {
    throw new AppError("FORBIDDEN", "Only a technician can do this", 403);
  }
}
