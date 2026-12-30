# SolarCare: Project Context

> **Purpose:** the single source of truth about SolarCare for teammates and AI assistants (Claude, Copilot, etc.). Read it fully before suggesting or generating code.
> **Last updated:** 7 November 2026. Keep section 12 ("Current status") up to date.
> The real backend (every endpoint, rule and error code) is documented in `docs/backend-api.md`; the formal contract is `docs/openapi.yaml`.
> Other references: `docs/erd.md` (data model picture), `docs/testing.md`, `docs/deployment.md`, `docs/requirements.md`.
> **Never put secrets in this file** (passwords, connection strings, tokens). Variable *names* only.

---

## 1. What we are building

**SolarCare** is a multi-tenant SaaS for companies that install and maintain **residential solar systems in Lebanon**.

**The pain:** home solar spread across Lebanon after the power crisis, but installers rarely follow up. Panel cleaning and battery checks get missed, and the installer loses recurring revenue.

**Version one must:**

- Keep customers and their installed systems (panels, inverter, batteries, install date).
- Sell maintenance plans and generate their visits automatically.
- Give technicians a phone-friendly checklist with photos.
- Send customers a secure, read-only visit report link.
- Track plan renewals.

**Outcome to prove (pilot):** maintenance visits booked and completed, plans sold or renewed, and monthly recurring-revenue equivalent. Reliability goals: no duplicate scheduled visits and no cross-business data exposure.

**Hard scope boundary (NOT in version one):** live inverter telemetry, automatic battery diagnostics, customer login, Arabic localization, payment gateway.

**Stretch / scored but not required:** test-mode checkout (Whish Money or Stripe test mode), Arabic interface, customer alert when a visit finds a weak battery.

### Competition context

- Two-developer team, **beginners**. Review happens after **8 November 2026**. Target readiness: **7 November 2026**.
- Definition of done: live public URL deployed by a CI pipeline that runs tests on every pull request; Next.js route handlers in TypeScript + Prisma with repository layer separate from service layer and validation on every route; multi-business with a test proving one business cannot read another's data; sign-in with at least two roles; comfortable on a phone; README (setup, architecture, key decisions) + FR/NFR one-pager + ERD + OpenAPI contract; unit tests on business logic and integration tests on main endpoints; a 3-minute demo video plus a 60-second backup.
- After the demo, real solar companies are expected to try the product. Production-readiness matters, but **finishing the project comes first**.

---

## 2. Users and roles

| Persona | Access | Main actions |
|---|---|---|
| **OWNER** (company owner) | Full access to their own business only | Company setup, customers, systems, plans, subscriptions, visits, technician assignment, renewals, reports |
| **TECHNICIAN** | Only visits assigned to them | My visits, job details, checklist, attach photos, submit findings, mark visit completed. Cannot change prices or company settings |
| **Customer** | No account | Opens a secure, read-only report link (tasks, findings, photos, recommendations). Link is high-entropy, expiring, revocable |

Most owners will only ever open the app on a phone, and technicians work on rooftops. **Mobile-first UI is a requirement, not a nice-to-have.**

---

## 3. Tech stack (decided)

| Layer | Choice | Notes |
|---|---|---|
| Framework | **Next.js 16 (App Router) + TypeScript** | React 19. Created with `create-next-app` using `src/` dir and alias `@/*`. **Cache Components: off. React Compiler: off.** |
| Styling / UI | **Tailwind CSS v4 + shadcn/ui (Radix UI, "Nova" preset)** | Radix variant means `asChild`, not Base UI's `render` prop. Toasts: **Sonner**. Icons: lucide-react |
| Forms / validation | **Zod 4** + `react-hook-form` + `@hookform/resolvers` | Zod schemas live in `src/server/validators/` and are reused by forms |
| Database | **PostgreSQL on Neon** (free plan, AWS Frankfurt `eu-central-1`, Postgres 18) | Branches: `production` (default, keep clean for demo) and `dev` (day-to-day work) |
| ORM | **Prisma 7** (7.10.x) | `prisma.config.ts`, driver adapter `@prisma/adapter-pg`, generated client in `src/generated/prisma` (gitignored) |
| Auth | **Better Auth** (self-hosted in the app, Prisma adapter) | NOT Neon's managed Better Auth / Neon Auth |
| Dates | `date-fns` | `addMonths` clamps month-end dates, which the scheduler relies on |
| Tests | **Vitest** (unit in `tests/unit`, integration in `tests/integration`) | Integration tests call the real route handlers against an isolated database (`TEST_DATABASE_URL`). See `docs/testing.md` |
| CI | **GitHub Actions** on every pull request | Lint, typecheck, unit tests, production build, and integration tests on a throw-away PostgreSQL service. `.github/workflows/ci.yml` |
| Hosting | **Vercel Hobby** | Deployed from GitHub: a push to `main` deploys to Production, pull requests get Preview deployments. Variables per environment: see `docs/deployment.md` |
| Photo storage | **Neon Object Storage** (S3 compatible, private bucket) | Behind one file, `src/server/storage/index.ts`, using the AWS SDK. It is a beta product and storage is per Neon branch (see the decisions below) |

Dev environment: Windows + PowerShell, **Node 24**, npm.

### Decisions and why

| Decision | Reason |
|---|---|
| Not Railway | New signups were paused after a security incident (Oct 2026) |
| Free tiers first, paid plans after the demo | Priority is finishing. Real customer data must wait until paid plans: Vercel Hobby is non-commercial only, and free tiers have hard limits |
| Neon over Supabase | Supabase free projects pause after ~1 week of inactivity (review happens after 8 Nov), and its direct connection uses IPv6 which often fails locally |
| Self-hosted Better Auth, not Neon's managed one | We need custom user fields (`role`, `businessId`) and a custom signup flow |
| Neon Object Storage for photos (not Vercel Blob) | S3 compatible, so it is portable; same project and region as the database; private buckets; the free plan includes 5 GB. It is in **beta**, so all storage code stays in `src/server/storage/index.ts` and can be swapped. Variables are `STORAGE_*`, because Vercel reserves `AWS_REGION` and `AWS_SECRET_ACCESS_KEY` |
| Deploy through Vercel's Git integration, no release job | Users do not download a build, Vercel serves the app. CI blocks bad code from `main`; migrations are run by hand (`prisma migrate deploy`) before merging a pull request that adds one |
| Report links: random token, only its hash stored, 30-day expiry, revocable | A copy of the database cannot open a report. The report freezes the findings at creation |
| Later option: DigitalOcean (App Platform + Managed Postgres 18 + Spaces) | About $25 to $30/month. Moving is easy if we keep plain Postgres and store photo *keys*, not URLs |

**Keep things portable:** use plain Postgres (`pg` + adapter), no Neon-specific features, all configuration in environment variables, photo `storageKey` in the database (never full URLs).

---

## 4. Architecture and layering

Request flow, always in this order:

```
Browser -> Next.js route handler (Zod validation)
        -> service layer (business rules + permissions)
        -> repository layer (Prisma only)
        -> PostgreSQL
```

- **Never put domain logic in `route.ts`.** Route handlers only parse and validate input, call a service, and shape the response.
- **Services** enforce roles, ownership and business rules. **Repositories** are the only code that touches Prisma.
- Every file under `src/server/` starts with `import "server-only";`, **except `src/server/validators/`**: those are pure Zod schemas shared with the browser forms, so they must not import `server-only` or any server code.
- API response shape (decided, in `src/lib/api-response.ts`): success `{ data }`, error `{ error: { code, message } }`. Services throw `AppError(code, message, status)`; every route catches with `handleRouteError`.
- Browser code never calls `fetch` on its own: the `src/lib/*-api.ts` files do it through `src/lib/api-client.ts`, so the screens only know the DTO types.

### Folder structure

```
solarcare/
├─ prisma/ (schema.prisma, migrations/, seed.ts)
├─ prisma.config.ts
├─ src/
│  ├─ app/
│  │  ├─ (marketing)/layout.tsx, page.tsx  # public landing page at "/" (own layout: navbar + footer)
│  │  ├─ (auth)/layout.tsx, login, register
│  │  ├─ (dashboard)/dashboard, customers, systems, plans, visits, renewals, team, technician
│  │  ├─ reports/[token]/page.tsx        # public customer report
│  │  └─ api/ auth/[...all], register, customers, systems, plans, subscriptions, technicians, visits (+ start, complete, photos, report), photos, reports/[id]/revoke, renewals, dashboard, public/reports/[token] (+ photos/[photoId])
│  ├─ components/ (ui/ = shadcn, landingPage/, auth/, layout/, feature folders)
│  ├─ styles/ (globals.css, landing.css)  # landing.css must be scoped to the landing page
│  ├─ lib/ (utils.ts, auth-client.ts, api-client.ts, api-response.ts, *-api.ts, plans.ts, equipment.ts, checklist.ts, visits.ts, subscriptions.ts, schedule-preview.ts, renewals.ts, photos.ts, photo-type.ts)
│  ├─ server/
│  │  ├─ auth/        # Better Auth config; session.ts (getSession / requireUser / requireApiUser); permissions.ts (assertOwner / assertTechnician)
│  │  ├─ db/prisma.ts # Prisma client singleton
│  │  ├─ dates.ts     # UTC helpers for calendar dates (toDay / dayToDate / todayDate)
│  │  ├─ errors.ts    # AppError + handleRouteError
│  │  ├─ tokens.ts    # report token: random generation and SHA-256 hash
│  │  ├─ repositories/, services/, validators/
│  │  └─ storage/     # the only file that knows the file-storage provider (Neon Object Storage, S3 API)
│  └─ generated/prisma/                  # gitignored, created by `prisma generate`
├─ tests/ (unit/, integration/, stubs/)           # + vitest.config.ts and vitest.integration.config.ts at the root
├─ docs/ (PROJECT_CONTEXT.md, requirements.md, erd.md, openapi.yaml)
├─ .github/workflows/ci.yml
└─ .env.example
```

Create folders only when they get their first file.

---

## 5. Multi-tenancy and security rules (non-negotiable)

1. **Business identity always comes from the authenticated server session.** Never trust a `businessId` sent by the client.
2. **Every repository function takes `businessId` as its first argument** and scopes the query with it. Use `findFirst({ where: { id, businessId } })`, not `findUnique({ where: { id } })`.
3. Check **role and ownership in the service layer.**
4. **Guard nested associations:** a subscription cannot point to a plan or system from another business. In the schema, `SolarSystem` uses a composite relation `(customerId, businessId)`, so the database itself rejects a customer from another business.
5. Technicians can only view and update visits **assigned to them.**
6. Customer report links: unguessable token, **store only `tokenHash`**, with `expiresAt` and revocation.
7. Photos: private storage, validate type and size, authorize the visit association, serve through an authorized route.
8. Validate every route's params, query and body with Zod.
9. **Must-have test:** create Business A and B, authenticate as A, then try B's customer, visit and photo IDs. Expect not-found or forbidden every time. Automated: `tests/integration/tenant-isolation.test.ts`.
10. **Every route handler** calls `requireApiUser()` inside its `try` block and passes the user to a service. **Every service function** starts with `assertOwner(user)` or `assertTechnician(user)` (from `src/server/auth/permissions.ts`), except the visit read functions, which scope by role instead (technicians only see visits assigned to them).
11. A foreign id (another business's, or another technician's visit) answers **404, not 403**, so the existence of other businesses' data is never revealed.

---

## 6. Authentication design (Better Auth)

- Email + password, Prisma adapter (`provider: "postgresql"`), `nextCookies()` plugin for Server Components.
- Extra user fields `role` (`OWNER | TECHNICIAN`) and `businessId`, configured with `input: false` so clients can never set them.
- **Registration** creates the Business and its OWNER user together, server-side. Schema default role is `TECHNICIAN` (least privilege); registration sets `OWNER` explicitly.
- **Technicians** are created by the owner on the server, with `businessId` taken from the owner's session. **Implemented:** `POST /api/technicians` (`technician.service.ts`): Better Auth creates the account (no auto sign-in, so the owner stays signed in), then the server sets role `TECHNICIAN` and the owner's business; the new user is deleted if anything fails. The owner chooses the temporary password and shares it (no password reset in version one).
- Protect pages with a session check (Next.js 16 renamed `middleware` to `proxy`; verify in the Next docs), but **real authorization always happens in the service layer.**
- Later: password reset by email needs an email provider.
- **Status: implemented and verified by hand (1 Nov 2026).** Registration is `POST /api/register` (creates Business + OWNER, rolls back on failure); login and sessions go through Better Auth at `/api/auth/[...all]`. Public sign-up (`/api/auth/sign-up/email`) is blocked on purpose. Server code gets the current user from `requireUser()` / `getCurrentUser()` in `src/server/auth/session.ts` (returns `null` for a user without a business). Full details: `docs/authentication.md`. Route handlers use `requireApiUser()` (throws `UNAUTHENTICATED`, 401, instead of redirecting); pages use `requireUser()` / `requireOwner()`.

---

## 7. Data model

Source of truth: `prisma/schema.prisma`; detailed reference in `docs/database-schema.md` and `docs/solarcare-erd.png`. All entities below are migrated (migrations `init`, `add-equipment-details` and `add-visit-findings`).

| Table | Key fields | Status |
|---|---|---|
| `user`, `session`, `account`, `verification` | Better Auth tables. `user` also has `role`, `businessId` | done |
| `Business` | id, name, email, phone, createdAt | done |
| `Customer` | id, businessId, name, phone, address. `@@unique([id, businessId])` | done |
| `SolarSystem` | id, businessId, customerId, installedAt, notes, plus equipment: panel brand/model/**type**/count/wattage; inverter brand/model/**type**/**powerWatts**/count; battery brand/model/**type**/count/voltage/capacityAh. Types are enums (dropdowns); brand and model are free text. Totals (kW, kWh) are computed, never stored | done |
| `MaintenancePlan` | id, businessId, name, price (Decimal), currency, intervalMonths, durationMonths | done |
| `Subscription` | id, businessId, solarSystemId, planId, startDate/endDate, **priceSnapshot**, currency, status. Optional per system: a plan is only sold if the customer wants one | done |
| `MaintenanceVisit` | id, businessId, subscriptionId, technicianId, dueDate, status, startedAt, completedAt, **sequenceNumber**, **summary** and **recommendations** (the technician's findings, written when the visit is completed) | done |
| `ChecklistResult` | id, businessId, visitId, itemKey, status (OK / ISSUE / NOT_APPLICABLE), notes. Valid `itemKey` values are constants in code | done |
| `VisitPhoto` | id, businessId, visitId, **storageKey**, contentType, sizeBytes, createdAt | done |
| `VisitReport` | id, businessId, visitId, version, summary, recommendations, tokenHash, expiresAt, revokedAt | done |

Relationships: Business has many Users, Customers, Plans. Customer has many Systems. System has many Subscriptions. Plan is bought in many Subscriptions. Subscription has many Visits. Visit belongs to an assigned User and has ChecklistResults, Photos and one or more report versions.

Constraints: `businessId` on all business-owned data; **unique `(subscriptionId, sequenceNumber)`** to prevent duplicate generated visits.

---

## 8. API contract

Full details (roles, request and response bodies, error codes): **`docs/backend-api.md`**. `docs/openapi.yaml` is the formal contract (written from it).

| Method | Endpoint | Role | Purpose | Status |
|---|---|---|---|---|
| POST | `/api/register` | public | Register a company and its OWNER | real |
| any | `/api/auth/[...all]` | public | Better Auth: sign-in, session, sign-out (public sign-up blocked) | real |
| GET / POST | `/api/customers` | OWNER | List / create customers | real |
| GET | `/api/customers/:id` | OWNER | One customer | real |
| GET / POST | `/api/systems` (`?customerId=`) | OWNER | List / register solar systems | real |
| GET / POST | `/api/plans` | OWNER | List / create maintenance plans | real |
| GET / POST | `/api/subscriptions` (`?solarSystemId=`) | OWNER | List / **sell a plan to a system and generate its visits** | real |
| GET / POST | `/api/technicians` | OWNER | List / create technician accounts | real |
| GET | `/api/visits` (`?assignedToMe=true`) | OWNER, TECHNICIAN | Owner: all visits. Technician: only their own | real |
| GET | `/api/visits/:id` | OWNER, TECHNICIAN | One visit (technician: only if assigned to them) | real |
| PATCH | `/api/visits/:id` | OWNER | Assign a technician | real |
| POST | `/api/visits/:id/start` | TECHNICIAN | ASSIGNED to IN_PROGRESS | real |
| POST | `/api/visits/:id/complete` | TECHNICIAN | Save checklist + findings and complete the visit | real |
| GET / POST | `/api/visits/:id/photos` | OWNER, TECHNICIAN | List photos / the assigned technician uploads one (visit in progress, max 6, 2 MB, real file type checked) | real |
| GET | `/api/photos/:id` | OWNER, TECHNICIAN | The picture itself through an authorized route (storage is private) | real |
| GET / POST | `/api/visits/:id/report` | OWNER | List report links / create a new one for a COMPLETED visit (token shown once) | real |
| POST | `/api/reports/:id/revoke` | OWNER | Switch a report link off | real |
| GET | `/api/public/reports/:token` | **public** | What the customer sees (no sign-in) | real |
| GET | `/api/public/reports/:token/photos/:photoId` | **public** | A picture of that report, only while the link is valid | real |
| GET | `/api/renewals` | OWNER | Plans ending within 60 days or already ended, not yet renewed | real |
| GET | `/api/dashboard` | OWNER | Overview numbers and monthly recurring revenue per currency | real |

Differences from the first plan (they are in the OpenAPI file): `POST /api/visits/:id/checklist` is **merged into `complete`** (one transaction, a visit is never half-saved); `start`, `GET /api/customers/:id`, `GET /api/subscriptions` and the technicians endpoints were added.

Auth routes are handled by Better Auth at `/api/auth/[...all]`. Public sign-up (`/api/auth/sign-up/email`) is blocked; accounts are created only by `POST /api/register` (owners) and `POST /api/technicians` (technicians).

---

## 9. Business rules

- **Scheduling (implemented):** derive visit dates from subscription start, `intervalMonths` and `durationMonths`. **Rule: the first visit is one interval after the start date; the plan ends at start + `durationMonths`; every date is computed from the ORIGINAL start date** (start + interval x n), never from the previous visit, so month-end days do not drift (start 30 Nov, every 3 months: 28 Feb, 30 May, 30 Aug, 30 Nov). The same functions (`src/lib/schedule-preview.ts`) produce the preview in the sell-plan dialog and the visits the server creates. Use `date-fns` `addMonths` (clamps month-end). Lebanon uses daylight saving time, so tests must cover DST and February.
- **Idempotency:** re-running visit generation must never create duplicates (enforced by the unique key `(subscriptionId, sequenceNumber)` and `createMany({ skipDuplicates: true })`). The subscription and its visits are created in **one transaction**.
- **Renewals:** preserve historical subscriptions and price snapshots; never overwrite previous terms. A sale stores the plan's current price in `priceSnapshot`; later price changes never touch it. Revenue figures must add up `priceSnapshot`, never the plan's price.
- **Active subscription (decided):** derived, with no background job: `status = ACTIVE` and `endDate` not in the past. **No two plans may overlap on one system** (a second sale for overlapping dates answers 409 `ALREADY_SUBSCRIBED`); a **renewal** is a new subscription that may start on the day the old plan ends.
- **Visit lifecycle (implemented):** `scheduled -> assigned -> in progress -> completed`. The owner assigns (or reassigns while still scheduled/assigned), only the assigned technician starts and completes. Each change is a guarded update that includes the current status in its `where`, so a double click or a stale screen cannot skip a step. The assigned technician must be a TECHNICIAN of the same business (checked in the service). `CANCELED` exists in the schema but has no endpoint yet.
- **Completing a visit:** one transaction saves the 8 checklist answers (`ChecklistResult`), the summary and recommendations, and sets `COMPLETED`. The server rejects a missing answer, a repeated item, and an `ISSUE` without a note. The checklist items are constants in `src/lib/checklist.ts`.
- **Reports (implemented):** the owner creates a link for a COMPLETED visit. The token is 256 random bits, returned once; only its SHA-256 hash is stored, with `expiresAt` (30 days) and `revokedAt`. The report is a frozen copy of the findings. Unknown, expired and revoked links answer the same 404 (`src/server/services/report.service.ts`).
- **Renewals and overview (implemented):** a renewal is listed when the plan ends within 60 days or already ended and the system has no plan that ends later. Revenue is the monthly equivalent of each running plan (`priceSnapshot` / `durationMonths`), one total per currency, never mixing currencies.
- **Uploads (implemented):** the browser shrinks the photo first (`src/lib/photos.ts`). The server accepts one photo at a time from the assigned technician while the visit is IN_PROGRESS, reads the real type from the first bytes (JPEG, PNG, WebP), allows 2 MB and 6 photos per visit, stores it under `<businessId>/<visitId>/<random>.<ext>` in a private bucket, and removes the file if the database row cannot be saved. Photos are read only through `/api/photos/:id` (signed in) or the public report route (valid link).
- **Equipment forms:** type fields are dropdowns (enums). Brand and model are comboboxes that suggest common brands and the company's previously entered values but still accept new text. Compute totals (panel kW, battery kWh) in code.
- **Customers and plans:** customers and their systems are entered after installation. A maintenance plan is optional per system. Customers never log in; they only open report links. One-off visits without a plan are not in version one.

---

## 10. Environment variables (names only)

```
DATABASE_URL=        # Neon POOLED connection (hostname contains "-pooler"), used by the app at runtime
DIRECT_URL=          # Neon DIRECT connection, used by Prisma CLI for migrations
BETTER_AUTH_SECRET=  # generate with: npx @better-auth/cli@latest secret
BETTER_AUTH_URL=http://localhost:3000
BETTER_AUTH_TRUSTED_ORIGINS=http://localhost:3000   # origins Better Auth accepts (the public URL in production)
STORAGE_BUCKET=solarcare-photos
# Storage credentials. Locally Neon's names work: AWS_ENDPOINT_URL_S3, AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY.
# On Vercel use STORAGE_ENDPOINT, STORAGE_REGION, STORAGE_ACCESS_KEY_ID, STORAGE_SECRET_ACCESS_KEY (AWS_REGION and
# AWS_SECRET_ACCESS_KEY are reserved there). Storage is per Neon branch: production has its own bucket and credential.
TEST_DATABASE_URL=   # a separate Neon branch ("test") for the integration tests; never the dev or production URL
```

Local `.env` is gitignored; `.env.example` is committed with empty values. Share real values privately, never in the repo. If the database connection fails and mentions channel binding, remove `&channel_binding=require` from the URLs.

---

## 11. Workflow and commands

**Scripts (`package.json`):** `dev`, `build` (`prisma generate && next build`), `lint`, `typecheck`, `test`, `test:integration`, `db:generate`, `db:migrate`, `db:deploy`, `db:seed`, `db:studio`.

**Prisma 7 specifics:**

- The `datasource` block in `schema.prisma` has **no `url`**. The CLI URL lives in `prisma.config.ts` (`DIRECT_URL`); the runtime adapter uses `DATABASE_URL`.
- The generator is `prisma-client` with output `../src/generated/prisma`. Import with `import { PrismaClient } from "@/generated/prisma/client"`.
- `prisma migrate dev` no longer runs `generate` automatically. **Run `npx prisma generate` after migrating or pulling schema changes.**
- Do not run `prisma init` (it overwrites `.env`).

**Git:** `main` is stable and deployable. One feature per short-lived branch (`feature/...`), small reviewed pull requests, commit migration files together with model changes. Demo only from `main`.

**Roles of the two developers:**

- Dev 1 (product and frontend): auth pages, dashboard, forms, technician phone UI, report page, mobile QA, `docs/requirements.md`.
- Dev 2 (platform and backend): Prisma schema and migrations, Better Auth, tenant-scoped APIs, scheduling, storage, tests, CI, `docs/erd.md`, `docs/openapi.yaml`.
- **Only Dev 2 changes `schema.prisma` and creates migrations** (both developers share the Neon `dev` branch). After pulling, others run `npm install` and `npx prisma generate`.
- Both: README, integration tests, final demo videos.

**Daily rhythm:** 10-minute check-in (what worked, what's today, what's blocking), evening test run and merge.

---

## 12. Current status (update this section)

12 November 2026 optional addition: the [read-only ChatGPT MCP connection](./chatgpt-mcp.md) is implemented behind `SOLARCARE_MCP_ENABLED` (off by default). Its additive OAuth/JWT migration is prepared, not applied by this change. It uses the official MCP SDK and Better Auth OAuth/CIMD, with no OpenAI API calls, AI billing or write tools. The OAuth bearer subject is resolved to live database membership before existing service/repository tenant rules are applied; this is an intentional exception to browser-cookie `requireApiUser()` at the MCP protocol boundary. Do not enable it before the authentication tables exist. See the connection guide for verification and deployment steps.

As of 7 November 2026:

- **Done (product):** the whole core flow runs on real data, with no fake data left: registration and workspaces, customers and solar systems, maintenance plans, selling a plan with automatic visit generation, technicians (created by the owner), visits (assign, start, complete with the checklist), photos (private Neon bucket), secure customer report links, renewals, and the overview numbers with monthly recurring revenue.
- **Done (quality):** unit tests (`tests/unit`) and integration tests (`tests/integration`) including the two-business isolation test; GitHub Actions CI (lint, types, unit tests, build, integration tests); deployed on Vercel.
- **Done (docs):** `docs/backend-api.md`, `docs/openapi.yaml`, `docs/erd.md`, `docs/database-schema.md`, `docs/authentication.md`, `docs/testing.md`, `docs/deployment.md`, `docs/requirements.md`, and the README.
- **To do before the review:**
  - make CI mandatory with a GitHub ruleset on the default branch (see `docs/deployment.md`);
  - production setup: the `production` Neon branch with migrations applied, its own photo bucket and credential, and separate Production and Preview variables in Vercel (the live site may still point at the `dev` branch);
  - demo data on the production site, a full phone check of every screen at 375 px, and the two demo videos (3 minutes and a 60-second backup);
  - finish `docs/requirements.md` if any row still says "to be added".
- **Optional (scored, not required):** weak-battery alert to the customer, a pricing page with a test-mode checkout, an Arabic interface.

### Priorities if time runs short

| Priority | Items |
|---|---|
| **P0** | Auth, multi-business isolation, customers + systems, subscriptions, visits, checklists, deployment, mandatory tests |
| **P1** | Photo uploads, secure report links, renewals, pilot metrics |
| **P2** | Arabic UI, advanced charts, test checkout, weak-battery alert, per-business equipment catalog (owner-managed brands/models that auto-fill specs) |

---

## 13. Rules for AI assistants working on this repo

1. Follow the layering in section 4. No Prisma calls in route handlers or components.
2. Apply the tenancy rules in section 5 to every query you write. Take `businessId` from the session, never from input.
3. Use **Prisma 7** syntax (section 11), not older Prisma 5/6 tutorials.
4. Use **Radix-style shadcn** components (`asChild`), not Base UI's `render` prop.
5. Use Zod 4 for validation, `date-fns` for date math, Sonner for toasts.
6. Keep UI **mobile-first**, with large tap targets for technician screens.
7. Add or update tests with every business-rule change (scheduling, tenancy, permissions).
8. Do not add dependencies, services or Neon-specific features without discussing it first.
9. Never print, log or commit secrets. Never edit `src/generated/`.
10. Say so when you are unsure about a library's current API; check its docs rather than guessing.
11. **New API route:** copy an existing one (for example `src/app/api/customers/route.ts`). Call `requireApiUser()` inside the `try`, validate with Zod, call a service, return `ok()` / `fail()`, and end with `handleRouteError`. No Prisma in routes or services: only repositories.
12. **New page:** its first line is `await requireOwner()` or `await requireUser()`. A layout does not re-check on every client navigation.
13. **Browser data access:** only through the `src/lib/*-api.ts` files (`apiRequest`). Keep their function names and DTO types stable; the screens depend on them.
14. **Dates** in DTOs and forms are `"YYYY-MM-DD"` strings. Never build a `Date` from them with `new Date("2026-11-12")` in screens (use `date-fns` `parseISO` and `formatDate` from `@/lib/visits`); on the server use `src/server/dates.ts`. **Prices** are `Decimal` in the database and plain numbers in DTOs (converted in the service).
15. **Tests:** every business-rule change gets a unit or an integration test. An endpoint that reads or writes business data gets a case in `tests/integration/tenant-isolation.test.ts` (other business's id must answer 404). Run `npm test` and `npm run test:integration` before opening a pull request.
16. **Files:** photo access goes through `src/server/storage/index.ts` only; store the key, never an address; photos are read through an authorized route. Never log a token, a key or a secret.
17. **Docs:** a change to an endpoint updates `docs/backend-api.md` and `docs/openapi.yaml` in the same pull request; a schema change follows `docs/database-schema.md` section 11 and updates `docs/erd.md`.
