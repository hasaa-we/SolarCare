import { fail, ok } from "@/lib/api-response";
import { requireApiUser } from "@/server/auth/session";
import { handleRouteError } from "@/server/errors";
import { reportService } from "@/server/services/report.service";
import { idParamSchema } from "@/server/validators/common";

// POST /api/reports/:id/revoke: switch a report link off
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireApiUser();

    const parsed = idParamSchema.safeParse(await params);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid report id", 400);

    return ok(await reportService.revoke(user, parsed.data.id));
  } catch (error) {
    return handleRouteError(error);
  }
}
