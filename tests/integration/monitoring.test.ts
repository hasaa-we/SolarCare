import { afterAll, beforeAll, expect, it } from "vitest";
import { GET as overview } from "@/app/api/monitoring/route";
import { POST as ingest } from "@/app/api/monitoring/readings/route";
import { DELETE as revoke, POST as pair } from "@/app/api/systems/[id]/monitoring/route";
import { createCompany, deleteCompany, seedCompanyData, signInAs, withParams, type TestCompany } from "./helpers";

let company: TestCompany;
let foreign: TestCompany;
let systemId: string;
const setupRequest = () => new Request("https://solarcare.test", { method: "POST", headers: { "X-SolarCare-Setup": "1" } });
beforeAll(async () => {
  company = await createCompany("monitor");
  foreign = await createCompany("other");
  systemId = (await seedCompanyData(company)).systemId;
});
afterAll(async () => {
  if (company) await deleteCompany(company.businessId);
  if (foreign) await deleteCompany(foreign.businessId);
});

it("pairs assigned equipment, isolates companies, ignores older readings and revokes the credential", async () => {
  const ctx = withParams({ id: systemId });
  signInAs(foreign.owner);
  expect((await pair(setupRequest(), ctx)).ok).toBe(false);
  signInAs(foreign.technician);
  expect((await pair(setupRequest(), ctx)).ok).toBe(false);
  signInAs(company.technician);
  const response = await pair(setupRequest(), ctx);
  expect(response.status).toBe(201);
  const { data: { token } } = await response.json();
  expect((await pair(setupRequest(), ctx)).status).toBe(409);
  expect((await overview()).status).toBe(403);
  const sample = {
    observedAt: new Date(Date.now() - 3000).toISOString(), status: "fault", pvWatts: 0,
    alarms: [{ component: "inverter", severity: "fault", code: "17", message: "Cooling fan fault" }],
  };
  function upload(body: unknown, credential = token) {
    return ingest(new Request("https://solarcare.test/api/monitoring/readings", {
      method: "POST", headers: { Authorization: "Bearer " + credential }, body: JSON.stringify(body),
    }));
  }
  expect((await upload(sample, "invalid")).status).toBe(401);
  expect((await upload({ ...sample, systemId })).status).toBe(400);
  expect((await upload({ ...sample, observedAt: "2099-01-01T00:00:00Z" })).status).toBe(400);
  expect(await (await upload(sample)).json()).toEqual({ data: { updated: true } });
  expect(await (await upload(sample)).json()).toEqual({ data: { updated: false } });
  expect(await (await upload({ ...sample, observedAt: "2020-01-01T00:00:00Z", alarms: [] })).json()).toEqual({ data: { updated: false } });
  signInAs(foreign.owner);
  expect(await (await overview()).json()).toEqual({ data: [] });
  await revoke(setupRequest(), ctx);
  signInAs(company.owner);
  expect(await (await overview()).json()).toMatchObject({ data: [{ id: systemId, snapshot: sample }] });
  expect((await revoke(setupRequest(), ctx)).ok).toBe(true);
  expect((await upload(sample)).status).toBe(401);
  expect(await (await overview()).json()).toEqual({ data: [] });
});
