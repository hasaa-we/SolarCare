import { randomUUID } from "node:crypto";
import { vi } from "vitest";
import { prisma } from "@/server/db/prisma";
import { requireApiUser, type AuthUser } from "@/server/auth/session";

// ---------- who is signed in ----------
export function signInAs(user: AuthUser): void {
  vi.mocked(requireApiUser).mockResolvedValue(user);
}

// ---------- building requests and reading answers ----------
export const get = (path: string) => new Request(`http://localhost${path}`);

export const send = (path: string, method: "POST" | "PATCH", body?: unknown) =>
  new Request(`http://localhost${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

export const withParams = <T extends Record<string, string>>(params: T) => ({ params: Promise.resolve(params) });

export async function read<T = unknown>(response: Response) {
  return (await response.json()) as { data?: T; error?: { code: string; message: string } };
}

// ---------- dates (UTC midnight, like the database columns) ----------
const DAY = 86_400_000;
const todayUtc = () => new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`);
export const dayFromToday = (offset: number) => new Date(todayUtc().getTime() + offset * DAY);

// ---------- test companies ----------
export type TestCompany = { businessId: string; owner: AuthUser; technician: AuthUser };

export async function createUser(businessId: string, role: "OWNER" | "TECHNICIAN", label: string): Promise<AuthUser> {
  const id = randomUUID();
  const email = `${label}-${id.slice(0, 8)}@isolation.test`;
  await prisma.user.create({ data: { id, name: `${role} ${label}`, email, role, businessId } });
  return { id, name: `${role} ${label}`, email, role, businessId };
}

// Every row is created with a random suffix, so test data never collides with real data
export async function createCompany(label: string): Promise<TestCompany> {
  const suffix = randomUUID().slice(0, 8);
  const business = await prisma.business.create({
    data: { name: `Test ${label} ${suffix}`, email: `${label}-${suffix}@isolation.test` },
  });
  return {
    businessId: business.id,
    owner: await createUser(business.id, "OWNER", `${label}-owner`),
    technician: await createUser(business.id, "TECHNICIAN", `${label}-tech`),
  };
}

// One of everything a company owns, created directly in the database
export async function seedCompanyData(company: TestCompany) {
  const { businessId, technician } = company;

  const customer = await prisma.customer.create({
    data: { businessId, name: "Isolation customer", phone: "03 000 000" },
  });
  const system = await prisma.solarSystem.create({
    data: { businessId, customerId: customer.id, installedAt: dayFromToday(-400) },
  });
  const plan = await prisma.maintenancePlan.create({
    data: { businessId, name: "Isolation plan", price: 120, currency: "USD", intervalMonths: 3, durationMonths: 12 },
  });
  const subscription = await prisma.subscription.create({
    data: {
      businessId,
      solarSystemId: system.id,
      planId: plan.id,
      startDate: dayFromToday(-355),
      endDate: dayFromToday(10), // ends soon, so it appears in the renewals list
      priceSnapshot: 120,
      currency: "USD",
    },
  });
  const assignedVisit = await prisma.maintenanceVisit.create({
    data: {
      businessId,
      subscriptionId: subscription.id,
      sequenceNumber: 1,
      dueDate: dayFromToday(5),
      status: "ASSIGNED",
      technicianId: technician.id,
    },
  });
  const completedVisit = await prisma.maintenanceVisit.create({
    data: {
      businessId,
      subscriptionId: subscription.id,
      sequenceNumber: 2,
      dueDate: dayFromToday(-30),
      status: "COMPLETED",
      technicianId: technician.id,
      startedAt: dayFromToday(-30),
      completedAt: dayFromToday(-30),
      summary: "Done",
    },
  });
  const report = await prisma.visitReport.create({
    data: {
      businessId,
      visitId: completedVisit.id,
      summary: "Done",
      tokenHash: randomUUID().replace(/-/g, "") + randomUUID().replace(/-/g, ""),
      expiresAt: dayFromToday(30),
    },
  });
  const photo = await prisma.visitPhoto.create({
    data: {
      businessId,
      visitId: completedVisit.id,
      storageKey: `${businessId}/${completedVisit.id}/seed.jpg`,
      contentType: "image/jpeg",
      sizeBytes: 100,
    },
  });

  return {
    customerId: customer.id,
    systemId: system.id,
    planId: plan.id,
    subscriptionId: subscription.id,
    assignedVisitId: assignedVisit.id,
    completedVisitId: completedVisit.id,
    reportId: report.id,
    photoId: photo.id,
  };
}

// Deletes everything a test company owns, children first (the foreign keys use Restrict)
export async function deleteCompany(businessId: string): Promise<void> {
  await prisma.visitReport.deleteMany({ where: { businessId } });
  await prisma.visitPhoto.deleteMany({ where: { businessId } });
  await prisma.checklistResult.deleteMany({ where: { businessId } });
  await prisma.maintenanceVisit.deleteMany({ where: { businessId } });
  await prisma.subscription.deleteMany({ where: { businessId } });
  await prisma.solarSystem.deleteMany({ where: { businessId } });
  await prisma.maintenancePlan.deleteMany({ where: { businessId } });
  await prisma.customer.deleteMany({ where: { businessId } });
  await prisma.user.deleteMany({ where: { businessId } }); // sessions and accounts cascade
  await prisma.business.deleteMany({ where: { id: businessId } });
}
