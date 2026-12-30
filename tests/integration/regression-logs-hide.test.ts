import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { GET as listVisits } from "@/app/api/visits/route";
import { DELETE as deleteRecord } from "@/app/api/visits/[id]/record/route";
import { GET as getDashboard } from "@/app/api/dashboard/route";
import { prisma } from "@/server/db/prisma";
import { createCompany, dayFromToday, deleteCompany, get, read, signInAs, withParams, type TestCompany } from "./helpers";

// REGRESSION: "Remove from my logs" must only HIDE a completed visit from the technician's own Logs.
// Before the fix it turned the visit into CANCELED for everyone: the owner lost the record, the plan lost a
// visit for good, and the completed-visit numbers on the overview went down. (Needs the technicianHiddenAt column.)

let company: TestCompany;
let visitId: string;

beforeAll(async () => {
  company = await createCompany("hide");
  const customer = await prisma.customer.create({ data: { businessId: company.businessId, name: "Hide customer", phone: "03 333 333" } });
  const system = await prisma.solarSystem.create({
    data: { businessId: company.businessId, customerId: customer.id, installedAt: dayFromToday(-300) },
  });
  const plan = await prisma.maintenancePlan.create({
    data: { businessId: company.businessId, name: "Hide plan", price: 120, currency: "USD", intervalMonths: 3, durationMonths: 12 },
  });
  const subscription = await prisma.subscription.create({
    data: {
      businessId: company.businessId,
      solarSystemId: system.id,
      planId: plan.id,
      startDate: dayFromToday(-90),
      endDate: dayFromToday(275),
      priceSnapshot: 120,
      currency: "USD",
    },
  });
  const visit = await prisma.maintenanceVisit.create({
    data: {
      businessId: company.businessId,
      subscriptionId: subscription.id,
      sequenceNumber: 1,
      dueDate: dayFromToday(-5),
      status: "COMPLETED",
      technicianId: company.technician.id,
      startedAt: dayFromToday(-5),
      completedAt: dayFromToday(-5),
      summary: "Done",
    },
  });
  visitId = visit.id;
});

afterAll(async () => {
  await deleteCompany(company.businessId);
});

describe("a technician removes a completed visit from their own Logs", () => {
  it("is accepted", async () => {
    signInAs(company.technician);
    const response = await deleteRecord(new Request("http://localhost/", { method: "DELETE" }), withParams({ id: visitId }));
    expect(response.status).toBe(200);
  });

  it("the visit itself is untouched: still COMPLETED and still theirs", async () => {
    const row = await prisma.maintenanceVisit.findUniqueOrThrow({ where: { id: visitId } });
    expect(row.status).toBe("COMPLETED");
    expect(row.technicianId).toBe(company.technician.id);
    expect(row.technicianHiddenAt).not.toBeNull();
  });

  it("the technician no longer sees it in their list", async () => {
    signInAs(company.technician);
    const list = await read<{ id: string }[]>(await listVisits(get("/api/visits?assignedToMe=true")));
    expect(list.data?.map((v) => v.id)).not.toContain(visitId);
  });

  it("the OWNER still sees it, and the overview still counts it as completed", async () => {
    signInAs(company.owner);
    const list = await read<{ id: string; status: string }[]>(await listVisits(get("/api/visits")));
    expect(list.data?.find((v) => v.id === visitId)?.status).toBe("COMPLETED");

    const dashboard = await read<{ visitsCompleted: number }>(await getDashboard());
    expect(dashboard.data?.visitsCompleted).toBe(1);
  });
});
