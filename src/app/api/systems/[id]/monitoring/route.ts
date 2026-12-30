import { fail, ok } from "@/lib/api-response";
import { assertOwner } from "@/server/auth/permissions";
import { requireApiUser } from "@/server/auth/session";
import { handleRouteError } from "@/server/errors";
import { connectionStatus, disconnectSystem, pairSystem } from "@/server/repositories/monitoring.repository";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    return ok(await connectionStatus(await requireApiUser(), (await params).id));
  } catch (error) { return handleRouteError(error); }
}

export async function POST(request: Request, { params }: Context) {
  try {
    if (request.headers.get("X-SolarCare-Setup") !== "1") return fail("FORBIDDEN", "Open system monitoring to pair.", 403);
    const data = await pairSystem(await requireApiUser(), (await params).id);
    return Response.json({ data }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) { return handleRouteError(error); }
}

export async function DELETE(request: Request, { params }: Context) {
  try {
    if (request.headers.get("X-SolarCare-Setup") !== "1") return fail("FORBIDDEN", "Open system monitoring to disconnect.", 403);
    const user = await requireApiUser();
    assertOwner(user);
    await disconnectSystem(user.businessId, (await params).id);
    return ok({ connected: false });
  } catch (error) { return handleRouteError(error); }
}
