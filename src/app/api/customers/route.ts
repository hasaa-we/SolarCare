import { fail, ok } from "@/lib/api-response";
import { requireApiUser } from "@/server/auth/session";
import { handleRouteError } from "@/server/errors";
import { customerService } from "@/server/services/customer.service";
import { customerSchema } from "@/server/validators/customer";

// GET /api/customers: the signed-in owner's customers
export async function GET() {
  try {
    const user = await requireApiUser();
    return ok(await customerService.list(user));
  } catch (error) {
    return handleRouteError(error);
  }
}

// POST /api/customers: create a customer in the signed-in owner's business
export async function POST(request: Request) {
  try {
    const user = await requireApiUser();

    const body = await request.json().catch(() => null);
    const parsed = customerSchema.safeParse(body);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid input", 400);
    }

    return ok(await customerService.create(user, parsed.data), 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
