import { fail, ok } from "@/lib/api-response";
import { requireApiUser } from "@/server/auth/session";
import { handleRouteError } from "@/server/errors";
import { planService } from "@/server/services/plan.service";
import { planSchema } from "@/server/validators/plan";

// GET /api/plans: the signed-in owner's maintenance plans
export async function GET() {
  try {
    const user = await requireApiUser();
    return ok(await planService.list(user));
  } catch (error) {
    return handleRouteError(error);
  }
}

// POST /api/plans: create a maintenance plan
export async function POST(request: Request) {
  try {
    const user = await requireApiUser();

    const body = await request.json().catch(() => null);
    const parsed = planSchema.safeParse(body);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid input", 400);
    }

    return ok(await planService.create(user, parsed.data), 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
