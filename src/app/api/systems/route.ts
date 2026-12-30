import { fail, ok } from "@/lib/api-response";
import { requireApiUser } from "@/server/auth/session";
import { handleRouteError } from "@/server/errors";
import { systemService } from "@/server/services/system.service";
import { systemSchema } from "@/server/validators/system";
import { systemListQuerySchema } from "@/server/validators/system-query";

// GET /api/systems or /api/systems?customerId=...
export async function GET(request: Request) {
  try {
    const user = await requireApiUser();

    const query = systemListQuerySchema.safeParse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    if (!query.success) return fail("VALIDATION_ERROR", "Invalid query", 400);

    return ok(await systemService.list(user, query.data.customerId));
  } catch (error) {
    return handleRouteError(error);
  }
}

// POST /api/systems: register a solar system for one of the owner's customers
export async function POST(request: Request) {
  try {
    const user = await requireApiUser();

    const body = await request.json().catch(() => null);
    const parsed = systemSchema.safeParse(body);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid input", 400);
    }

    return ok(await systemService.create(user, parsed.data), 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
