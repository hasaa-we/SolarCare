import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthUser } from "@/server/auth/session";

vi.mock("server-only", () => ({}));
vi.mock("@/server/repositories/mcp.repository", () => ({ mcpRepo: {
  findActor: vi.fn(), search: vi.fn(), get: vi.fn(),
} }));
vi.mock("@/server/services/dashboard.service", () => ({ dashboardService: { get: vi.fn() } }));
vi.mock("@/server/services/renewal.service", () => ({ renewalService: { list: vi.fn() } }));
import { mcpRepo } from "@/server/repositories/mcp.repository";
import { mcpService } from "@/server/services/mcp.service";
import { mcpFetchSchema, mcpSearchSchema } from "@/server/validators/mcp";

const owner: AuthUser = { id: "owner", name: "Owner", email: "owner@example.test", businessId: "company-a", role: "OWNER" };
const tech: AuthUser = { ...owner, id: "tech", role: "TECHNICIAN" };
beforeEach(() => vi.resetAllMocks());

describe("MCP access follows live SolarCare membership", () => {
  it("rejects missing subjects and workspace claims before querying records", async () => {
    await expect(mcpService.resolveActor({})).rejects.toMatchObject({ status: 401 });
    await expect(mcpService.resolveActor({ sub: "tech" })).rejects.toMatchObject({ status: 401 });
    expect(mcpRepo.findActor).not.toHaveBeenCalled();
  });
  it("rejects a removed user or a token bound to a different workspace", async () => {
    vi.mocked(mcpRepo.findActor).mockResolvedValue({ ...tech, businessId: null });
    await expect(mcpService.resolveActor({ sub: tech.id, solarcare_business_id: owner.businessId })).rejects.toMatchObject({ status: 401 });
    vi.mocked(mcpRepo.findActor).mockResolvedValue({ ...tech, businessId: "company-b" });
    await expect(mcpService.resolveActor({ sub: tech.id, solarcare_business_id: owner.businessId })).rejects.toMatchObject({ status: 401 });
  });
  it("uses the current role rather than a stale token's privileges", async () => {
    vi.mocked(mcpRepo.findActor).mockResolvedValue(tech);
    expect(await mcpService.resolveActor({ sub: tech.id, solarcare_business_id: tech.businessId })).toMatchObject({ role: "TECHNICIAN" });
  });
  it.each(["customers", "systems", "plans", "subscriptions", "reports", "technicians"] as const)("blocks technician access to %s", async (entity) => {
    await expect(mcpService.search(tech, mcpSearchSchema.parse({ entity }))).rejects.toMatchObject({ status: 403 });
    await expect(mcpService.get(tech, entity, "any-id")).rejects.toMatchObject({ status: 403 });
    expect(mcpRepo.search).not.toHaveBeenCalled();
    expect(mcpRepo.get).not.toHaveBeenCalled();
  });
  it("always passes the technician's own ID and server-owned workspace to visit queries", async () => {
    vi.mocked(mcpRepo.search).mockResolvedValue([]);
    const input = mcpSearchSchema.parse({ entity: "visits" });
    await mcpService.search(tech, input);
    expect(mcpRepo.search).toHaveBeenCalledWith(tech.businessId, input, tech.id);
    await expect(mcpService.search(tech, { ...input, technicianId: "other-tech" })).rejects.toMatchObject({ status: 404 });
  });
  it("uses 404 for unavailable IDs and passes tenant and assignment scope to detail reads", async () => {
    vi.mocked(mcpRepo.get).mockResolvedValue(null);
    await expect(mcpService.get(tech, "visits", "foreign-visit")).rejects.toMatchObject({ status: 404 });
    expect(mcpRepo.get).toHaveBeenCalledWith(tech.businessId, "visits", "foreign-visit", tech.id);
  });
  it("keeps search output bounded and tells ChatGPT how to get the next page", async () => {
    vi.mocked(mcpRepo.search).mockResolvedValue([
      { id: "a", name: "A", email: "a@example.test" }, { id: "b", name: "B", email: "b@example.test" },
    ]);
    const result = await mcpService.search(owner, mcpSearchSchema.parse({ entity: "technicians", pageSize: 1 }));
    expect(result).toMatchObject({ results: [{ id: "a" }], hasMore: true, nextPage: 2 });
    expect(result.results).toHaveLength(1);
  });
});

describe("MCP schemas accept filters, never tenant identity or arbitrary queries", () => {
  it("rejects business IDs, arbitrary SQL, huge pages, and reversed dates", () => {
    for (const extra of [{ businessId: "company-b" }, { sql: "select *" }, { pageSize: 1000 }, { page: -1 }, { from: "2026-12-01", to: "2026-11-01" }]) {
      expect(mcpSearchSchema.safeParse({ entity: "visits", ...extra }).success).toBe(false);
    }
    expect(mcpFetchSchema.safeParse({ entity: "reports", id: "r", businessId: "b" }).success).toBe(false);
    expect(mcpSearchSchema.safeParse({ entity: "visits", from: "2026-02-30" }).success).toBe(false);
  });
});
