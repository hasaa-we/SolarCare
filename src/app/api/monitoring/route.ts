import { ok } from "@/lib/api-response";
import { assertOwner } from "@/server/auth/permissions";
import { requireApiUser } from "@/server/auth/session";
import { handleRouteError } from "@/server/errors";
import { listMonitoredSystems } from "@/server/repositories/monitoring.repository";

export async function GET() {
  try {
    const user = await requireApiUser();
    assertOwner(user);
    return ok(await listMonitoredSystems(user.businessId));
  } catch (error) { return handleRouteError(error); }
}
