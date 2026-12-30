import "server-only";
import { fail } from "@/lib/api-response";

// The shape is { data } on success and { error: { code, message } } on failure

// Throw this from a service when something is the caller's fault
export class AppError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status = 400) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status;
  }
}

// Used in every route handler's catch block
export function handleRouteError(error: unknown) {
  if (error instanceof AppError) {
    return fail(error.code, error.message, error.status);
  }
  console.error(error); // real details stay in the server log
  return fail("INTERNAL_ERROR", "Something went wrong", 500);
}