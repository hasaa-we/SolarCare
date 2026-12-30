import { fail, ok } from "@/lib/api-response";
import { requireApiUser } from "@/server/auth/session";
import { handleRouteError } from "@/server/errors";
import { photoService } from "@/server/services/photo.service";
import { idParamSchema } from "@/server/validators/common";

type Context = { params: Promise<{ id: string }> };

// GET /api/visits/:id/photos: the photos of a visit (owner, or the visit's own technician)
export async function GET(_request: Request, { params }: Context) {
  try {
    const user = await requireApiUser();

    const parsed = idParamSchema.safeParse(await params);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid visit id", 400);

    return ok(await photoService.list(user, parsed.data.id));
  } catch (error) {
    return handleRouteError(error);
  }
}

// POST /api/visits/:id/photos: the assigned technician uploads ONE photo (multipart form, field "file")
export async function POST(request: Request, { params }: Context) {
  try {
    const user = await requireApiUser();

    const parsed = idParamSchema.safeParse(await params);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid visit id", 400);

    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) return fail("VALIDATION_ERROR", "Choose a photo to upload", 400);

    return ok(await photoService.upload(user, parsed.data.id, file), 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
