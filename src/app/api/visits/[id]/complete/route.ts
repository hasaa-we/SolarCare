import { fail, ok } from "@/lib/api-response";
import { requireApiUser } from "@/server/auth/session";
import { handleRouteError } from "@/server/errors";
import { visitService } from "@/server/services/visit.service";
import { idParamSchema } from "@/server/validators/common";
import { completeVisitSchema } from "@/server/validators/visit";

// POST /api/visits/:id/complete: saves the checklist, notes and findings AND completes the visit
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireApiUser();

    const id = idParamSchema.safeParse(await params);
    if (!id.success) return fail("VALIDATION_ERROR", "Invalid visit id", 400);

    const body = await request.json().catch(() => null);
    const parsed = completeVisitSchema.safeParse(body);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid input", 400);
    }

    return ok(await visitService.complete(user, id.data.id, parsed.data));
  } catch (error) {
    return handleRouteError(error);
  }
}
