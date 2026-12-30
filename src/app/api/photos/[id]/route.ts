import { fail, ok } from "@/lib/api-response";
import { requireApiUser } from "@/server/auth/session";
import { handleRouteError } from "@/server/errors";
import { photoService } from "@/server/services/photo.service";
import { idParamSchema } from "@/server/validators/common";

// GET /api/photos/:id: the picture itself, for signed-in users who may see it.
// Photos are private in storage; this route is the only way to read them.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireApiUser();

    const parsed = idParamSchema.safeParse(await params);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid photo id", 400);

    const { bytes, contentType } = await photoService.getFile(user, parsed.data.id);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, no-store", // a replaced photo must show immediately
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireApiUser();
    const parsed = idParamSchema.safeParse(await params);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid photo id", 400);
    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) return fail("VALIDATION_ERROR", "Choose a replacement photo", 400);
    return ok(await photoService.replace(user, parsed.data.id, file));
  } catch (error) { return handleRouteError(error); }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireApiUser();
    const parsed = idParamSchema.safeParse(await params);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid photo id", 400);
    await photoService.remove(user, parsed.data.id);
    return ok({ deleted: true });
  } catch (error) { return handleRouteError(error); }
}
