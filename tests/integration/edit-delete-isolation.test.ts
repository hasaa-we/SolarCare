import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PATCH as updateCustomer, DELETE as deleteCustomer } from "@/app/api/customers/[id]/route";
import { PATCH as updatePlan, DELETE as deletePlan } from "@/app/api/plans/[id]/route";
import { PATCH as updateSystem, DELETE as deleteSystem } from "@/app/api/systems/[id]/route";
import { DELETE as deleteSubscription } from "@/app/api/subscriptions/[id]/route";
import { PATCH as updateTechnician, DELETE as deleteTechnician } from "@/app/api/technicians/[id]/route";
import { PATCH as patchVisit } from "@/app/api/visits/[id]/route";
import { GET as getRecord, PATCH as updateRecord, DELETE as deleteRecord } from "@/app/api/visits/[id]/record/route";
import { PUT as replacePhoto, DELETE as deletePhoto } from "@/app/api/photos/[id]/route";
import { CHECKLIST_ITEM_KEYS } from "@/lib/checklist";
import { prisma } from "@/server/db/prisma";
import type { AuthUser } from "@/server/auth/session";
import { createCompany, createUser, deleteCompany, get, read, seedCompanyData, signInAs, withParams, type TestCompany } from "./helpers";

// The EDIT and DELETE endpoints. Company A, signed in, tries company B's ids and must always get
// "not found", and B's rows must be untouched. Also: a technician only reaches their OWN visit's record and
// photos, and the wrong role gets 403.

type Seeded = Awaited<ReturnType<typeof seedCompanyData>>;
let a: TestCompany;
let b: TestCompany;
let dataA: Seeded;
let dataB: Seeded;
let otherTechnicianOfA: AuthUser;

beforeAll(async () => {
  a = await createCompany("ea");
  b = await createCompany("eb");
  dataA = await seedCompanyData(a);
  dataB = await seedCompanyData(b);
  otherTechnicianOfA = await createUser(a.businessId, "TECHNICIAN", "ea-tech-2");
});

afterAll(async () => {
  await deleteCompany(a.businessId);
  await deleteCompany(b.businessId);
});

// ---- small helpers for this file ----
const request = (method: "PATCH" | "PUT" | "DELETE", body?: unknown) =>
  new Request("http://localhost/", {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

const photoForm = () => {
  const form = new FormData();
  form.append("file", new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3])], "a.jpg", { type: "image/jpeg" }));
  return form;
};

async function expectNotFound(response: Response) {
  expect(response.status).toBe(404);
  expect((await read(response)).error?.code).toBe("NOT_FOUND");
}

// Valid bodies, so validation passes and the answer really comes from the permission or tenant check
const customerBody = { name: "Changed name", phone: "03 123 456" };
const planBody = { name: "Changed plan", price: 5, currency: "USD", intervalMonths: 3, durationMonths: 12 };
const systemBody = (customerId: string) => ({ customerId, installedAt: "2026-01-01", inverterCount: 1, batteryCount: 0 });
const technicianBody = { name: "Changed technician", email: "changed@isolation.test" };
const completion = {
  results: CHECKLIST_ITEM_KEYS.map((itemKey) => ({ itemKey, status: "OK" })),
  summary: "Changed findings",
};

describe("company A cannot edit or delete company B's data (and B's rows stay untouched)", () => {
  it("customers", async () => {
    signInAs(a.owner);
    await expectNotFound(await updateCustomer(request("PATCH", customerBody), withParams({ id: dataB.customerId })));
    await expectNotFound(await deleteCustomer(request("DELETE"), withParams({ id: dataB.customerId })));

    const row = await prisma.customer.findUnique({ where: { id: dataB.customerId } });
    expect(row?.name).toBe("Isolation customer");
  });

  it("plans", async () => {
    signInAs(a.owner);
    await expectNotFound(await updatePlan(request("PATCH", planBody), withParams({ id: dataB.planId })));
    await expectNotFound(await deletePlan(request("DELETE"), withParams({ id: dataB.planId })));

    const row = await prisma.maintenancePlan.findUnique({ where: { id: dataB.planId } });
    expect(row?.name).toBe("Isolation plan");
  });

  it("systems: A cannot edit B's system, cannot delete it, and cannot move its own system to B's customer", async () => {
    signInAs(a.owner);
    await expectNotFound(await updateSystem(request("PATCH", systemBody(dataA.customerId)), withParams({ id: dataB.systemId })));
    await expectNotFound(await deleteSystem(request("DELETE"), withParams({ id: dataB.systemId })));
    // moving A's own system to a customer of ANOTHER business
    await expectNotFound(await updateSystem(request("PATCH", systemBody(dataB.customerId)), withParams({ id: dataA.systemId })));

    const own = await prisma.solarSystem.findUnique({ where: { id: dataA.systemId } });
    expect(own?.customerId).toBe(dataA.customerId);
    expect(await prisma.solarSystem.count({ where: { id: dataB.systemId } })).toBe(1);
  });

  it("subscriptions (removing a sold plan)", async () => {
    signInAs(a.owner);
    await expectNotFound(await deleteSubscription(request("DELETE"), withParams({ id: dataB.subscriptionId })));
    expect(await prisma.subscription.count({ where: { id: dataB.subscriptionId } })).toBe(1);
  });

  it("technicians", async () => {
    signInAs(a.owner);
    await expectNotFound(await updateTechnician(request("PATCH", technicianBody), withParams({ id: b.technician.id })));
    await expectNotFound(await deleteTechnician(request("DELETE"), withParams({ id: b.technician.id })));

    const row = await prisma.user.findUnique({ where: { id: b.technician.id } });
    expect(row?.businessId).toBe(b.businessId);
    expect(row?.name).toBe(b.technician.name);
  });

  it("visits: A cannot unassign B's visit", async () => {
    signInAs(a.owner);
    await expectNotFound(await patchVisit(request("PATCH", { technicianId: null }), withParams({ id: dataB.assignedVisitId })));

    const row = await prisma.maintenanceVisit.findUnique({ where: { id: dataB.assignedVisitId } });
    expect(row?.status).toBe("ASSIGNED");
    expect(row?.technicianId).toBe(b.technician.id);
  });

  it("a technician of A cannot read, edit or remove the record of B's visit", async () => {
    signInAs(a.technician);
    await expectNotFound(await getRecord(get("/"), withParams({ id: dataB.completedVisitId })));
    await expectNotFound(await updateRecord(request("PATCH", completion), withParams({ id: dataB.completedVisitId })));
    await expectNotFound(await deleteRecord(request("DELETE"), withParams({ id: dataB.completedVisitId })));

    const row = await prisma.maintenanceVisit.findUnique({ where: { id: dataB.completedVisitId } });
    expect(row?.status).toBe("COMPLETED");
    expect(row?.summary).toBe("Done");
  });

  it("a technician of A cannot replace or delete B's photo", async () => {
    signInAs(a.technician);
    await expectNotFound(
      await replacePhoto(new Request("http://localhost/", { method: "PUT", body: photoForm() }), withParams({ id: dataB.photoId })),
    );
    await expectNotFound(await deletePhoto(request("DELETE"), withParams({ id: dataB.photoId })));
    expect(await prisma.visitPhoto.count({ where: { id: dataB.photoId } })).toBe(1);
  });
});

describe("inside company A, a technician only reaches their OWN visit's record and photos", () => {
  it("another technician of the same company gets 404", async () => {
    signInAs(otherTechnicianOfA);

    await expectNotFound(await getRecord(get("/"), withParams({ id: dataA.completedVisitId })));
    await expectNotFound(await updateRecord(request("PATCH", completion), withParams({ id: dataA.completedVisitId })));
    await expectNotFound(await deleteRecord(request("DELETE"), withParams({ id: dataA.completedVisitId })));
    await expectNotFound(
      await replacePhoto(new Request("http://localhost/", { method: "PUT", body: photoForm() }), withParams({ id: dataA.photoId })),
    );
    await expectNotFound(await deletePhoto(request("DELETE"), withParams({ id: dataA.photoId })));
  });
});

describe("roles: 403 when the role is wrong", () => {
  it("a technician cannot edit or delete the owner's data", async () => {
    signInAs(a.technician);

    expect((await updateCustomer(request("PATCH", customerBody), withParams({ id: dataA.customerId }))).status).toBe(403);
    expect((await deleteCustomer(request("DELETE"), withParams({ id: dataA.customerId }))).status).toBe(403);
    expect((await updatePlan(request("PATCH", planBody), withParams({ id: dataA.planId }))).status).toBe(403);
    expect((await deletePlan(request("DELETE"), withParams({ id: dataA.planId }))).status).toBe(403);
    expect((await updateSystem(request("PATCH", systemBody(dataA.customerId)), withParams({ id: dataA.systemId }))).status).toBe(403);
    expect((await deleteSystem(request("DELETE"), withParams({ id: dataA.systemId }))).status).toBe(403);
    expect((await deleteSubscription(request("DELETE"), withParams({ id: dataA.subscriptionId }))).status).toBe(403);
    expect((await updateTechnician(request("PATCH", technicianBody), withParams({ id: otherTechnicianOfA.id }))).status).toBe(403);
    expect((await deleteTechnician(request("DELETE"), withParams({ id: otherTechnicianOfA.id }))).status).toBe(403);
    expect((await patchVisit(request("PATCH", { technicianId: null }), withParams({ id: dataA.assignedVisitId }))).status).toBe(403);
  });

  it("the owner cannot use the technician's record and photo endpoints", async () => {
    signInAs(a.owner);

    expect((await getRecord(get("/"), withParams({ id: dataA.completedVisitId }))).status).toBe(403);
    expect((await updateRecord(request("PATCH", completion), withParams({ id: dataA.completedVisitId }))).status).toBe(403);
    expect((await deleteRecord(request("DELETE"), withParams({ id: dataA.completedVisitId }))).status).toBe(403);
    expect(
      (await replacePhoto(new Request("http://localhost/", { method: "PUT", body: photoForm() }), withParams({ id: dataA.photoId }))).status,
    ).toBe(403);
    expect((await deletePhoto(request("DELETE"), withParams({ id: dataA.photoId }))).status).toBe(403);
  });
});
