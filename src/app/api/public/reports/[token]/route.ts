import { fail } from "@/lib/api-response";
import { handleRouteError } from "@/server/errors";
import { reportService } from "@/server/services/report.service";
import { tokenParamSchema } from "@/server/validators/report";

// PUBLIC route: NO sign-in. The unguessable token in the URL is the only permission.
// Do not add requireApiUser here, and do not return anything internal (ids, businessId).
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    const parsed = tokenParamSchema.safeParse(await params);
    if (!parsed.success) return fail("NOT_FOUND", "This link is no longer valid", 404);

    const report = await reportService.getPublic(parsed.data.token);
    // Never cache a report: a revoked link must stop working immediately
    return Response.json({ data: report }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleRouteError(error);
  }
}
