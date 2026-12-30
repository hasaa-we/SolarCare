import { fail, ok } from "@/lib/api-response";
import { requireApiUser } from "@/server/auth/session";
import { handleRouteError } from "@/server/errors";
import { technicianService } from "@/server/services/technician.service";
import { createTechnicianSchema } from "@/server/validators/technician";

// GET /api/technicians: the owner's technicians
export async function GET() {
  try {
    const user = await requireApiUser();
    return ok(await technicianService.list(user));
  } catch (error) {
    return handleRouteError(error);
  }
}

// POST /api/technicians: the owner creates a technician account in their own business
export async function POST(request: Request) {
  try {
    const user = await requireApiUser();

    const body = await request.json().catch(() => null);
    const parsed = createTechnicianSchema.safeParse(body);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid input", 400);
    }

    return ok(await technicianService.create(user, parsed.data), 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
