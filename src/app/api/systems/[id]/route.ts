import { fail, ok } from "@/lib/api-response";
import { requireApiUser } from "@/server/auth/session";
import { handleRouteError } from "@/server/errors";
import { systemService } from "@/server/services/system.service";
import { idParamSchema } from "@/server/validators/common";
import { systemSchema } from "@/server/validators/system";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireApiUser();
    const id = idParamSchema.safeParse(await params);
    if (!id.success) return fail("VALIDATION_ERROR", "Invalid system id", 400);
    const input = systemSchema.safeParse(await request.json().catch(() => null));
    if (!input.success) return fail("VALIDATION_ERROR", input.error.issues[0]?.message ?? "Invalid input", 400);
    return ok(await systemService.update(user, id.data.id, input.data));
  } catch (error) { return handleRouteError(error); }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireApiUser();
    const id = idParamSchema.safeParse(await params);
    if (!id.success) return fail("VALIDATION_ERROR", "Invalid system id", 400);
    await systemService.delete(user, id.data.id);
    return ok({ deleted: true });
  } catch (error) { return handleRouteError(error); }
}
