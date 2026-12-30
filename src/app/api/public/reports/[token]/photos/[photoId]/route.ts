import { fail } from "@/lib/api-response";
import { handleRouteError } from "@/server/errors";
import { reportService } from "@/server/services/report.service";
import { idParamSchema } from "@/server/validators/common";
import { tokenParamSchema } from "@/server/validators/report";

// PUBLIC route: NO sign-in. A photo is served only when the report link in the URL is still
// valid (not expired, not revoked) and the photo belongs to that report's visit.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string; photoId: string }> },
) {
  try {
    const { token, photoId } = await params;
    const t = tokenParamSchema.safeParse({ token });
    const p = idParamSchema.safeParse({ id: photoId });
    if (!t.success || !p.success) return fail("NOT_FOUND", "This link is no longer valid", 404);

    const { bytes, contentType } = await reportService.getPublicPhoto(t.data.token, p.data.id);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "no-store", // a revoked link must stop working immediately
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
