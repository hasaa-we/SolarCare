import "server-only";
import type { AuthUser } from "@/server/auth/session";
import { assertOwner } from "@/server/auth/permissions";
import { AppError } from "@/server/errors";
import { mcpRepo } from "@/server/repositories/mcp.repository";
import { dashboardService } from "@/server/services/dashboard.service";
import { renewalService } from "@/server/services/renewal.service";
import type { McpEntity, McpSearch } from "@/server/validators/mcp";

const calendarDates = new Set(["installedAt", "dueDate", "startDate", "endDate"]);

// Only explicitly selected repository fields reach this conversion. Calendar dates,
// timestamps, and Decimal prices retain the same conventions as the REST API.
function jsonValue(value: unknown, key = ""): unknown {
  if (value instanceof Date) return calendarDates.has(key) ? value.toISOString().slice(0, 10) : value.toISOString();
  if ((key === "price" || key === "priceSnapshot") && value != null) return Number(String(value));
  if (Array.isArray(value)) return value.map((item) => jsonValue(item));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, jsonValue(item, name)]));
  }
  return value;
}

function assertEntityAccess(user: AuthUser, entity: McpEntity) {
  if (user.role === "TECHNICIAN" && entity === "visits") return;
  assertOwner(user);
}

function pageOf<T>(rows: T[], page: number, pageSize: number) {
  const hasMore = rows.length > pageSize;
  return { results: rows.slice(0, pageSize), page, pageSize, hasMore,
    nextPage: hasMore && page < 1000 ? page + 1 : null, refineSearch: hasMore && page === 1000 };
}

export const mcpService = {
  async resolveActor(claims: { sub?: unknown; solarcare_business_id?: unknown }): Promise<AuthUser> {
    if (typeof claims.sub !== "string" || typeof claims.solarcare_business_id !== "string") {
      throw new AppError("UNAUTHENTICATED", "Reconnect SolarCare to continue.", 401);
    }
    // Re-read membership and role: removing a technician cuts off MCP access too.
    const user = await mcpRepo.findActor(claims.sub);
    if (!user?.businessId || user.businessId !== claims.solarcare_business_id || !["OWNER", "TECHNICIAN"].includes(user.role)) {
      throw new AppError("UNAUTHENTICATED", "Your SolarCare workspace access has changed. Reconnect to continue.", 401);
    }
    return { id: user.id, name: user.name, email: user.email, role: user.role, businessId: user.businessId };
  },

  async search(user: AuthUser, input: McpSearch) {
    assertEntityAccess(user, input.entity);
    if (user.role === "TECHNICIAN" && input.technicianId && input.technicianId !== user.id) {
      throw new AppError("NOT_FOUND", "No matching records.", 404);
    }
    const rows = await mcpRepo.search(user.businessId, input, user.role === "TECHNICIAN" ? user.id : undefined);
    return { entity: input.entity, ...pageOf(rows.map((row) => jsonValue(row)), input.page, input.pageSize) };
  },

  async get(user: AuthUser, entity: McpEntity, id: string) {
    assertEntityAccess(user, entity);
    const row = await mcpRepo.get(user.businessId, entity, id, user.role === "TECHNICIAN" ? user.id : undefined);
    if (!row) throw new AppError("NOT_FOUND", "Record not found.", 404);
    return { entity, record: jsonValue(row) };
  },

  overview: (user: AuthUser) => dashboardService.get(user),

  async renewals(user: AuthUser, page: number, pageSize: number) {
    assertOwner(user);
    const rows = await renewalService.list(user);
    return pageOf(rows.slice((page - 1) * pageSize, page * pageSize + 1), page, pageSize);
  },
};
