import { ok } from "@/lib/api-response";
import { requireApiUser } from "@/server/auth/session";
import { handleRouteError } from "@/server/errors";
import { dashboardService } from "@/server/services/dashboard.service";

// GET /api/dashboard: the owner's overview numbers
export async function GET() {
  try {
    const user = await requireApiUser();
    return ok(await dashboardService.get(user));
  } catch (error) {
    return handleRouteError(error);
  }
}
