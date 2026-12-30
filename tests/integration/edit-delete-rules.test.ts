import { randomUUID } from "node:crypto";
import { rm } from "node:fs/promises";
import { resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PATCH as updateCustomer, DELETE as deleteCustomer } from "@/app/api/customers/[id]/route";
import { PATCH as updatePlan, DELETE as deletePlan } from "@/app/api/plans/[id]/route";
import { DELETE as deleteSystem } from "@/app/api/systems/[id]/route";
import { DELETE as deleteSubscription } from "@/app/api/subscriptions/[id]/route";
import { PATCH as updateTechnician, DELETE as deleteTechnician } from "@/app/api/technicians/[id]/route";
import { PATCH as patchVisit } from "@/app/api/visits/[id]/route";
import { GET as getRecord, PATCH as updateRecord, DELETE as deleteRecord } from "@/app/api/visits/[id]/record/route";
import { POST as uploadPhoto } from "@/app/api/visits/[id]/photos/route";
import { PUT as replacePhoto, DELETE as deletePhoto } from "@/app/api/photos/[id]/route";
import { CHECKLIST_ITEM_KEYS } from "@/lib/checklist";
import { prisma } from "@/server/db/prisma";
import { createCompany, createUser, dayFromToday, deleteCompany, get, read, signInAs, withParams, type TestCompany } from "./helpers";

// The rules of the edit and delete endpoints, against the real database: what may be deleted, what must be
// refused, and that a refused delete leaves everything exactly as it was.

let company: TestCompany;
const businessId = () => company.businessId;

const request = (method: "PATCH" | "PUT" | "DELETE", body?: unknown) =>
  new Request("http://localhost/", {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
const photoForm = (byte = 1) => {
  const form = new FormData();
  form.append("file", new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, byte])], "a.jpg", { type: "image/jpeg" }));
  return form;
};
const formRequest = (method: "POST" | "PUT") => new Request("http://localhost/", { method, body: photoForm() });

// ---- builders (created directly in the database) ----
const makeCustomer = (name: string) => prisma.customer.create({ data: { businessId: businessId(), name, phone: "03 111 111" } });
const makeSystem = (customerId: string) =>
  prisma.solarSystem.create({ data: { businessId: businessId(), customerId, installedAt: dayFromToday(-100) } });
const makePlan = (name: string) =>
  prisma.maintenancePlan.create({
    data: { businessId: businessId(), name, price: 120, currency: "USD", intervalMonths: 3, durationMonths: 12 },
  });
const makeSubscription = (solarSystemId: string, planId: string) =>
  prisma.subscription.create({
    data: {
      businessId: businessId(),
      solarSystemId,
      planId,
      startDate: dayFromToday(-90),
      endDate: dayFromToday(275),
      priceSnapshot: 120,
      currency: "USD",
    },
  });
type VisitStatus = "SCHEDULED" | "ASSIGNED" | "IN_PROGRESS" | "COMPLETED";
const makeVisit = (subscriptionId: string, sequenceNumber: number, status: VisitStatus, technicianId: string | null = null) =>
  prisma.maintenanceVisit.create({
    data: {
      businessId: businessId(),
      subscriptionId,
      sequenceNumber,
      dueDate: dayFromToday(sequenceNumber * 10),
      status,
      technicianId,
      startedAt: status === "IN_PROGRESS" || status === "COMPLETED" ? dayFromToday(-1) : null,
      completedAt: status === "COMPLETED" ? dayFromToday(-1) : null,
      summary: status === "COMPLETED" ? "Done" : null,
    },
  });
// A subscription with its own system and plan, so each test is independent
async function makeSale() {
  const customer = await makeCustomer(`Sale customer ${randomUUID().slice(0, 6)}`);
  const system = await makeSystem(customer.id);
  const plan = await makePlan(`Sale plan ${randomUUID().slice(0, 6)}`);
  const subscription = await makeSubscription(system.id, plan.id);
  return { customer, system, plan, subscription };
}
const completion = (overrides: Record<string, unknown> = {}) => ({
  results: CHECKLIST_ITEM_KEYS.map((itemKey) => ({ itemKey, status: "OK" })),
  summary: "Edited findings",
  ...overrides,
});

beforeAll(async () => {
  company = await createCompany("rules2");
});

afterAll(async () => {
  await deleteCompany(company.businessId);
  // a technician who is removed but has history is kept with no workspace (businessId null): clean those test users up
  await prisma.user.deleteMany({ where: { businessId: null, email: { endsWith: "@isolation.test" } } });
  // photos written by these tests live in the local folder (see tests/integration/setup.ts)
  await rm(resolve(process.cwd(), ".local-photos", company.businessId), { recursive: true, force: true });
});

describe("customers", () => {
  it("edits a customer", async () => {
    const customer = await makeCustomer("Before");
    signInAs(company.owner);
    const response = await updateCustomer(request("PATCH", { name: "After", phone: "03 999 999" }), withParams({ id: customer.id }));
    expect(response.status).toBe(200);
    expect((await read<{ name: string }>(response)).data?.name).toBe("After");
  });

  it("deletes a customer with no systems, and refuses one that has systems", async () => {
    const empty = await makeCustomer("No systems");
    const busy = await makeCustomer("Has a system");
    await makeSystem(busy.id);

    signInAs(company.owner);
    expect((await deleteCustomer(request("DELETE"), withParams({ id: empty.id }))).status).toBe(200);
    expect(await prisma.customer.count({ where: { id: empty.id } })).toBe(0);

    expect((await deleteCustomer(request("DELETE"), withParams({ id: busy.id }))).status).toBe(409);
    expect(await prisma.customer.count({ where: { id: busy.id } })).toBe(1);
  });
});

describe("plans", () => {
  it("refuses to delete a plan that was sold, and an edit never changes the price already sold", async () => {
    const sale = await makeSale();
    signInAs(company.owner);

    expect((await deletePlan(request("DELETE"), withParams({ id: sale.plan.id }))).status).toBe(409);
    expect(await prisma.maintenancePlan.count({ where: { id: sale.plan.id } })).toBe(1);

    const edit = await updatePlan(
      request("PATCH", { name: "New price", price: 999, currency: "USD", intervalMonths: 3, durationMonths: 12 }),
      withParams({ id: sale.plan.id }),
    );
    expect(edit.status).toBe(200);
    const subscription = await prisma.subscription.findUniqueOrThrow({ where: { id: sale.subscription.id } });
    expect(subscription.priceSnapshot.toNumber()).toBe(120);
  });

  it("deletes a plan that was never sold", async () => {
    const plan = await makePlan("Never sold");
    signInAs(company.owner);
    expect((await deletePlan(request("DELETE"), withParams({ id: plan.id }))).status).toBe(200);
    expect(await prisma.maintenancePlan.count({ where: { id: plan.id } })).toBe(0);
  });
});

describe("systems", () => {
  it("refuses to delete a system that has a plan, and deletes one that has none", async () => {
    const sale = await makeSale();
    const customer = await makeCustomer("Free system owner");
    const free = await makeSystem(customer.id);

    signInAs(company.owner);
    expect((await deleteSystem(request("DELETE"), withParams({ id: sale.system.id }))).status).toBe(409);
    expect(await prisma.solarSystem.count({ where: { id: sale.system.id } })).toBe(1);

    expect((await deleteSystem(request("DELETE"), withParams({ id: free.id }))).status).toBe(200);
    expect(await prisma.solarSystem.count({ where: { id: free.id } })).toBe(0);
  });
});

describe("removing a sold plan (subscription)", () => {
  it("removes a sale whose visits were never touched, together with its visits", async () => {
    const sale = await makeSale();
    await makeVisit(sale.subscription.id, 1, "SCHEDULED");
    await makeVisit(sale.subscription.id, 2, "SCHEDULED");

    signInAs(company.owner);
    expect((await deleteSubscription(request("DELETE"), withParams({ id: sale.subscription.id }))).status).toBe(200);
    expect(await prisma.subscription.count({ where: { id: sale.subscription.id } })).toBe(0);
    expect(await prisma.maintenanceVisit.count({ where: { subscriptionId: sale.subscription.id } })).toBe(0);
  });

  it("refuses when a visit has a technician, and then changes NOTHING", async () => {
    const sale = await makeSale();
    await makeVisit(sale.subscription.id, 1, "SCHEDULED");
    await makeVisit(sale.subscription.id, 2, "ASSIGNED", company.technician.id);

    signInAs(company.owner);
    expect((await deleteSubscription(request("DELETE"), withParams({ id: sale.subscription.id }))).status).toBe(409);
    expect(await prisma.subscription.count({ where: { id: sale.subscription.id } })).toBe(1);
    expect(await prisma.maintenanceVisit.count({ where: { subscriptionId: sale.subscription.id } })).toBe(2); // rolled back
  });
});

describe("technicians", () => {
  it("edits a technician, and refuses an email that already belongs to someone else", async () => {
    const tech = await createUser(businessId(), "TECHNICIAN", "edit-me");
    const other = await createUser(businessId(), "TECHNICIAN", "taken");

    signInAs(company.owner);
    const ok = await updateTechnician(request("PATCH", { name: "Renamed Tech", email: `renamed-${randomUUID().slice(0, 6)}@isolation.test` }), withParams({ id: tech.id }));
    expect(ok.status).toBe(200);

    const clash = await updateTechnician(request("PATCH", { name: "Renamed Tech", email: other.email }), withParams({ id: tech.id }));
    expect(clash.status).toBe(409);
  });

  it("removing a technician hands their upcoming visits back, and deletes an account with no history", async () => {
    const sale = await makeSale();
    const tech = await createUser(businessId(), "TECHNICIAN", "no-history");
    const visit = await makeVisit(sale.subscription.id, 1, "ASSIGNED", tech.id);

    signInAs(company.owner);
    expect((await deleteTechnician(request("DELETE"), withParams({ id: tech.id }))).status).toBe(200);

    const after = await prisma.maintenanceVisit.findUniqueOrThrow({ where: { id: visit.id } });
    expect(after.status).toBe("SCHEDULED");
    expect(after.technicianId).toBeNull();
    expect(await prisma.user.count({ where: { id: tech.id } })).toBe(0);
  });

  it("refuses to remove a technician who is in the middle of a visit, and then changes NOTHING", async () => {
    const sale = await makeSale();
    const tech = await createUser(businessId(), "TECHNICIAN", "busy");
    const upcoming = await makeVisit(sale.subscription.id, 1, "ASSIGNED", tech.id);
    await makeVisit(sale.subscription.id, 2, "IN_PROGRESS", tech.id);

    signInAs(company.owner);
    expect((await deleteTechnician(request("DELETE"), withParams({ id: tech.id }))).status).toBe(409);

    const after = await prisma.maintenanceVisit.findUniqueOrThrow({ where: { id: upcoming.id } });
    expect(after.status).toBe("ASSIGNED"); // the hand-back was rolled back
    expect(after.technicianId).toBe(tech.id);
  });

  it("keeps the history of a technician who did visits: the account loses access, the visit stays completed", async () => {
    const sale = await makeSale();
    const tech = await createUser(businessId(), "TECHNICIAN", "has-history");
    const done = await makeVisit(sale.subscription.id, 1, "COMPLETED", tech.id);

    signInAs(company.owner);
    expect((await deleteTechnician(request("DELETE"), withParams({ id: tech.id }))).status).toBe(200);

    const user = await prisma.user.findUniqueOrThrow({ where: { id: tech.id } });
    expect(user.businessId).toBeNull(); // no workspace, so no access to anything
    const visit = await prisma.maintenanceVisit.findUniqueOrThrow({ where: { id: done.id } });
    expect(visit.status).toBe("COMPLETED");
    expect(visit.technicianId).toBe(tech.id);
  });
});

describe("unassigning a visit", () => {
  it("only an ASSIGNED visit can be unassigned, and it goes back to SCHEDULED", async () => {
    const sale = await makeSale();
    const assigned = await makeVisit(sale.subscription.id, 1, "ASSIGNED", company.technician.id);
    const scheduled = await makeVisit(sale.subscription.id, 2, "SCHEDULED");
    const running = await makeVisit(sale.subscription.id, 3, "IN_PROGRESS", company.technician.id);

    signInAs(company.owner);
    const ok = await patchVisit(request("PATCH", { technicianId: null }), withParams({ id: assigned.id }));
    expect(ok.status).toBe(200);
    const body = (await read<{ status: string; technicianId: string | null }>(ok)).data;
    expect(body?.status).toBe("SCHEDULED");
    expect(body?.technicianId).toBeNull();

    expect((await patchVisit(request("PATCH", { technicianId: null }), withParams({ id: scheduled.id }))).status).toBe(409);
    expect((await patchVisit(request("PATCH", { technicianId: null }), withParams({ id: running.id }))).status).toBe(409);
  });
});

describe("editing the record of a completed visit", () => {
  let visitId: string;

  beforeAll(async () => {
    const sale = await makeSale();
    const visit = await makeVisit(sale.subscription.id, 1, "COMPLETED", company.technician.id);
    visitId = visit.id;
    await prisma.checklistResult.createMany({
      data: CHECKLIST_ITEM_KEYS.map((itemKey) => ({ businessId: businessId(), visitId, itemKey, status: "OK" as const })),
    });
  });

  it("the technician reads the record and may edit it before a report exists", async () => {
    signInAs(company.technician);
    const record = await getRecord(get("/"), withParams({ id: visitId }));
    expect(record.status).toBe(200);
    const body = (await read<{ canEdit: boolean; results: unknown[] }>(record)).data;
    expect(body?.canEdit).toBe(true);
    expect(body?.results).toHaveLength(8);

    const withIssue = completion({
      results: CHECKLIST_ITEM_KEYS.map((itemKey, i) => (i === 0 ? { itemKey, status: "ISSUE", notes: "Cracked glass" } : { itemKey, status: "OK" })),
    });
    expect((await updateRecord(request("PATCH", withIssue), withParams({ id: visitId }))).status).toBe(200);

    const saved = await prisma.maintenanceVisit.findUniqueOrThrow({ where: { id: visitId } });
    expect(saved.summary).toBe("Edited findings");
    expect(await prisma.checklistResult.count({ where: { visitId } })).toBe(8); // replaced, never doubled
    expect((await prisma.checklistResult.findFirstOrThrow({ where: { visitId, itemKey: CHECKLIST_ITEM_KEYS[0] } })).status).toBe("ISSUE");
  });

  it("the same rules as completing: an Issue without a note is refused", async () => {
    signInAs(company.technician);
    const bad = completion({ results: CHECKLIST_ITEM_KEYS.map((itemKey, i) => ({ itemKey, status: i === 0 ? "ISSUE" : "OK" })) });
    expect((await updateRecord(request("PATCH", bad), withParams({ id: visitId }))).status).toBe(400);
  });

  it("once a customer report exists, the record can no longer be changed or removed", async () => {
    await prisma.visitReport.create({
      data: {
        businessId: businessId(),
        visitId,
        summary: "Done",
        tokenHash: randomUUID().replace(/-/g, "") + randomUUID().replace(/-/g, ""),
        expiresAt: dayFromToday(30),
      },
    });

    signInAs(company.technician);
    const record = await getRecord(get("/"), withParams({ id: visitId }));
    expect((await read<{ canEdit: boolean }>(record)).data?.canEdit).toBe(false);

    const edit = await updateRecord(request("PATCH", completion()), withParams({ id: visitId }));
    expect(edit.status).toBe(409);
    expect((await read(edit)).error?.code).toBe("HAS_REPORT");

    const remove = await deleteRecord(request("DELETE"), withParams({ id: visitId }));
    expect(remove.status).toBe(409);
    expect((await read(remove)).error?.code).toBe("HAS_REPORT");
  });
});

describe("photos", () => {
  it("the technician can add, replace and delete a photo while the visit is in progress", async () => {
    const sale = await makeSale();
    const visit = await makeVisit(sale.subscription.id, 1, "IN_PROGRESS", company.technician.id);

    signInAs(company.technician);
    const added = await uploadPhoto(formRequest("POST"), withParams({ id: visit.id }));
    expect(added.status).toBe(201);
    const photoId = (await read<{ id: string }>(added)).data!.id;

    const replaced = await replacePhoto(new Request("http://localhost/", { method: "PUT", body: photoForm(9) }), withParams({ id: photoId }));
    expect(replaced.status).toBe(200);
    expect(await prisma.visitPhoto.count({ where: { visitId: visit.id } })).toBe(1); // replaced, not added

    expect((await deletePhoto(request("DELETE"), withParams({ id: photoId }))).status).toBe(200);
    expect(await prisma.visitPhoto.count({ where: { visitId: visit.id } })).toBe(0);
  });

  it("once the visit is completed, its photos can no longer be replaced or deleted", async () => {
    const sale = await makeSale();
    const visit = await makeVisit(sale.subscription.id, 1, "COMPLETED", company.technician.id);
    const photo = await prisma.visitPhoto.create({
      data: { businessId: businessId(), visitId: visit.id, storageKey: `${businessId()}/${visit.id}/old.jpg`, contentType: "image/jpeg", sizeBytes: 10 },
    });

    signInAs(company.technician);
    expect((await replacePhoto(new Request("http://localhost/", { method: "PUT", body: photoForm() }), withParams({ id: photo.id }))).status).toBe(409);
    expect((await deletePhoto(request("DELETE"), withParams({ id: photo.id }))).status).toBe(409);
    expect(await prisma.visitPhoto.count({ where: { id: photo.id } })).toBe(1);
  });
});
