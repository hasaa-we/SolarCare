// Optional follow-up to seed.ts. Uses the deployed app's normal technician upload,
// completion, and owner report endpoints so its configured private storage is used.
import nextEnv from "@next/env";
import { PrismaPg } from "@prisma/adapter-pg";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { PrismaClient } from "../src/generated/prisma/client";
import { CHECKLIST_ITEMS } from "../src/lib/checklist";

nextEnv.loadEnvConfig(process.cwd());
const argument = process.argv.find((arg) => arg.startsWith("--base-url="))?.split("=").slice(1).join("=");
if (!argument) throw new Error("Pass --base-url=https://your-deployed-app.example (the app must use this database).");
const base = new URL(argument);
if (base.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(base.hostname)) {
  throw new Error("Use HTTPS for an online app.");
}
const origin = base.origin;
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const businessId = "demo-lb-business-v1";
const photoVisitIds = ["demo-lb-v1-visit-2-1", "demo-lb-v1-visit-8-1"];
type Login = { email: string; password: string; role: string };
type ApiResult<T> = { data?: T; error?: { code: string } };

class AppRequestError extends Error {
  constructor(readonly status: number, readonly code: string) { super(`App request failed: ${status} ${code}`); }
}

async function request<T>(path: string, cookie: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Origin", origin);
  if (cookie) headers.set("Cookie", cookie);
  const response = await fetch(`${origin}${path}`, { ...init, headers, redirect: "error", signal: AbortSignal.timeout(30_000) });
  const result = await response.json() as ApiResult<T>;
  if (!response.ok || !result.data) throw new AppRequestError(response.status, result.error?.code ?? "UNEXPECTED_RESPONSE");
  return result.data;
}

async function signIn(login: Login): Promise<string> {
  const response = await fetch(`${origin}/api/auth/sign-in/email`, {
    method: "POST", headers: { "Content-Type": "application/json", Origin: origin },
    body: JSON.stringify({ email: login.email, password: login.password }), redirect: "error", signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new AppRequestError(response.status, "DEMO_SIGN_IN_FAILED");
  const cookie = response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
  const sessionResponse = await fetch(`${origin}/api/auth/get-session`, {
    headers: { Cookie: cookie }, redirect: "error", signal: AbortSignal.timeout(30_000),
  });
  const session = await sessionResponse.json() as { user?: { businessId?: string } };
  if (!sessionResponse.ok || session.user?.businessId !== businessId) throw new Error("The deployed app does not match the local demo database.");
  return cookie;
}

async function signOut(cookie: string) {
  if (!cookie) return;
  await fetch(`${origin}/api/auth/sign-out`, {
    method: "POST", headers: { Cookie: cookie, Origin: origin, "Content-Type": "application/json" }, body: "{}",
    redirect: "error", signal: AbortSignal.timeout(15_000),
  }).catch(() => {});
}

let technicianCookie = "";
let ownerCookie = "";
try {
  const logins = JSON.parse(await readFile(resolve(".env.demo-accounts.json"), "utf8")) as Login[];
  const owner = logins.find((login) => login.role === "OWNER");
  if (!owner) throw new Error("Demo owner login is missing from the local credentials file.");
  ownerCookie = await signIn(owner);
  const image = await readFile(resolve("prisma/demo-assets/report-rooftop.jpg"));
  const linksPath = resolve(".env.demo-reports.json");
  let links: Array<{ customer: string; visitId: string; url: string }> = [];
  try { links = JSON.parse(await readFile(linksPath, "utf8")); }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }

  for (const [index, visitId] of photoVisitIds.entries()) {
    const visit = await prisma.maintenanceVisit.findFirst({
      where: { id: visitId, businessId },
      include: { technician: true, photos: true, reports: true, subscription: { include: { solarSystem: { include: { customer: true } } } } },
    });
    if (!visit?.technician || !["IN_PROGRESS", "COMPLETED"].includes(visit.status)) {
      throw new Error("Seed the demo first; each photo visit must be in progress or completed.");
    }
    const technician = logins.find((login) => login.email === visit.technician?.email);
    if (!technician) throw new Error("The assigned demo technician login is missing.");
    const customer = visit.subscription.solarSystem.customer.name;

    if (visit.status === "IN_PROGRESS") {
      technicianCookie = await signIn(technician);
      if (!visit.photos.length) {
        const body = new FormData();
        body.set("file", new File([new Uint8Array(image)], "demo-rooftop.jpg", { type: "image/jpeg" }));
        await request(`/api/visits/${visitId}/photos`, technicianCookie, { method: "POST", body });
        console.log(`Uploaded the marked rooftop demo photo for ${customer}.`);
      }
      const hasIssue = index === 1;
      await request(`/api/visits/${visitId}/complete`, technicianCookie, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
          results: CHECKLIST_ITEMS.map((item) => ({
            itemKey: item.key,
            status: hasIssue && item.key === "inverter_status" ? "ISSUE" : "OK",
            notes: hasIssue && item.key === "inverter_status" ? "Cooling fan is noisier than expected. Arrange a follow-up inspection before the next scheduled service." : undefined,
          })),
          summary: hasIssue
            ? "Panels cleaned and mounting, wiring, batteries and protection devices inspected. Inverter cooling fan needs a follow-up check. The attached AI-generated photo illustrates the demo; it is not evidence of an actual customer visit."
            : "Panels cleaned, mounting and cable connections checked, and inverter and battery operation inspected. No issues found in this demo inspection. The attached AI-generated photo is illustrative; it is not evidence of an actual customer visit.",
          recommendations: hasIssue
            ? "Arrange an inverter fan inspection, keep ventilation unobstructed, and continue the scheduled cleaning visits."
            : "Keep rooftop access clear, avoid shading the panels, and keep inverter ventilation and the battery area clean.",
        }),
      });
      await signOut(technicianCookie);
      technicianCookie = "";
    } else if (!visit.photos.length) {
      throw new Error("A completed demo visit has no photo. Existing completed records were preserved.");
    }

    // Reuse only an unexpired, non-revoked link that belongs to this database.
    let link = links.find((entry) => {
      if (entry.visitId !== visitId) return false;
      const token = entry.url.split("/").at(-1) ?? "";
      const hash = createHash("sha256").update(token).digest("hex");
      return visit.reports.some((report) => report.tokenHash === hash && !report.revokedAt && report.expiresAt > new Date());
    });
    if (!link) {
      const report = await request<{ url: string }>(`/api/visits/${visitId}/report`, ownerCookie, { method: "POST" });
      link = { customer, visitId, url: report.url };
      links = [...links.filter((entry) => entry.visitId !== visitId), link];
      await writeFile(linksPath, JSON.stringify(links, null, 2) + "\n", { mode: 0o600 });
    }
    const token = link.url.split("/").at(-1);
    const report = await request<{ photos: Array<{ url: string }> }>(`/api/public/reports/${token}`, "");
    if (!report.photos.length) throw new Error("The sample report has no photo. No report UI was changed.");
    const photo = await fetch(new URL(report.photos[0].url, origin), { redirect: "error", signal: AbortSignal.timeout(30_000) });
    const bytes = new Uint8Array(await photo.arrayBuffer());
    if (!photo.ok || !photo.headers.get("Content-Type")?.startsWith("image/") || bytes.length < 1000) {
      throw new Error("The public report photo could not be downloaded.");
    }
    console.log(`Verified ${customer}'s public report opens without a login and includes a downloadable photo.`);
  }
  console.log("Two photo-report links are saved privately in .env.demo-reports.json.");
} catch (error) {
  // Never print raw response bodies, report tokens, passwords, or database URLs.
  if (error instanceof AppRequestError) console.error(`Photo seeding stopped: ${error.status} ${error.code}`);
  else console.error(error instanceof Error && error.name === "Error" ? error.message : error instanceof Error ? error.name : "Unknown error");
  process.exitCode = 1;
} finally {
  await Promise.all([signOut(technicianCookie), signOut(ownerCookie)]);
  await prisma.$disconnect();
}
