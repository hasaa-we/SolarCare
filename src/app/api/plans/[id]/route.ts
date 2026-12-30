import { fail, ok } from "@/lib/api-response";
import { requireApiUser } from "@/server/auth/session";
import { handleRouteError } from "@/server/errors";
import { planService } from "@/server/services/plan.service";
import { idParamSchema } from "@/server/validators/common";
import { planSchema } from "@/server/validators/plan";

type Context = { params: Promise<{ id: string }> };
export async function PATCH(request: Request, { params }: Context) {
  try {
    const user = await requireApiUser();
    const id = idParamSchema.safeParse(await params);
    if (!id.success) return fail("VALIDATION_ERROR", "Invalid plan id", 400);
    const input = planSchema.safeParse(await request.json().catch(() => null));
    if (!input.success) return fail("VALIDATION_ERROR", input.error.issues[0]?.message ?? "Invalid input", 400);
    return ok(await planService.update(user, id.data.id, input.data));
  } catch (error) { return handleRouteError(error); }
}
export async function DELETE(_request: Request, { params }: Context) {
  try {
    const user = await requireApiUser();
    const id = idParamSchema.safeParse(await params);
    if (!id.success) return fail("VALIDATION_ERROR", "Invalid plan id", 400);
    await planService.delete(user, id.data.id);
    return ok({ deleted: true });
  } catch (error) { return handleRouteError(error); }
}
