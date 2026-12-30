import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { POST as sellPlan } from "@/app/api/subscriptions/route";
import { PATCH as updatePlan } from "@/app/api/plans/[id]/route";
import { GET as getDashboard } from "@/app/api/dashboard/route";
import { prisma } from "@/server/db/prisma";
import { createCompany, dayFromToday, deleteCompany, read, send, signInAs, withParams, type TestCompany } from "./helpers";

// REGRESSION: editing a plan AFTER it was sold must never change the monthly recurring revenue.
// Before the fix the overview divided each sale's price by the plan's CURRENT duration, so changing a
// 12-month plan to 24 months silently halved the revenue of everything already sold.

let company: TestCompany;
let planId: string;

beforeAll(async () => {
  company = await createCompany("mrr");
  const customer = await prisma.customer.create({ data: { businessId: company.businessId, name: "MRR customer", phone: "03 222 222" } });
  const system = await prisma.solarSystem.create({
    data: { businessId: company.businessId, customerId: customer.id, installedAt: dayFromToday(-300) },
  });
  const plan = await prisma.maintenancePlan.create({
    data: { businessId: company.businessId, name: "MRR plan", price: 240, currency: "USD", intervalMonths: 3, durationMonths: 12 },
  });
  planId = plan.id;

  signInAs(company.owner);
  const sold = await sellPlan(
    send("/api/subscriptions", "POST", { solarSystemId: system.id, planId: plan.id, startDate: dayFromToday(-10).toISOString().slice(0, 10) }),
  );
  expect(sold.status).toBe(201);
});

afterAll(async () => {
  await deleteCompany(company.businessId);
});

const usdRevenue = async () => {
  signInAs(company.owner);
  const body = await read<{ monthlyRecurringRevenue: { currency: string; amount: number }[] }>(await getDashboard());
  return body.data?.monthlyRecurringRevenue.find((line) => line.currency === "USD")?.amount;
};

describe("monthly recurring revenue", () => {
  it("is the price at the time of the sale divided by the sale's own length: 240 over 12 months is 20 a month", async () => {
    expect(await usdRevenue()).toBe(20);
  });

  it("does not change when the plan is edited afterwards (new price, new duration)", async () => {
    signInAs(company.owner);
    const edit = await updatePlan(
      send("/", "PATCH", { name: "MRR plan v2", price: 999, currency: "USD", intervalMonths: 3, durationMonths: 24 }),
      withParams({ id: planId }),
    );
    expect(edit.status).toBe(200);

    expect(await usdRevenue()).toBe(20);
  });
});
