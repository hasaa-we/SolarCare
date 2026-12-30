import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { POST as sellPlan, GET as listSubscriptions } from "@/app/api/subscriptions/route";
import { PATCH as assignVisit } from "@/app/api/visits/[id]/route";
import { POST as startVisit } from "@/app/api/visits/[id]/start/route";
import { POST as completeVisit } from "@/app/api/visits/[id]/complete/route";
import { POST as createReport } from "@/app/api/visits/[id]/report/route";
import { POST as revokeReport } from "@/app/api/reports/[id]/revoke/route";
import { GET as getPublicReport } from "@/app/api/public/reports/[token]/route";
import { CHECKLIST_ITEM_KEYS } from "@/lib/checklist";
import { prisma } from "@/server/db/prisma";
import { createCompany, deleteCompany, get, read, send, signInAs, withParams, type TestCompany } from "./helpers";

// The business rules, against the real database: generated visits, price snapshot, overlapping
// plans and renewals, the visit lifecycle, and the secure report link.

let company: TestCompany;
let systemId: string;
let planId: string;

beforeAll(async () => {
  company = await createCompany("rules");
  const customer = await prisma.customer.create({
    data: { businessId: company.businessId, name: "Rules customer", phone: "03 111 111" },
  });
  const system = await prisma.solarSystem.create({
    data: { businessId: company.businessId, customerId: customer.id, installedAt: new Date("2025-01-01T00:00:00.000Z") },
  });
  const plan = await prisma.maintenancePlan.create({
    data: { businessId: company.businessId, name: "Every 3 months", price: 120, currency: "USD", intervalMonths: 3, durationMonths: 12 },
  });
  systemId = system.id;
  planId = plan.id;
});

afterAll(async () => {
  await deleteCompany(company.businessId);
});

type SoldBody = {
  subscription: { id: string; startDate: string; endDate: string; priceSnapshot: number; visitCount: number };
  visits: { id: string; sequenceNumber: number; dueDate: string; status: string }[];
};

const sell = (startDate: string) =>
  sellPlan(send("/api/subscriptions", "POST", { solarSystemId: systemId, planId, startDate }));

describe("selling a plan generates the visits", () => {
  let sold: SoldBody;

  it("creates the subscription and 4 visits, the first one a full interval after the start", async () => {
    signInAs(company.owner);

    const response = await sell("2026-11-30");
    expect(response.status).toBe(201);
    sold = (await read<SoldBody>(response)).data!;

    expect(sold.subscription.endDate).toBe("2027-11-30");
    // computed from the ORIGINAL start date, so the 30th does not drift
    expect(sold.visits.map((v) => v.dueDate)).toEqual(["2027-02-28", "2027-05-30", "2027-08-30", "2027-11-30"]);
    expect(sold.visits.map((v) => v.sequenceNumber)).toEqual([1, 2, 3, 4]);
    expect(sold.visits.every((v) => v.status === "SCHEDULED")).toBe(true);
  });

  it("running the generation again can never create a duplicate visit", async () => {
    const rows = [1, 2, 3, 4].map((sequenceNumber) => ({
      businessId: company.businessId,
      subscriptionId: sold.subscription.id,
      sequenceNumber,
      dueDate: new Date("2030-01-01T00:00:00.000Z"),
    }));

    const again = await prisma.maintenanceVisit.createMany({ data: rows, skipDuplicates: true });
    expect(again.count).toBe(0);
    expect(await prisma.maintenanceVisit.count({ where: { subscriptionId: sold.subscription.id } })).toBe(4);

    // and the database itself refuses a plain duplicate (unique subscriptionId + sequenceNumber)
    await expect(prisma.maintenanceVisit.create({ data: rows[0] })).rejects.toThrow();
  });

  it("keeps the price the customer agreed to, even when the plan's price changes", async () => {
    await prisma.maintenancePlan.update({ where: { id: planId }, data: { price: 999 } });

    signInAs(company.owner);
    const list = await read<{ priceSnapshot: number }[]>(await listSubscriptions(get(`/api/subscriptions?solarSystemId=${systemId}`)));
    expect(list.data?.[0].priceSnapshot).toBe(120);
  });
});

describe("overlapping plans and renewals", () => {
  it("refuses a plan whose dates overlap the system's plan", async () => {
    signInAs(company.owner);
    const response = await sell("2027-01-01");
    expect(response.status).toBe(409);
    expect((await read(response)).error?.code).toBe("ALREADY_SUBSCRIBED");
  });

  it("accepts a renewal that starts on the day the old plan ends", async () => {
    signInAs(company.owner);
    const response = await sell("2027-11-30");
    expect(response.status).toBe(201);
    expect((await read<SoldBody>(response)).data?.subscription.endDate).toBe("2028-11-30");
  });

  it("refuses a second plan inside the renewal's dates", async () => {
    signInAs(company.owner);
    expect((await sell("2028-03-01")).status).toBe(409);
  });
});

describe("the visit lifecycle and the report link", () => {
  let visitId: string;
  let reportId: string;
  let token: string;

  const completion = {
    results: CHECKLIST_ITEM_KEYS.map((itemKey) => ({ itemKey, status: "OK" })),
    summary: "All good",
    recommendations: "Clean the panels in spring",
  };

  beforeAll(async () => {
    const first = await prisma.maintenanceVisit.findFirstOrThrow({
      where: { businessId: company.businessId },
      orderBy: { dueDate: "asc" },
    });
    visitId = first.id;
  });

  it("only an assigned visit can be started, and only a started one completed", async () => {
    // not assigned yet: the technician cannot even see it
    signInAs(company.technician);
    expect((await startVisit(send("/", "POST"), withParams({ id: visitId }))).status).toBe(404);

    signInAs(company.owner);
    const assigned = await assignVisit(send("/", "PATCH", { technicianId: company.technician.id }), withParams({ id: visitId }));
    expect(assigned.status).toBe(200);

    signInAs(company.technician);
    // completing before starting is refused
    const early = await completeVisit(send("/", "POST", completion), withParams({ id: visitId }));
    expect(early.status).toBe(409);
    expect((await read(early)).error?.code).toBe("INVALID_TRANSITION");

    expect((await startVisit(send("/", "POST"), withParams({ id: visitId }))).status).toBe(200);
    // starting twice is refused
    expect((await startVisit(send("/", "POST"), withParams({ id: visitId }))).status).toBe(409);
  });

  it("completing saves all 8 answers, and a visit can be completed only once", async () => {
    signInAs(company.technician);
    const done = await completeVisit(send("/", "POST", completion), withParams({ id: visitId }));
    expect(done.status).toBe(200);
    expect(await prisma.checklistResult.count({ where: { visitId } })).toBe(8);

    expect((await completeVisit(send("/", "POST", completion), withParams({ id: visitId }))).status).toBe(409);
  });

  it("refuses an Issue without a note, and a repeated item", async () => {
    signInAs(company.technician);
    const issueWithoutNote = {
      ...completion,
      results: completion.results.map((r, i) => (i === 0 ? { ...r, status: "ISSUE" } : r)),
    };
    expect((await completeVisit(send("/", "POST", issueWithoutNote), withParams({ id: visitId }))).status).toBe(400);

    const repeated = { ...completion, results: completion.results.map((r) => ({ ...r, itemKey: CHECKLIST_ITEM_KEYS[0] })) };
    expect((await completeVisit(send("/", "POST", repeated), withParams({ id: visitId }))).status).toBe(400);
  });

  it("the owner creates a report link and the customer opens it without signing in", async () => {
    signInAs(company.owner);
    const created = await createReport(send("/", "POST"), withParams({ id: visitId }));
    expect(created.status).toBe(201);
    const link = (await read<{ reportId: string; url: string }>(created)).data!;
    reportId = link.reportId;
    token = link.url.split("/").pop()!;

    // only a hash is stored, never the token
    const stored = await prisma.visitReport.findUniqueOrThrow({ where: { id: reportId } });
    expect(stored.tokenHash).not.toBe(token);
    expect(stored.tokenHash).toHaveLength(64);

    // PUBLIC: no sign-in involved
    const report = await getPublicReport(get("/"), withParams({ token }));
    expect(report.status).toBe(200);
    const body = (await read<{ summary: string; checklist: unknown[]; customerName: string }>(report)).data!;
    expect(body.summary).toBe("All good");
    expect(body.checklist).toHaveLength(8);
    expect(JSON.stringify(body)).not.toContain(company.businessId); // nothing internal leaves the server
  });

  it("a report cannot be created for a visit that is not completed", async () => {
    const scheduled = await prisma.maintenanceVisit.findFirstOrThrow({
      where: { businessId: company.businessId, status: "SCHEDULED" },
    });
    signInAs(company.owner);
    const response = await createReport(send("/", "POST"), withParams({ id: scheduled.id }));
    expect(response.status).toBe(409);
    expect((await read(response)).error?.code).toBe("VISIT_NOT_COMPLETED");
  });

  it("a wrong, switched-off or expired link all give the same answer", async () => {
    const answer = async (t: string) => {
      const response = await getPublicReport(get("/"), withParams({ token: t }));
      return { status: response.status, error: (await read(response)).error };
    };

    const unknown = await answer("x".repeat(43));
    expect(unknown.status).toBe(404);

    signInAs(company.owner);
    expect((await revokeReport(send("/", "POST"), withParams({ id: reportId }))).status).toBe(200);
    expect(await answer(token)).toEqual(unknown); // revoked looks exactly like unknown

    // an expired link too
    signInAs(company.owner);
    const second = (await read<{ reportId: string; url: string }>(await createReport(send("/", "POST"), withParams({ id: visitId })))).data!;
    await prisma.visitReport.update({ where: { id: second.reportId }, data: { expiresAt: new Date(Date.now() - 1000) } });
    expect(await answer(second.url.split("/").pop()!)).toEqual(unknown);
  });
});
