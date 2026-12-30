import { ok } from "@/lib/api-response";
import { requireApiUser } from "@/server/auth/session";
import { handleRouteError } from "@/server/errors";
import { renewalService } from "@/server/services/renewal.service";

// GET /api/renewals: plans that end soon or already ended (not yet renewed)
export async function GET() {
  try {
    const user = await requireApiUser();
    return ok(await renewalService.list(user));
  } catch (error) {
    return handleRouteError(error);
  }
}
