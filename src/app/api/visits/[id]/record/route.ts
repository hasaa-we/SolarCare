import { fail, ok } from "@/lib/api-response";
import { requireApiUser } from "@/server/auth/session";
import { handleRouteError } from "@/server/errors";
import { visitService } from "@/server/services/visit.service";
import { idParamSchema } from "@/server/validators/common";
import { completeVisitSchema } from "@/server/validators/visit";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const user = await requireApiUser();
    const id = idParamSchema.safeParse(await params);
    if (!id.success) return fail("VALIDATION_ERROR", "Invalid visit id", 400);
    return ok(await visitService.getRecord(user, id.data.id));
  } catch (error) { return handleRouteError(error); }
}

export async function PATCH(request: Request, { params }: Context) {
  try {
    const user = await requireApiUser();
    const id = idParamSchema.safeParse(await params);
    if (!id.success) return fail("VALIDATION_ERROR", "Invalid visit id", 400);
    const input = completeVisitSchema.safeParse(await request.json().catch(() => null));
    if (!input.success) return fail("VALIDATION_ERROR", input.error.issues[0]?.message ?? "Invalid visit record", 400);
    return ok(await visitService.updateRecord(user, id.data.id, input.data));
  } catch (error) { return handleRouteError(error); }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const user = await requireApiUser();
    const id = idParamSchema.safeParse(await params);
    if (!id.success) return fail("VALIDATION_ERROR", "Invalid visit id", 400);
    await visitService.deleteRecord(user, id.data.id);
    return ok({ deleted: true });
  } catch (error) { return handleRouteError(error); }
}
