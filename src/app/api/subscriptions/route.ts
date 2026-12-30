import { fail, ok } from "@/lib/api-response";
import { requireApiUser } from "@/server/auth/session";
import { handleRouteError } from "@/server/errors";
import { subscriptionService } from "@/server/services/subscription.service";
import { sellPlanSchema } from "@/server/validators/subscription";
import { subscriptionListQuerySchema } from "@/server/validators/subscription-query";

// GET /api/subscriptions or /api/subscriptions?solarSystemId=...
export async function GET(request: Request) {
  try {
    const user = await requireApiUser();

    const query = subscriptionListQuerySchema.safeParse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    if (!query.success) return fail("VALIDATION_ERROR", "Invalid query", 400);

    return ok(await subscriptionService.list(user, query.data.solarSystemId));
  } catch (error) {
    return handleRouteError(error);
  }
}

// POST /api/subscriptions: sell a plan to a system and generate its visits
export async function POST(request: Request) {
  try {
    const user = await requireApiUser();

    const body = await request.json().catch(() => null);
    const parsed = sellPlanSchema.safeParse(body);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid input", 400);
    }

    return ok(await subscriptionService.sell(user, parsed.data), 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
