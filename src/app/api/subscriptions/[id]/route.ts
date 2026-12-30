import { fail, ok } from "@/lib/api-response";
import { requireApiUser } from "@/server/auth/session";
import { handleRouteError } from "@/server/errors";
import { subscriptionService } from "@/server/services/subscription.service";
import { idParamSchema } from "@/server/validators/common";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireApiUser();
    const parsed = idParamSchema.safeParse(await params);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid plan sale id", 400);
    await subscriptionService.remove(user, parsed.data.id);
    return ok({ deleted: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
