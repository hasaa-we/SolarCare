import { ok, fail } from "@/lib/api-response";
import { handleRouteError } from "@/server/errors";
import { authService } from "@/server/services/auth.service";
import { registerSchema } from "@/server/validators/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid input", 400);
    }

    const result = await authService.registerOwner(parsed.data);
    return ok(result, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}