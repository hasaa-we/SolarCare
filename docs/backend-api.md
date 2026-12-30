# SolarCare: Backend and real API

> What the backend does, how a request flows through it, every endpoint, and the rules the code enforces.
> **The code is the source of truth.** If this document and the code disagree, the code wins; fix this document in the same pull request.
> The formal contract is `docs/openapi.yaml`; keep both in sync.
> Owner: Dev 2 (platform and backend). Last updated: 7 November 2026.

---

## 1. Overview and status

SolarCare has **no fake data left** in its `src/lib/*-api.ts` files: every screen talks to a real route handler, which talks to PostgreSQL on Neon (and, for photos, to private object storage).

| Area | Endpoints | Client file | Status |
|---|---|---|---|
| Registration and login | `/api/register`, `/api/auth/[...all]` | `auth-api.ts` | real |
| Customers | `/api/customers`, `/api/customers/:id` | `customers-api.ts` | real |
| Solar systems | `/api/systems` | `systems-api.ts` | real |
| Maintenance plans | `/api/plans` | `plans-api.ts` | real |
| Subscriptions (selling a plan, generating visits) | `/api/subscriptions` | `subscriptions-api.ts` | real |
| Technicians | `/api/technicians` | `technicians-api.ts` | real |
| Visits (list, assign, start, complete) | `/api/visits`, `/api/visits/:id`, `.../start`, `.../complete` | `visits-api.ts` | real |
| Photos | `/api/visits/:id/photos`, `/api/photos/:id` | `photos-api.ts` | real |
| Customer report (links, public page) | `/api/visits/:id/report`, `/api/reports/:id/revoke`, `/api/public/reports/:token` (+ photos) | `reports-api.ts` | real |
| Renewals | `/api/renewals` | `renewals-api.ts` | real |
| Overview numbers | `/api/dashboard` | `dashboard-api.ts` | real |

**Automated tests:** unit tests (`tests/unit`) and integration tests (`tests/integration`) that call the real route handlers against an isolated database, including the two-business isolation test. See `docs/testing.md`. They run on every pull request (`.github/workflows/ci.yml`).

---

## 2. How a request flows

```
Browser screen
  -> src/lib/*-api.ts            (typed functions; they call apiRequest)
  -> src/lib/api-client.ts       (fetch + unwrap { data } / { error })
  -> src/app/api/**/route.ts     (requireApiUser, Zod validation, shape the response)
  -> src/server/services/*       (permissions, business rules, DTO mapping)
  -> src/server/repositories/*   (the only code that touches Prisma)
  -> PostgreSQL (Neon)
                                 (photos: services -> src/server/storage/index.ts -> private bucket)
```

| Layer | Folder | Job | Never does |
|---|---|---|---|
| Route | `src/app/api/` | Authenticate, validate params/query/body with Zod, call one service function, return `ok()` / `fail()` | Business rules, Prisma |
| Service | `src/server/services/` | `assertOwner` / `assertTechnician`, business rules, convert rows to DTOs (dates to strings, Decimal to number) | Prisma, HTTP |
| Repository | `src/server/repositories/` | Prisma queries. **Every function takes `businessId` first** and puts it in the query | Permissions, business rules |
| Validator | `src/server/validators/` | Zod schemas shared by forms and routes (no `server-only`) | Anything server-only |
| Storage | `src/server/storage/index.ts` | The only code that knows the file-storage provider | Permissions, database |

Files per feature:

| Feature | Route(s) | Service | Repository | Validators |
|---|---|---|---|---|
| Customers | `api/customers/route.ts`, `api/customers/[id]/route.ts` | `customer.service.ts` | `customer.repository.ts` | `customer.ts`, `common.ts` |
| Systems | `api/systems/route.ts` | `system.service.ts` | `system.repository.ts` | `system.ts`, `system-query.ts` |
| Plans | `api/plans/route.ts` | `plan.service.ts` | `plan.repository.ts` | `plan.ts` |
| Subscriptions | `api/subscriptions/route.ts` | `subscription.service.ts` | `subscription.repository.ts` | `subscription.ts`, `subscription-query.ts` |
| Technicians | `api/technicians/route.ts` | `technician.service.ts` | `technician.repository.ts` | `technician.ts` |
| Visits | `api/visits/route.ts`, `[id]/route.ts`, `[id]/start/route.ts`, `[id]/complete/route.ts` | `visit.service.ts`, `visit.dto.ts` | `visit.repository.ts` | `visit.ts`, `visit-query.ts`, `common.ts` |
| Photos | `api/visits/[id]/photos/route.ts`, `api/photos/[id]/route.ts` | `photo.service.ts` | `photo.repository.ts` | `common.ts` (+ `src/lib/photos.ts`, `src/lib/photo-type.ts`) |
| Reports | `api/visits/[id]/report/route.ts`, `api/reports/[id]/revoke/route.ts`, `api/public/reports/[token]/route.ts`, `.../photos/[photoId]/route.ts` | `report.service.ts` | `report.repository.ts` | `report.ts`, `common.ts` |
| Renewals | `api/renewals/route.ts` | `renewal.service.ts` | `renewal.repository.ts` | none (no input) |
| Overview | `api/dashboard/route.ts` | `dashboard.service.ts` | `dashboard.repository.ts` | none (no input) |

Shared helpers: `src/server/errors.ts` (`AppError`, `handleRouteError`), `src/lib/api-response.ts` (`ok`, `fail`), `src/server/dates.ts` (UTC date conversion), `src/server/tokens.ts` (report token), `src/server/auth/session.ts` and `permissions.ts` (section 4).

---

## 3. Conventions

### Response shape

Success: `{ "data": ... }` with status 200 (or 201 when something was created). Failure: `{ "error": { "code": "...", "message": "..." } }`.

```ts
return ok(await customerService.list(user));          // 200
return ok(await customerService.create(user, body), 201);
return fail("VALIDATION_ERROR", "Invalid input", 400);
```

Services throw `new AppError(code, message, status)`. Every route handler ends with `catch (error) { return handleRouteError(error); }`. Unknown errors become a generic 500 `INTERNAL_ERROR`; the details stay in the server log. Exceptions to the envelope: the two image routes (they return the picture) and the Better Auth routes.

### Error codes

| Code | Status | Meaning |
|---|---|---|
| `VALIDATION_ERROR` | 400 | Invalid body, query or id (the first problem is returned) |
| `REGISTRATION_FAILED` | 400 | Better Auth rejected the owner sign-up (rolled back) |
| `TECHNICIAN_CREATION_FAILED` | 400 | Better Auth rejected the technician sign-up (rolled back) |
| `UNAUTHENTICATED` | 401 | Not signed in (or the user has no business) |
| `FORBIDDEN` | 403 | Signed in, but the role may not do this |
| `NOT_FOUND` | 404 | Does not exist, **or belongs to another business, or (technician) another technician's visit**. Also every invalid report link |
| `EMAIL_TAKEN` | 409 | An account with this email exists |
| `ALREADY_SUBSCRIBED` | 409 | The system already has a plan for those dates |
| `INVALID_TRANSITION` | 409 | The visit is not in a state that allows this change (also: adding a photo to a visit that is not in progress) |
| `VISIT_NOT_COMPLETED` | 409 | A report link can only be created for a completed visit |
| `PHOTO_LIMIT_REACHED` | 409 | A visit already has the maximum number of photos (6) |
| `INTERNAL_ERROR` | 500 | Unexpected error (details only in the server log) |

### Data rules

| Topic | Rule |
|---|---|
| Ids | `cuid` strings. Never trust one from the client: always combine it with `businessId` |
| Business | `businessId` always comes from the session (`requireApiUser()`), never from the body, query or URL |
| Calendar dates | `"YYYY-MM-DD"` strings in forms and DTOs. Stored in `@db.Date` columns and converted with UTC midnight by `src/server/dates.ts`. Never `new Date("2026-11-12")` in screens |
| Timestamps | ISO strings (`startedAt`, `completedAt`, `createdAt`) |
| Money | `Decimal(10,2)` in the database, **plain number in DTOs** (converted in the service with `.toNumber()`) |
| Empty optional text | The service stores `null`, never an empty string |
| Foreign ids from the client | A customer, system, plan or technician id sent in a body is checked against the session's business before use (404 if it is not found there) |
| Files | Only the storage key is saved, never an address. Photos are read through an authorized route |

---

## 4. Authentication and permissions in routes

```ts
export async function GET() {
  try {
    const user = await requireApiUser();            // throws UNAUTHENTICATED (401) if not signed in
    return ok(await customerService.list(user));    // the service checks the role and uses user.businessId
  } catch (error) {
    return handleRouteError(error);
  }
}
```

- `requireApiUser()` (`src/server/auth/session.ts`) is for **route handlers**: it throws instead of redirecting. Pages use `requireUser()` / `requireOwner()`, which redirect. It must be called **inside** the `try`.
- `assertOwner(user)` and `assertTechnician(user)` (`src/server/auth/permissions.ts`) are the first line of every service function that is role-restricted.
- Business and role come from the signed-in user (`AuthUser`: `id`, `name`, `email`, `role`, `businessId`). A user with no business never gets this far.
- The **public** report routes (`/api/public/...`) do not call `requireApiUser()`: the unguessable token in the URL is the only permission.

### Permission matrix

| Endpoint | OWNER | TECHNICIAN | Signed out |
|---|---|---|---|
| `POST /api/register`, `/api/auth/*` | public | public | public |
| Customers, systems, plans, subscriptions, technicians (all methods) | yes | 403 | 401 |
| `GET /api/renewals`, `GET /api/dashboard` | yes | 403 | 401 |
| `GET /api/visits`, `GET /api/visits/:id` | all visits of the business | only visits assigned to them | 401 |
| `PATCH /api/visits/:id` (assign) | yes | 403 | 401 |
| `POST /api/visits/:id/start`, `.../complete` | 403 | only their own assigned visit | 401 |
| `GET /api/visits/:id/photos`, `GET /api/photos/:id` | any photo of the business | only photos of their own visits | 401 |
| `POST /api/visits/:id/photos` | 403 | only their own visit, in progress | 401 |
| `GET` / `POST /api/visits/:id/report`, `POST /api/reports/:id/revoke` | yes | 403 | 401 |
| `GET /api/public/reports/:token` (+ photos) | public (valid link) | public (valid link) | public (valid link) |

### 404 versus 403

A guessed id from another business, or a technician asking for someone else's visit, gets **404** (the same answer as a missing id). 403 is only used when the caller's **role** is wrong. This is proven by `tests/integration/tenant-isolation.test.ts`.

---

## 5. Business rules the backend enforces

### Selling a plan (`subscriptionService.sell`)

1. Owner only. The system and the plan must belong to the owner's business (404 otherwise).
2. **No two plans may overlap on one system.** The service refuses (409 `ALREADY_SUBSCRIBED`) a sale whose dates overlap another ACTIVE subscription of the system. A **renewal** that starts on the day the old plan ends is allowed.
3. The subscription stores `priceSnapshot` (the plan's price at that moment) and `currency`. Later price changes never touch it, and revenue figures add up `priceSnapshot`.
4. `endDate` = start date + `durationMonths`.
5. The visits are generated **in the same transaction** as the subscription (`subscriptionRepo.createWithVisits`): both exist or neither does.

### Visit generation

- **The first visit is one interval after the start date.** Visit n is due at start + `intervalMonths` x n, for n = 1 to `floor(durationMonths / intervalMonths)`.
- Every date is computed from the **original start date**, never from the previous visit, so month-end days do not drift. Example: start 30 Nov 2026, every 3 months for 12 months gives 28 Feb 2027, 30 May 2027, 30 Aug 2027, 30 Nov 2027.
- The preview in the sell-plan dialog and the server use the **same functions** (`previewVisitDates`, `planEndDate` in `src/lib/schedule-preview.ts`), so what the owner saw is what is created.
- **Idempotent:** the unique key `(subscriptionId, sequenceNumber)` plus `createMany({ skipDuplicates: true })` mean running the generation again can never create a second copy of a visit.

### Visit lifecycle

| Change | Who | Endpoint | Guard (in the `where` of the update) |
|---|---|---|---|
| SCHEDULED to ASSIGNED, or reassign while ASSIGNED | OWNER | `PATCH /api/visits/:id` | status is SCHEDULED or ASSIGNED; the technician is a TECHNICIAN of the same business |
| ASSIGNED to IN_PROGRESS (sets `startedAt`) | assigned TECHNICIAN | `POST /api/visits/:id/start` | status is ASSIGNED and `technicianId` is the caller |
| IN_PROGRESS to COMPLETED (sets `completedAt`) | assigned TECHNICIAN | `POST /api/visits/:id/complete` | status is IN_PROGRESS and `technicianId` is the caller |

Each change is a guarded `updateMany` that includes the current status, so a double click or a stale screen cannot skip a step: it affects 0 rows and the service answers 409 `INVALID_TRANSITION`. `CANCELED` is in the schema but has no endpoint yet.

### Completing a visit

`POST /api/visits/:id/complete` saves, in **one transaction**, the 8 `ChecklistResult` rows, the visit's `summary` and `recommendations`, `completedAt`, and the `COMPLETED` status. The server rejects: a missing answer (exactly 8 are required), a repeated item, an unknown item key, and an `ISSUE` without a note. The 8 keys live in `src/lib/checklist.ts` (`panels_cleaned`, `panels_condition`, `mounting_secure`, `wiring_connections`, `inverter_status`, `battery_voltage`, `battery_terminals`, `earthing_breakers`). Never rename a key that is in use.

### Photos (`photoService`)

1. The browser shrinks the photo first (`resizeImage` in `src/lib/photos.ts`: at most 1600 px, JPEG).
2. `POST /api/visits/:id/photos` (multipart, field `file`): the caller must be a TECHNICIAN and the visit must be **their own and IN_PROGRESS** (404 / 409 otherwise).
3. The server refuses a file over 2 MB and reads the **real type from the first bytes** (JPEG, PNG or WebP; the type the browser claims is ignored). At most 6 photos per visit (409 `PHOTO_LIMIT_REACHED`).
4. The file is stored in the private bucket under `<businessId>/<visitId>/<random>.<ext>`, then the row is saved. If the row cannot be saved, the file is removed.
5. The picture is read only through `GET /api/photos/:id` (owner of the business, or the visit's own technician) or through the public report route while that link is valid.

### Customer reports (`reportService`)

- **Create** (`POST /api/visits/:id/report`, owner): the visit must be COMPLETED (409 `VISIT_NOT_COMPLETED`). The token is 256 random bits (`src/server/tokens.ts`) and is returned **once**, inside `url`. Only its SHA-256 hash is stored, with `expiresAt` (30 days). The report **freezes** the visit's summary and recommendations at that moment. A visit can have several links (`version`).
- **List** (`GET /api/visits/:id/report`): the links of a visit, never the tokens.
- **Revoke** (`POST /api/reports/:id/revoke`): sets `revokedAt`. Revoking twice gives the same result.
- **Public** (`GET /api/public/reports/:token`): looks the report up by the hash of the token. A **malformed, unknown, expired or revoked** link all answer the same 404 "This link is no longer valid". The answer has no ids, is `no-store`, and lists the checklist in the official order and the photos (served by the public photo route, which re-checks the link).
- The public page `/reports/[token]` is `noindex` and sends `no-referrer`.

### Renewals and overview numbers

- **Renewals** (`GET /api/renewals`): ACTIVE subscriptions whose `endDate` is within 60 days (`DUE_SOON`) or already passed (`EXPIRED`), **except** those whose system has a plan that ends later (already renewed). "Expired" is derived from `endDate`; no job changes the status. Due soon first (soonest first), then expired (most recently ended first).
- **Overview** (`GET /api/dashboard`): customers, systems, running plans (ACTIVE, started, not ended), plans sold this month, visits booked (all except canceled), completed and overdue, renewals due soon and expired, and the **monthly recurring revenue**: each running plan counts `priceSnapshot / durationMonths`, summed **per currency** (USD and LBP are never added together).

### Creating a technician (`technicianService.create`)

Same pattern as registration. The owner chooses name, email and a temporary password. Better Auth creates the account (`autoSignIn` is off, so the owner stays signed in), then the **server** sets `role = TECHNICIAN` and the owner's `businessId`. If any step fails the new user is deleted. The technician signs in at `/login` with those credentials; the owner shares them (no password reset in version one).

---

## 6. Endpoint reference

All endpoints except `/api/register`, `/api/auth/*` and `/api/public/*` require a signed-in user (401 otherwise). Bodies are JSON unless stated. The exact field rules are the Zod schemas in `src/server/validators/`, and `docs/openapi.yaml` lists every field.

### DTOs (what the endpoints return inside `data`)

```ts
CustomerDto     { id, name, phone, address | null, createdAt, systemCount }
SystemDto       { id, customerId, customerName, panelBrand/Model/Type/Count/Wattage, inverterBrand/Model/Type/PowerWatts/Count,
                  batteryBrand/Model/Type/Count/Voltage/CapacityAh (all nullable except inverterCount, batteryCount),
                  installedAt "YYYY-MM-DD", notes | null, createdAt }
PlanDto         { id, name, price (number), currency, intervalMonths, durationMonths, createdAt }
SubscriptionDto { id, solarSystemId, customerName, planId, planName, startDate, endDate, priceSnapshot (number), currency,
                  status "ACTIVE" | "EXPIRED" | "CANCELED", visitCount }
TechnicianDto   { id, name, email }
VisitDto        { id, subscriptionId, customerId, customerName, customerPhone, customerAddress | null, planName,
                  sequenceNumber, totalVisits, dueDate, status, technicianId | null, technicianName | null,
                  startedAt | null, completedAt | null, summary | null }
PhotoDto        { id, visitId, url ("/api/photos/<id>"), contentType, sizeBytes, createdAt }
ReportLinkDto   { reportId, version, url ("/reports/<token>", shown once), expiresAt }
ReportVersionDto{ id, version, createdAt, expiresAt, revokedAt | null }
PublicReportDto { businessName, businessPhone | null, customerName, planName, sequenceNumber, totalVisits, completedAt,
                  technicianName | null, summary, recommendations | null,
                  checklist [{ itemKey, status, notes | null }], photos [{ id, url }] }
RenewalDto      { subscriptionId, solarSystemId, customerId, customerName, customerPhone, planName, endDate, daysLeft,
                  priceSnapshot, currency, state "DUE_SOON" | "EXPIRED" }
DashboardStatsDto { customers, systems, activePlans, plansSoldThisMonth, visitsBooked, visitsCompleted, visitsOverdue,
                    renewalsDueSoon, renewalsExpired, monthlyRecurringRevenue [{ currency, amount }] }
```

The TypeScript definitions are in the matching `src/lib/*-api.ts` files.

### Registration and login

| Endpoint | Notes |
|---|---|
| `POST /api/register` | Public. Creates the Business and its OWNER. See `docs/authentication.md` |
| `/api/auth/[...all]` | Better Auth (sign-in, get-session, sign-out). `/api/auth/sign-up/email` is blocked (404) |

### Customers (OWNER)

| Endpoint | Request | Success | Errors |
|---|---|---|---|
| `GET /api/customers` | none | 200 `CustomerDto[]`, newest first | 401, 403 |
| `POST /api/customers` | `{ name, phone, address? }` | 201 `CustomerDto` | 400, 401, 403 |
| `GET /api/customers/:id` | none | 200 `CustomerDto` | 400, 401, 403, 404 |

### Solar systems (OWNER)

| Endpoint | Request | Success | Errors |
|---|---|---|---|
| `GET /api/systems` | optional `?customerId=` | 200 `SystemDto[]`, newest first | 400, 401, 403 |
| `POST /api/systems` | the `systemSchema` body: `customerId`, `installedAt`, `inverterCount`, `batteryCount`, plus optional panel, inverter and battery fields and `notes` | 201 `SystemDto` | 400, 401, 403, 404 (`customerId` is not a customer of this business) |

### Maintenance plans (OWNER)

| Endpoint | Request | Success | Errors |
|---|---|---|---|
| `GET /api/plans` | none | 200 `PlanDto[]` | 401, 403 |
| `POST /api/plans` | `{ name, price, currency, intervalMonths, durationMonths }` (the duration must be at least the interval) | 201 `PlanDto` | 400, 401, 403 |

### Subscriptions (OWNER)

| Endpoint | Request | Success | Errors |
|---|---|---|---|
| `GET /api/subscriptions` | optional `?solarSystemId=` | 200 `SubscriptionDto[]` | 400, 401, 403 |
| `POST /api/subscriptions` | `{ solarSystemId, planId, startDate }` | 201 `{ subscription: SubscriptionDto, visits: VisitDto[] }` | 400, 401, 403, 404 (system or plan), 409 `ALREADY_SUBSCRIBED` |

### Technicians (OWNER)

| Endpoint | Request | Success | Errors |
|---|---|---|---|
| `GET /api/technicians` | none | 200 `TechnicianDto[]` | 401, 403 |
| `POST /api/technicians` | `{ name, email, password }` | 201 `TechnicianDto` | 400 (also `TECHNICIAN_CREATION_FAILED`), 401, 403, 409 `EMAIL_TAKEN` |

### Visits

| Endpoint | Role | Request | Success | Errors |
|---|---|---|---|---|
| `GET /api/visits` | OWNER, TECHNICIAN | optional `?assignedToMe=true` | 200 `VisitDto[]`, soonest first. Owner: all; technician: only their own | 400, 401 |
| `GET /api/visits/:id` | OWNER, TECHNICIAN | none | 200 `VisitDto` | 400, 401, 404 |
| `PATCH /api/visits/:id` | OWNER | `{ technicianId }` | 200 `VisitDto` (status ASSIGNED) | 400, 401, 403, 404 (visit or technician), 409 `INVALID_TRANSITION` |
| `POST /api/visits/:id/start` | TECHNICIAN | none | 200 `VisitDto` (status IN_PROGRESS) | 400, 401, 403, 404, 409 `INVALID_TRANSITION` |
| `POST /api/visits/:id/complete` | TECHNICIAN | `{ results: [{ itemKey, status, notes? }] x 8, summary, recommendations? }` where status is `OK`, `ISSUE` or `NOT_APPLICABLE` | 200 `VisitDto` (status COMPLETED) | 400, 401, 403, 404, 409 `INVALID_TRANSITION` |

Differences from the first plan: the separate `POST /api/visits/:id/checklist` does not exist (the checklist is saved by `complete`, in one transaction); `start`, `GET /api/customers/:id`, `GET /api/subscriptions`, the technicians endpoints, the report list and revoke, the photo routes, the public routes, and `GET /api/dashboard` were added.

### Photos

| Endpoint | Role | Request | Success | Errors |
|---|---|---|---|---|
| `GET /api/visits/:id/photos` | OWNER, TECHNICIAN (own visit) | none | 200 `PhotoDto[]`, oldest first | 400, 401, 404 |
| `POST /api/visits/:id/photos` | TECHNICIAN (own visit, IN_PROGRESS) | multipart form, field `file` | 201 `PhotoDto` | 400 (not a JPEG, PNG or WebP, or over 2 MB), 401, 403, 404, 409 (`INVALID_TRANSITION`, `PHOTO_LIMIT_REACHED`) |
| `GET /api/photos/:id` | OWNER, TECHNICIAN (own visit) | none | 200 the image (not JSON), `Cache-Control: private` | 400, 401, 404 |

### Customer reports

| Endpoint | Role | Request | Success | Errors |
|---|---|---|---|---|
| `POST /api/visits/:id/report` | OWNER | none | 201 `ReportLinkDto` | 400, 401, 403, 404, 409 `VISIT_NOT_COMPLETED` |
| `GET /api/visits/:id/report` | OWNER | none | 200 `ReportVersionDto[]`, newest first | 400, 401, 403, 404 |
| `POST /api/reports/:id/revoke` | OWNER | none | 200 `ReportVersionDto` | 400, 401, 403, 404 |
| `GET /api/public/reports/:token` | public | none | 200 `PublicReportDto` (`Cache-Control: no-store`) | 404 (every invalid link) |
| `GET /api/public/reports/:token/photos/:photoId` | public | none | 200 the image (`no-store`) | 404 |

### Renewals and overview (OWNER)

| Endpoint | Request | Success | Errors |
|---|---|---|---|
| `GET /api/renewals` | none | 200 `RenewalDto[]` (due soon, then expired) | 401, 403 |
| `GET /api/dashboard` | none | 200 `DashboardStatsDto` | 401, 403 |

---

## 7. Browser side

- `src/lib/api-client.ts` exports `apiRequest<T>(url, init)`. It sends the request (same-origin, the session cookie goes along), unwraps `{ data }`, turns `{ error }` into `{ ok: false, message, status }`, answers a network failure with a friendly message, and **redirects to `/login` on a 401**. A `FormData` body (photo upload) is sent without a JSON content type, so the browser can add the file boundary.
- Each `src/lib/*-api.ts` file keeps the same function names and DTO types the screens were built on:
  - **Lists** (`listCustomers`, `listSystems`, `listPlans`, ...) return an array; on failure they return `[]` and log the error.
  - **Single reads** (`getCustomer`, `getVisit`) return the DTO or `null`.
  - **Changes** (`createCustomer`, `sellPlan`, `assignVisit`, `uploadVisitPhoto`, ...) return `ApiResult<T>`: `{ ok: true, data }` or `{ ok: false, message }`. Screens show `message` in a toast.
- Screens never call `fetch` themselves and never see `Decimal` or `Date` objects.

---

## 8. How to add a new endpoint

1. **Validator** in `src/server/validators/` (Zod; no `server-only`). Add a query schema if the route has query parameters, and use `idParamSchema` (`common.ts`) for `:id`.
2. **Repository function** in `src/server/repositories/`: `businessId` first, in the `where`. Use `findFirst({ where: { id, businessId } })`, never `findUnique({ where: { id } })`. Use `select` to return only what the screen needs.
3. **Service function** in `src/server/services/`: `assertOwner` or `assertTechnician` first, check every foreign id against the business, apply the rules, convert the row to a DTO.
4. **Route** in `src/app/api/...`: copy `api/customers/route.ts`. `requireApiUser()` inside the `try`, validate, call the service, `ok()` / `fail()`, `handleRouteError`. In Next.js 16 `params` is a Promise: `await params`.
5. **Client function** in the matching `src/lib/*-api.ts` using `apiRequest`; keep the DTO type next to it.
6. **Docs:** add the endpoint to section 6 here, to `docs/openapi.yaml` and to `PROJECT_CONTEXT.md` section 8. If the schema changed, follow `docs/database-schema.md` section 11 and update `docs/erd.md`.
7. **Tests:** add a case to `tests/integration/tenant-isolation.test.ts` (another business's id must answer 404; the wrong role 403), and a unit test for any pure business rule.

---

## 9. Testing

**Automated** (`docs/testing.md`):

| Check | Where | Expected |
|---|---|---|
| Company A cannot read, list, change or create anything with company B's ids | `tenant-isolation.test.ts` | 404 or an empty list every time |
| Technician only reaches their own visits; wrong role | `tenant-isolation.test.ts` | 404 / 403 |
| Selling a plan: month-end dates, price snapshot, no duplicate visits, overlap and renewal | `business-rules.test.ts` | as described in section 5 |
| Visit lifecycle, checklist rules | `business-rules.test.ts` | 409 `INVALID_TRANSITION`, 400 for an Issue without a note |
| Report link works without sign-in; wrong, revoked and expired links look the same | `business-rules.test.ts` | 404 |
| Visit dates, overdue, active plan, validators, photo type | `tests/unit/` | pure functions |

**By hand** (only what the tests do not cover): sign-in and the technician login flow, photo upload and the real bucket, the pages on a phone. Use two browser windows: the owner in a normal window, the technician (or a second company) in a private window.

PowerShell session for API calls (with `npm run dev` running; use any account you registered):

```powershell
$h = @{ Origin = "http://localhost:3000" }
Invoke-WebRequest -UseBasicParsing -Method Post -Uri http://localhost:3000/api/auth/sign-in/email -ContentType "application/json" -Headers $h -Body '{"email":"you@example.com","password":"12345678"}' -SessionVariable s | Out-Null
try { Invoke-RestMethod -Uri http://localhost:3000/api/customers -WebSession $s } catch { $_.Exception.Response.StatusCode.value__; $_.ErrorDetails.Message }
```

---

## 10. Known limitations and to-do

| Item | Notes |
|---|---|
| Production setup | The `production` Neon branch, its bucket and the per-environment variables are described in `docs/deployment.md`; confirm they are done before the demo |
| No rate limiting | `/api/register`, login, `/api/technicians` and the public report routes are open to repeated calls. The report token has 256 bits, so guessing is not realistic, but add limits before real companies use it |
| No password reset or change | Needs an email provider. The owner shares the technician's temporary password |
| Visit cancel | `CANCELED` has no endpoint |
| Overlapping plans | Checked in the service, not by the database. Two sales at the same instant for the same system could both pass. Acceptable for the MVP; fix with an exclusion constraint or a locked transaction |
| Frozen report | A report is a copy of the findings at creation. Editing a visit later does not update links that already exist |
| Unexpected Prisma errors | A database constraint error that is not caught becomes a generic 500. The service checks (customer, system, plan, technician belong to the business) stop the expected cases first |
| Photo storage is a beta product | All provider code is in `src/server/storage/index.ts`; it uses the standard S3 API |
| One business per user | `user.businessId` is a single value |
| Lists return `[]` on error | `list*` functions hide a failure behind an empty list (it is logged in the browser console). Screens cannot tell "empty" from "failed" yet |
| Sign-in is not in the automated tests | The integration tests replace `requireApiUser()`; sign-in is a manual test |

## 11. Optional read-only ChatGPT MCP

The new connection is **off by default** (`SOLARCARE_MCP_ENABLED=false`) until its OAuth migration is applied. Full setup, tool inputs, scopes, permissions and verification: [chatgpt-mcp.md](./chatgpt-mcp.md).

| Method | Path | Authentication | Purpose |
|---|---|---|---|
| POST | `/api/mcp` | Public protocol discovery; OAuth bearer token with `solarcare:read` for data | Stateless MCP JSON-RPC; anonymous tool calls prompt sign-in without reading records; owners read their business, technicians only assigned visits |
| GET | `/api/mcp` | OAuth challenge | 401 when unauthenticated; 405 after authentication (no persistent MCP sessions) |
| OPTIONS | `/api/mcp` | Public, allowed origins only | CORS preflight |
| GET | `/.well-known/oauth-protected-resource` and `/api/mcp` suffix | Public | RFC 9728 resource metadata |
| GET | `/.well-known/oauth-authorization-server` and `/api/auth` suffix | Public | OAuth authorization-server discovery |
| GET | `/.well-known/openid-configuration` and `/api/auth` suffix | Public | OIDC discovery |

Better Auth owns `/api/auth/oauth2/*` (authorization, signed consent, PKCE token exchange, refresh and revocation) and `/api/auth/jwks`. The two connection pages are `/connect/chatgpt/sign-in` (public login) and `/connect/chatgpt/consent` (signed-in staff). `GET /api/auth/token` is disabled so session JWTs cannot be confused with access tokens. Anonymous client registration and browser resource/client administration are disabled. ChatGPT client metadata is discovered through CIMD.

**Protocol exception:** MCP responses use standard MCP JSON-RPC / SSE, not the REST `{ data }` envelope. Initialization and tool discovery are public; calling any tool without a token returns `isError` and `_meta["mcp/www_authenticate"]` to trigger account linking, without querying account or business data. Supplied credentials are always verified before resolving the current `AuthUser`; invalid credentials never fall back to anonymous discovery, and browser cookies alone do not authorize records. Each record read still goes through service permissions and tenant-scoped repositories. All tools are read-only. The profile tool exposes a strict output schema with the immutable staff account ID, display name and role label. Token errors return 401/403 with `WWW-Authenticate`; foreign records return a sanitized MCP tool error with `NOT_FOUND`. There is no generic query executor or write tool.
