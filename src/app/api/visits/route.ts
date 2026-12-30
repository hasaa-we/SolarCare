import { fail, ok } from "@/lib/api-response";
import { requireApiUser } from "@/server/auth/session";
import { handleRouteError } from "@/server/errors";
import { visitService } from "@/server/services/visit.service";
import { visitListQuerySchema } from "@/server/validators/visit-query";

// GET /api/visits or /api/visits?assignedToMe=true
// Owners get every visit of their business; technicians only get their own.
export async function GET(request: Request) {
  try {
    const user = await requireApiUser();

    const query = visitListQuerySchema.safeParse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    if (!query.success) return fail("VALIDATION_ERROR", "Invalid query", 400);

    return ok(await visitService.list(user, { assignedToMe: query.data.assignedToMe === "true" }));
  } catch (error) {
    return handleRouteError(error);
  }
}
