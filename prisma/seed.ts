import nextEnv from "@next/env";
import { PrismaPg } from "@prisma/adapter-pg";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { addDays, format, parseISO, subMonths } from "date-fns";
import { randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { PrismaClient } from "../src/generated/prisma/client";
import { CHECKLIST_ITEMS } from "../src/lib/checklist";
import { planEndDate, previewVisitDates } from "../src/lib/schedule-preview";
import { customerSchema } from "../src/server/validators/customer";
import { planSchema } from "../src/server/validators/plan";
import { systemSchema } from "../src/server/validators/system";
import { demoBusiness, demoCustomers, demoPlans, demoStaff, demoSystems } from "./seed-data";

// Match the app's .env.local/.env precedence. Never print connection strings.
nextEnv.loadEnvConfig(process.cwd());
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL must be configured before seeding.");

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});
const businessId = "demo-lb-business-v1";
const id = (kind: string, key: string | number) => `demo-lb-v1-${kind}-${key}`;
const credentialsPath = resolve(".env.demo-accounts.json");
const reportLinksPath = resolve(".env.demo-reports.json");
const replaceAll = process.argv.includes("--replace-all");
const today = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Beirut", year: "numeric", month: "2-digit", day: "2-digit",
}).format(new Date());
const asDay = (date: Date) => format(date, "yyyy-MM-dd");
const asDbDate = (day: string) => new Date(`${day}T00:00:00.000Z`);

type Login = { name: string; email: string; role: string; password: string };

async function readCredentials(): Promise<Login[]> {
  try {
    return JSON.parse(await readFile(credentialsPath, "utf8")) as Login[];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw new Error("Could not read the local demo credentials file. No data was changed.");
  }
}

async function inspect() {
  const [business, customers, systems, plans, staff, subscriptions, visits, reports, photos] = await Promise.all([
    prisma.business.findUnique({ where: { id: businessId }, select: { name: true } }),
    prisma.customer.count({ where: { businessId } }),
    prisma.solarSystem.count({ where: { businessId } }),
    prisma.maintenancePlan.count({ where: { businessId } }),
    prisma.user.findMany({ where: { businessId }, select: { email: true, role: true } }),
    prisma.subscription.count({ where: { businessId } }),
    prisma.maintenanceVisit.groupBy({ by: ["status"], where: { businessId }, _count: true }),
    prisma.visitReport.count({ where: { businessId } }),
    prisma.visitPhoto.count({ where: { businessId } }),
  ]);
  console.log(JSON.stringify({ company: business?.name ?? null, customers, systems, plans, staff, subscriptions, visits, reports, photos }, null, 2));

  const currentEmails = new Set<string>(demoStaff.map((person) => person.email));
  const logins = (await readCredentials()).filter((login) => currentEmails.has(login.email));
  for (const login of logins) {
    const account = await prisma.account.findFirst({
      where: { providerId: "credential", user: { email: login.email, businessId } },
      select: { password: true },
    });
    if (!account?.password || !await verifyPassword({ hash: account.password, password: login.password })) {
      throw new Error(`Saved credentials do not match ${login.email}.`);
    }
  }
  console.log(`Verified ${logins.length} saved login password(s).`);
}

async function seed() {
  // Validate the fixtures with the app's rules before any database changes.
  demoCustomers.forEach((customer) => customerSchema.parse(customer));
  demoPlans.forEach((plan) => planSchema.parse(plan));
  const technicians = demoStaff.filter((person) => person.role === "TECHNICIAN");
  if (demoCustomers.length !== 20 || technicians.length !== 4 || demoStaff.filter((person) => person.role === "OWNER").length !== 1) {
    throw new Error("The demo requires 20 customers, four technicians, and one owner.");
  }
  if (demoPlans.length !== 4 || demoPlans.some((plan) => plan.currency !== "USD")) {
    throw new Error("The demo requires exactly four USD maintenance plans.");
  }
  if (new Set(demoStaff.map((person) => person.email)).size !== demoStaff.length ||
      new Set(demoCustomers.map((customer) => customer.phone)).size !== demoCustomers.length) {
    throw new Error("Demo email addresses and customer phone numbers must be unique.");
  }
  const systems = demoSystems.map(([customer, panelBrand, panelCount, panelWattage,
    inverterBrand, inverterPowerWatts, batteryBrand, batteryCount, batteryVoltage, batteryCapacityAh], index) => {
    const installedAt = asDay(addDays(subMonths(parseISO(today), 20 + (index % 11)), -((index * 3) % 24)));
    const input = systemSchema.parse({
      customerId: id("customer", customer),
      panelBrand, panelType: "MONOCRYSTALLINE", panelCount, panelWattage,
      inverterBrand, inverterType: "HYBRID", inverterPowerWatts, inverterCount: 1,
      batteryBrand, batteryType: "LITHIUM", batteryCount, batteryVoltage, batteryCapacityAh,
      installedAt,
      notes: `Residential rooftop system in ${demoCustomers[customer].address}. Arrange roof access with the customer before the visit. Keep the inverter ventilation and battery area clear.`,
    });
    return { ...input, installedAt: asDbDate(input.installedAt) };
  });

  if (process.argv.includes("--validate")) {
    console.log(`Validated ${demoCustomers.length} customers, ${technicians.length} technicians, one owner, ${demoPlans.length} USD plans, and ${systems.length} systems. No database changes.`);
    return;
  }

  const savedLogins = await readCredentials();
  const demoExists = await prisma.business.findUnique({ where: { id: businessId }, select: { id: true } });
  const newAccounts: Array<typeof demoStaff[number] & { password: string; hash: string }> = [];
  for (const person of demoStaff) {
    const existing = await prisma.user.findUnique({ where: { email: person.email } });
    if (existing && !replaceAll) {
      if (existing.id !== id("user", person.key) || existing.businessId !== businessId || existing.role !== person.role) {
        throw new Error(`The demo email ${person.email} is already used by another account. No data was changed.`);
      }
      continue; // Never change existing passwords or staff details.
    }
    const password = savedLogins.find((login) => login.email === person.email)?.password ?? randomBytes(18).toString("base64url");
    newAccounts.push({ ...person, password, hash: await hashPassword(password) });
  }

  // Persist credentials BEFORE committing accounts, so a file error cannot strand a login.
  // .env* is already ignored by Git. Passwords never appear in terminal output.
  if (newAccounts.length) {
    if (!demoExists && savedLogins.length) {
      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      await writeFile(resolve(`.env.demo-accounts-backup-${stamp}.json`), JSON.stringify(savedLogins, null, 2) + "\n", { mode: 0o600, flag: "wx" });
    }
    const emails = new Set<string>(newAccounts.map((person) => person.email));
    const currentEmails = new Set<string>(demoStaff.map((person) => person.email));
    const logins = [
      ...savedLogins.filter((login) => currentEmails.has(login.email) && !emails.has(login.email)),
      ...newAccounts.map(({ name, email, role, password }) => ({ name, email, role, password })),
    ];
    await writeFile(credentialsPath, JSON.stringify(logins, null, 2) + "\n", { mode: 0o600 });
  }
  if (!demoExists) {
    try {
      const previousLinks = await readFile(reportLinksPath, "utf8");
      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      await writeFile(resolve(`.env.demo-reports-backup-${stamp}.json`), previousLinks, { mode: 0o600, flag: "wx" });
    } catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
    await writeFile(reportLinksPath, "[]\n", { mode: 0o600 });
  }

  await prisma.$transaction(async (tx) => {
    if (replaceAll) {
      // Explicit opt-in only: back up every table before replacing the online records.
      // A backup or insert failure rolls the entire database transaction back.
      const backup = {
        createdAt: new Date().toISOString(),
        business: await tx.business.findMany(),
        user: await tx.user.findMany(),
        account: await tx.account.findMany(),
        session: await tx.session.findMany(),
        verification: await tx.verification.findMany(),
        customer: await tx.customer.findMany(),
        solarSystem: await tx.solarSystem.findMany(),
        maintenancePlan: await tx.maintenancePlan.findMany(),
        subscription: await tx.subscription.findMany(),
        maintenanceVisit: await tx.maintenanceVisit.findMany(),
        checklistResult: await tx.checklistResult.findMany(),
        visitPhoto: await tx.visitPhoto.findMany(),
        visitReport: await tx.visitReport.findMany(),
      };
      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      const backupPath = resolve(`.env.demo-backup-${stamp}.json`);
      await writeFile(backupPath, JSON.stringify(backup, null, 2) + "\n", { mode: 0o600, flag: "wx" });
      console.log(`Private backup saved in ${backupPath}`);
      await tx.visitReport.deleteMany();
      await tx.visitPhoto.deleteMany();
      await tx.checklistResult.deleteMany();
      await tx.maintenanceVisit.deleteMany();
      await tx.subscription.deleteMany();
      await tx.solarSystem.deleteMany();
      await tx.customer.deleteMany();
      await tx.maintenancePlan.deleteMany();
      await tx.session.deleteMany();
      await tx.account.deleteMany();
      await tx.verification.deleteMany();
      await tx.user.deleteMany();
      await tx.business.deleteMany();
    }
    await tx.business.upsert({
      where: { id: businessId }, update: {},
      create: { id: businessId, ...demoBusiness },
    });
    for (const person of newAccounts) {
      const userId = id("user", person.key);
      await tx.user.create({ data: {
        id: userId, name: person.name, email: person.email, role: person.role, businessId,
        emailVerified: false,
        accounts: { create: {
          id: id("account", person.key), accountId: userId, providerId: "credential", password: person.hash,
        } },
      } });
    }
    for (const [index, customer] of demoCustomers.entries()) {
      await tx.customer.upsert({
        where: { id: id("customer", index) }, update: {},
        create: { id: id("customer", index), businessId, ...customer },
      });
    }
    for (const [index, system] of systems.entries()) {
      await tx.solarSystem.upsert({
        where: { id: id("system", index) }, update: {},
        create: { id: id("system", index), businessId, ...system },
      });
    }
    for (const plan of demoPlans) {
      const { key, ...data } = plan;
      await tx.maintenancePlan.upsert({
        where: { id: id("plan", key) }, update: {}, create: { id: id("plan", key), businessId, ...data },
      });
    }

    // Two renewals due soon, one expired, and active plans; Karim has no plan to try selling.
    const sales = [
      { system: 0, plan: 1, endInDays: 20 },
      { system: 1, plan: 0, startedMonthsAgo: 2 },
      { system: 3, plan: 2, startedMonthsAgo: 2 },
      { system: 4, plan: 1, endInDays: 10 },
      { system: 5, plan: 0, endInDays: -14 },
      { system: 6, plan: 1, startedMonthsAgo: 4 },
      { system: 7, plan: 3, startedMonthsAgo: 0 },
      { system: 9, plan: 1, startedMonthsAgo: 2 },
      { system: 12, plan: 2, startedMonthsAgo: 2 },
      { system: 13, plan: 0, startedMonthsAgo: 7 },
      { system: 14, plan: 1, startedMonthsAgo: 5 },
      { system: 15, plan: 1, endInDays: 25 },
      { system: 17, plan: 3, startedMonthsAgo: 1 },
      { system: 18, plan: 1, startedMonthsAgo: 4 },
    ];
    for (const [index, sale] of sales.entries()) {
      const subscriptionId = id("subscription", index);
      if (await tx.subscription.findUnique({ where: { id: subscriptionId } })) continue;
      // Preserve dates and progress on reruns. Do not add a demo plan to an edited system
      // if it already has a real subscription.
      if (await tx.subscription.findFirst({ where: { businessId, solarSystemId: id("system", sale.system) } })) continue;
      const plan = demoPlans[sale.plan];
      const startDate = sale.endInDays !== undefined
        ? asDay(subMonths(addDays(parseISO(today), sale.endInDays), plan.durationMonths))
        : asDay(subMonths(parseISO(today), sale.startedMonthsAgo ?? 0));
      const endDate = planEndDate(startDate, plan.durationMonths);
      const dueDays = previewVisitDates(startDate, plan.intervalMonths, plan.durationMonths);
      await tx.subscription.create({ data: {
        id: subscriptionId, businessId, solarSystemId: id("system", sale.system), planId: id("plan", plan.key),
        startDate: asDbDate(startDate), endDate: asDbDate(endDate),
        priceSnapshot: plan.price, currency: plan.currency, status: "ACTIVE",
        createdAt: asDbDate(startDate),
      } });
      const past = dueDays.filter((day) => day <= today).length;
      for (const [visitIndex, due] of dueDays.entries()) {
        const completed = due <= today && (endDate < today || visitIndex < past - 1);
        const inProgress = !completed && due <= today && (index === 2 || index === 8 || index === 12);
        const assigned = completed || inProgress || visitIndex === past;
        const visitId = id("visit", `${index}-${visitIndex}`);
        await tx.maintenanceVisit.create({ data: {
          id: visitId, businessId, subscriptionId, sequenceNumber: visitIndex + 1, dueDate: asDbDate(due),
          status: completed ? "COMPLETED" : inProgress ? "IN_PROGRESS" : assigned ? "ASSIGNED" : "SCHEDULED",
          technicianId: assigned ? id("user", technicians[index % technicians.length].key) : null,
          startedAt: completed ? new Date(`${due}T08:00:00.000Z`) : inProgress ? new Date() : null,
          completedAt: completed ? new Date(`${due}T09:00:00.000Z`) : null,
          technicianHiddenAt: null,
          summary: completed ? "Demo visit: panels cleaned, inverter checked, battery connections and safety devices inspected." : null,
          recommendations: completed ? "Keep the inverter ventilation clear and arrange the next cleaning visit as scheduled." : null,
          checklistResults: completed ? { create: CHECKLIST_ITEMS.map((item) => ({
            itemKey: item.key, status: "OK" as const,
          })) } : undefined,
        } });
      }
    }
    // The companion photo seed uploads the sample image BEFORE completing visits
    // and generating report links through the app, so every seeded report has a photo.
  }, { timeout: 90_000 });

  console.log(replaceAll
    ? "Replaced the previous database records with fresh Lebanese demo data."
    : "Lebanese demo data is ready. Existing records and passwords were preserved.");
  console.log(`New staff logins are saved locally in ${credentialsPath}`);
  console.log("Next, run prisma/seed-report-photo.ts with --base-url=<your deployed app> to finish the photo reports.");
  await inspect();
}

try {
  if (process.argv.includes("--check")) await inspect();
  else await seed();
} catch (error) {
  // Prisma connection errors may include credentials; emit only a safe error category.
  console.error("Demo seed failed. This script does not change the database schema.");
  console.error(error instanceof Error ? error.name : "Unknown error");
  if (error instanceof Error && error.name === "PrismaClientValidationError") {
    console.error(error.message.trim().split("\n").at(-1));
  }
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
