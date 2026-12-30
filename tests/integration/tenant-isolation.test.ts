import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { GET as listCustomers } from "@/app/api/customers/route";
import { GET as getCustomer } from "@/app/api/customers/[id]/route";
import { GET as listSystems, POST as createSystem } from "@/app/api/systems/route";
import { GET as listPlans, POST as createPlan } from "@/app/api/plans/route";
import { GET as listSubscriptions, POST as sellPlan } from "@/app/api/subscriptions/route";
import { GET as listVisits } from "@/app/api/visits/route";
import { GET as getVisit, PATCH as assignVisit } from "@/app/api/visits/[id]/route";
import { POST as startVisit } from "@/app/api/visits/[id]/start/route";
import { POST as completeVisit } from "@/app/api/visits/[id]/complete/route";
import { GET as listPhotos, POST as uploadPhoto } from "@/app/api/visits/[id]/photos/route";
import { GET as getPhoto } from "@/app/api/photos/[id]/route";
import { GET as listReports, POST as createReport } from "@/app/api/visits/[id]/report/route";
import { POST as revokeReport } from "@/app/api/reports/[id]/revoke/route";
import { GET as getDashboard } from "@/app/api/dashboard/route";
import { GET as listRenewals } from "@/app/api/renewals/route";
import { CHECKLIST_ITEM_KEYS } from "@/lib/checklist";
import { mcpService } from "@/server/services/mcp.service";
import { mcpSearchSchema } from "@/server/validators/mcp";
import type { AuthUser } from "@/server/auth/session";
import {
  createCompany,
  createUser,
  deleteCompany,
  get,
  read,
  seedCompanyData,
  send,
  signInAs,
  withParams,
  type TestCompany,
} from "./helpers";

// THE MUST-HAVE TEST: company A, signed in, tries company B's ids through the real API.
// Every answer must be "not found" (or an empty list), never B's data.

type Seeded = Awaited<ReturnType<typeof seedCompanyData>>;
let a: TestCompany;
let b: TestCompany;
let dataA: Seeded;
let dataB: Seeded;
let otherTechnicianOfA: AuthUser;

beforeAll(async () => {
  a = await createCompany("a");
  b = await createCompany("b");
  dataA = await seedCompanyData(a);
  dataB = await seedCompanyData(b);
  otherTechnicianOfA = await createUser(a.businessId, "TECHNICIAN", "a-tech-2");
});

afterAll(async () => {
  await deleteCompany(a.businessId);
  await deleteCompany(b.businessId);
});

async function expectNotFound(response: Response) {
  expect(response.status).toBe(404);
  expect((await read(response)).error?.code).toBe("NOT_FOUND");
}

const completion = {
  results: CHECKLIST_ITEM_KEYS.map((itemKey) => ({ itemKey, status: "OK" })),
  summary: "Isolation test",
};

describe("read-only MCP uses the same tenant and technician boundaries", () => {
  it("can read its own records, but foreign record IDs are always 404", async () => {
    const cases = [
      ["customers", "customerId"], ["systems", "systemId"], ["plans", "planId"],
      ["subscriptions", "subscriptionId"], ["visits", "assignedVisitId"], ["reports", "reportId"],
    ] as const;
    for (const [entity, field] of cases) {
      const own = await mcpService.get(a.owner, entity, dataA[field]);
      expect(own).toMatchObject({ record: { id: dataA[field] } });
      await expect(mcpService.get(a.owner, entity, dataB[field])).rejects.toMatchObject({ status: 404 });
      const results = await mcpService.search(a.owner, mcpSearchSchema.parse({ entity, pageSize: 25 }));
      expect(JSON.stringify(results.results)).not.toContain(dataB[field]);
    }
    await expect(mcpService.get(a.owner, "technicians", b.technician.id)).rejects.toMatchObject({ status: 404 });
  });
  it("does not leak private auth, report-token or storage fields", async () => {
    for (const entity of ["customers", "reports", "technicians"] as const) {
      const results = await mcpService.search(a.owner, mcpSearchSchema.parse({ entity }));
      const json = JSON.stringify(results);
      for (const secret of ["tokenHash", "storageKey", "password", "session", "accessToken", "refreshToken", "businessId"]) {
        expect(json).not.toContain(`"${secret}"`);
      }
    }
  });
  it("limits a technician to assigned visits and does not expose sale prices", async () => {
    const own = await mcpService.get(a.technician, "visits", dataA.assignedVisitId);
    expect(own).toMatchObject({ record: { id: dataA.assignedVisitId } });
    expect(JSON.stringify(own)).not.toContain("priceSnapshot");
    await expect(mcpService.get(otherTechnicianOfA, "visits", dataA.assignedVisitId)).rejects.toMatchObject({ status: 404 });
    await expect(mcpService.get(a.technician, "visits", dataB.assignedVisitId)).rejects.toMatchObject({ status: 404 });
    await expect(mcpService.get(a.technician, "customers", dataA.customerId)).rejects.toMatchObject({ status: 403 });
  });
});

describe("control: a company can use its OWN data (so the 404s below mean something)", () => {
  it("company A reads its own customer, visit and dashboard", async () => {
    signInAs(a.owner);

    const customer = await getCustomer(get("/"), withParams({ id: dataA.customerId }));
    expect(customer.status).toBe(200);

    const visit = await getVisit(get("/"), withParams({ id: dataA.assignedVisitId }));
    expect(visit.status).toBe(200);

    const list = await read<{ id: string }[]>(await listCustomers());
    expect(list.data?.map((c) => c.id)).toContain(dataA.customerId);
  });
});

describe("company A cannot reach company B's data (owner)", () => {
  it("customers: B's customer is not in A's list and cannot be opened", async () => {
    signInAs(a.owner);

    const list = await read<{ id: string }[]>(await listCustomers());
    expect(list.data?.map((c) => c.id)).not.toContain(dataB.customerId);

    await expectNotFound(await getCustomer(get("/"), withParams({ id: dataB.customerId })));
  });

  it("systems: B's systems are invisible, and A cannot create one for B's customer", async () => {
    signInAs(a.owner);

    const all = await read<{ id: string }[]>(await listSystems(get("/api/systems")));
    expect(all.data?.map((s) => s.id)).not.toContain(dataB.systemId);

    const byCustomer = await read<unknown[]>(await listSystems(get(`/api/systems?customerId=${dataB.customerId}`)));
    expect(byCustomer.data).toEqual([]);

    const created = await createSystem(
      send("/api/systems", "POST", { customerId: dataB.customerId, installedAt: "2026-01-01", inverterCount: 1, batteryCount: 0 }),
    );
    await expectNotFound(created);
  });

  it("plans: B's plan is not in A's list", async () => {
    signInAs(a.owner);
    const list = await read<{ id: string }[]>(await listPlans());
    expect(list.data?.map((p) => p.id)).not.toContain(dataB.planId);
  });

  it("subscriptions: A cannot sell B's plan, or sell to B's system, or mix them", async () => {
    signInAs(a.owner);
    const attempts = [
      { solarSystemId: dataB.systemId, planId: dataA.planId },
      { solarSystemId: dataA.systemId, planId: dataB.planId },
      { solarSystemId: dataB.systemId, planId: dataB.planId },
    ];
    for (const attempt of attempts) {
      await expectNotFound(await sellPlan(send("/api/subscriptions", "POST", { ...attempt, startDate: "2030-01-01" })));
    }

    const list = await read<unknown[]>(await listSubscriptions(get(`/api/subscriptions?solarSystemId=${dataB.systemId}`)));
    expect(list.data).toEqual([]);
  });

  it("visits: B's visits are invisible; A cannot assign them, and cannot use B's technician", async () => {
    signInAs(a.owner);

    const list = await read<{ id: string }[]>(await listVisits(get("/api/visits")));
    const ids = list.data?.map((v) => v.id) ?? [];
    expect(ids).not.toContain(dataB.assignedVisitId);
    expect(ids).not.toContain(dataB.completedVisitId);

    await expectNotFound(await getVisit(get("/"), withParams({ id: dataB.assignedVisitId })));

    // A's technician on B's visit
    await expectNotFound(
      await assignVisit(send("/", "PATCH", { technicianId: a.technician.id }), withParams({ id: dataB.assignedVisitId })),
    );
    // B's technician on A's visit
    await expectNotFound(
      await assignVisit(send("/", "PATCH", { technicianId: b.technician.id }), withParams({ id: dataA.assignedVisitId })),
    );
  });

  it("photos: B's photo and photo list are not reachable", async () => {
    signInAs(a.owner);
    await expectNotFound(await getPhoto(get("/"), withParams({ id: dataB.photoId })));
    await expectNotFound(await listPhotos(get("/"), withParams({ id: dataB.completedVisitId })));
  });

  it("reports: A cannot create, list or revoke B's report links", async () => {
    signInAs(a.owner);
    await expectNotFound(await createReport(send("/", "POST"), withParams({ id: dataB.completedVisitId })));
    await expectNotFound(await listReports(get("/"), withParams({ id: dataB.completedVisitId })));
    await expectNotFound(await revokeReport(send("/", "POST"), withParams({ id: dataB.reportId })));
  });

  it("dashboard and renewals only count and list A's own data", async () => {
    signInAs(a.owner);

    const dashboard = await read<{ customers: number; systems: number }>(await getDashboard());
    expect(dashboard.data?.customers).toBe(1); // A has one customer; B's would make it 2
    expect(dashboard.data?.systems).toBe(1);

    const renewals = await read<{ solarSystemId: string }[]>(await listRenewals());
    expect(renewals.data?.map((r) => r.solarSystemId)).toEqual([dataA.systemId]);
  });
});

describe("a technician of company A cannot reach company B's visits either", () => {
  it("cannot start, complete or add photos to B's visits", async () => {
    signInAs(a.technician);

    await expectNotFound(await startVisit(send("/", "POST"), withParams({ id: dataB.assignedVisitId })));
    await expectNotFound(await completeVisit(send("/", "POST", completion), withParams({ id: dataB.assignedVisitId })));

    const form = new FormData();
    form.append("file", new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], "a.jpg", { type: "image/jpeg" }));
    await expectNotFound(
      await uploadPhoto(new Request("http://localhost/", { method: "POST", body: form }), withParams({ id: dataB.assignedVisitId })),
    );
  });

  it("cannot see B's visits in the list", async () => {
    signInAs(a.technician);
    const list = await read<{ id: string }[]>(await listVisits(get("/api/visits")));
    const ids = list.data?.map((v) => v.id) ?? [];
    expect(ids).toContain(dataA.assignedVisitId);
    expect(ids).not.toContain(dataB.assignedVisitId);
  });
});

describe("inside company A, a technician only reaches their OWN visits", () => {
  it("another technician of the same company gets 404 for a visit that is not theirs", async () => {
    signInAs(otherTechnicianOfA);

    await expectNotFound(await getVisit(get("/"), withParams({ id: dataA.assignedVisitId })));
    await expectNotFound(await startVisit(send("/", "POST"), withParams({ id: dataA.assignedVisitId })));
    await expectNotFound(await getPhoto(get("/"), withParams({ id: dataA.photoId })));

    const list = await read<unknown[]>(await listVisits(get("/api/visits")));
    expect(list.data).toEqual([]);
  });
});

describe("roles: 403 when the role is wrong", () => {
  it("a technician cannot use owner endpoints", async () => {
    signInAs(a.technician);

    expect((await listCustomers()).status).toBe(403);
    expect((await listPlans()).status).toBe(403);
    expect(
      (await createPlan(send("/api/plans", "POST", { name: "Technician plan", price: 10, currency: "USD", intervalMonths: 3, durationMonths: 12 }))).status,
    ).toBe(403);
    expect(
      (await sellPlan(send("/api/subscriptions", "POST", { solarSystemId: dataA.systemId, planId: dataA.planId, startDate: "2030-01-01" }))).status,
    ).toBe(403);
    expect(
      (await assignVisit(send("/", "PATCH", { technicianId: a.technician.id }), withParams({ id: dataA.assignedVisitId }))).status,
    ).toBe(403);
    expect((await createReport(send("/", "POST"), withParams({ id: dataA.completedVisitId }))).status).toBe(403);
    expect((await getDashboard()).status).toBe(403);
  });

  it("the owner cannot do the technician's field work", async () => {
    signInAs(a.owner);

    expect((await startVisit(send("/", "POST"), withParams({ id: dataA.assignedVisitId }))).status).toBe(403);
    expect((await completeVisit(send("/", "POST", completion), withParams({ id: dataA.assignedVisitId }))).status).toBe(403);
  });
});
