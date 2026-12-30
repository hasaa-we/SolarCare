import { fail, ok } from "@/lib/api-response";
import { requireApiUser } from "@/server/auth/session";
import { handleRouteError } from "@/server/errors";
import { customerService } from "@/server/services/customer.service";
import { idParamSchema } from "@/server/validators/common";
import { customerSchema } from "@/server/validators/customer";

// GET /api/customers/:id (in Next.js 16, "params" is a Promise)
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireApiUser();

    const parsed = idParamSchema.safeParse(await params);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid customer id", 400);

    return ok(await customerService.get(user, parsed.data.id));
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireApiUser();
    const id = idParamSchema.safeParse(await params);
    if (!id.success) return fail("VALIDATION_ERROR", "Invalid customer id", 400);
    const parsed = customerSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid input", 400);
    return ok(await customerService.update(user, id.data.id, parsed.data));
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireApiUser();
    const id = idParamSchema.safeParse(await params);
    if (!id.success) return fail("VALIDATION_ERROR", "Invalid customer id", 400);
    await customerService.delete(user, id.data.id);
    return ok({ deleted: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
