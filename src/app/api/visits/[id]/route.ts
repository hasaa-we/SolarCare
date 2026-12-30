import { fail, ok } from "@/lib/api-response";
import { requireApiUser } from "@/server/auth/session";
import { handleRouteError } from "@/server/errors";
import { visitService } from "@/server/services/visit.service";
import { idParamSchema } from "@/server/validators/common";
import { assignVisitSchema } from "@/server/validators/visit";

type Context = { params: Promise<{ id: string }> };

// GET /api/visits/:id (in Next.js 16, "params" is a Promise)
export async function GET(_request: Request, { params }: Context) {
  try {
    const user = await requireApiUser();

    const parsed = idParamSchema.safeParse(await params);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid visit id", 400);

    return ok(await visitService.get(user, parsed.data.id));
  } catch (error) {
    return handleRouteError(error);
  }
}

// PATCH /api/visits/:id: the owner assigns a technician
export async function PATCH(request: Request, { params }: Context) {
  try {
    const user = await requireApiUser();

    const id = idParamSchema.safeParse(await params);
    if (!id.success) return fail("VALIDATION_ERROR", "Invalid visit id", 400);

    const body = await request.json().catch(() => null);
    const parsed = assignVisitSchema.safeParse(body);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid input", 400);
    }

    return ok(parsed.data.technicianId === null
      ? await visitService.unassign(user, id.data.id)
      : await visitService.assign(user, id.data.id, parsed.data.technicianId));
  } catch (error) {
    return handleRouteError(error);
  }
}
