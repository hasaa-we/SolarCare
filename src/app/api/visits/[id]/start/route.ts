import { fail, ok } from "@/lib/api-response";
import { requireApiUser } from "@/server/auth/session";
import { handleRouteError } from "@/server/errors";
import { visitService } from "@/server/services/visit.service";
import { idParamSchema } from "@/server/validators/common";

// POST /api/visits/:id/start: the assigned technician starts the visit
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireApiUser();

    const parsed = idParamSchema.safeParse(await params);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid visit id", 400);

    return ok(await visitService.start(user, parsed.data.id));
  } catch (error) {
    return handleRouteError(error);
  }
}
