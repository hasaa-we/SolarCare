import { fail, ok } from "@/lib/api-response";
import { requireApiUser } from "@/server/auth/session";
import { handleRouteError } from "@/server/errors";
import { reportService } from "@/server/services/report.service";
import { idParamSchema } from "@/server/validators/common";

type Context = { params: Promise<{ id: string }> };

// GET /api/visits/:id/report: the owner's list of report links for this visit
export async function GET(_request: Request, { params }: Context) {
  try {
    const user = await requireApiUser();

    const parsed = idParamSchema.safeParse(await params);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid visit id", 400);

    return ok(await reportService.list(user, parsed.data.id));
  } catch (error) {
    return handleRouteError(error);
  }
}

// POST /api/visits/:id/report: create a new report link (the visit must be completed)
export async function POST(_request: Request, { params }: Context) {
  try {
    const user = await requireApiUser();

    const parsed = idParamSchema.safeParse(await params);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid visit id", 400);

    return ok(await reportService.generate(user, parsed.data.id), 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
