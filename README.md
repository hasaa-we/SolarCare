# SolarCare

**[View the live SolarCare demo](https://solar-care-tan.vercel.app/)**

A web app for solar maintenance teams in Lebanon. An installer can schedule recurring visits, a technician can record the work from a phone, and a customer can read the visit report without creating an account.

**Project status** · Team prototype built by Hasan Atwi, Mhmd and Ismail. I worked with my teammates on application functionality and the frontend, including the interface design. We used AI coding tools throughout development. This repository is a standalone snapshot of our project.

**Stack** · TypeScript, React, Next.js, Tailwind CSS, PostgreSQL, Prisma and Vitest.

## Follow a maintenance visit through the code

1. [Dashboard](src/app/%28dashboard%29/dashboard/page.tsx) — see how the app presents work to each role.
2. [Technician checklist](src/components/dashboard/technician/visit-checklist.tsx) — follow the steps a technician records on a phone.
3. [Visit service](src/server/services/visit.service.ts) — inspect the business rules behind the checklist.
4. [Customer report](src/app/reports/%5Btoken%5D/page.tsx) — see how the completed work is presented to a customer.

[Database diagram](docs/solarcare-erd.png) · [Unit tests](tests/unit) · [Run locally](#getting-started)

## The core flow

1. A company owner registers and gets their own private workspace.
2. The owner adds a customer and registers the installed system (panels, inverter, batteries, installation date).
3. The owner creates a maintenance plan (for example a visit every 3 months for a year) and sells it to the system. The subscription is created and the visits are generated automatically.
4. The owner adds a technician and assigns a visit.
5. The technician opens the visit on a phone, completes the checklist with notes and photos, and completes the visit.
6. The owner creates the report link; the customer opens the secure, read-only report (no account needed).
7. The owner overview shows renewals, visits, plans sold and monthly recurring revenue.

## Roles

| Role | Access |
|---|---|
| **OWNER** | Everything in their own company: customers, systems, plans, subscriptions, technicians, visits, renewals, reports |
| **TECHNICIAN** | Only the visits assigned to them: checklist, notes, photos, complete the visit. Cannot change prices or company settings |
| **Customer** | No account. Opens a read-only report link that is unguessable, expires after 30 days and can be switched off |

Out of scope for version one: live inverter telemetry, automatic battery diagnostics, customer login, payments, Arabic interface.

## Tech stack

| Layer | Choice |
|---|---|
| App | Next.js 16 (App Router) and TypeScript, React 19 |
| UI | Tailwind CSS v4, shadcn/ui (Radix), Sonner, lucide-react |
| Forms and validation | react-hook-form and **Zod 4** (the same schemas run in the browser and on every route) |
| Database | PostgreSQL on **Neon**, **Prisma 7** (driver adapter, migrations) |
| Authentication | **Better Auth** (self-hosted, email and password, server sessions) |
| Photo storage | Neon Object Storage (S3 compatible, private bucket) through the AWS SDK |
| Tests | Vitest: unit tests and integration tests against a real isolated database |
| CI | GitHub Actions on every pull request |
| Hosting | Vercel |

## Architecture

```
Browser screen
  -> src/lib/*-api.ts          typed client functions (the only code that calls fetch)
  -> src/app/api/**/route.ts   authenticate, validate with Zod, shape the response
  -> src/server/services/      permissions and business rules
  -> src/server/repositories/  the only code that touches Prisma (every query is scoped by businessId)
  -> PostgreSQL
```

Rules that keep it safe and testable:

- **The business always comes from the server session**, never from the request.
- Every repository function takes `businessId` first. The database adds a second line of defence: composite foreign keys `(parentId, businessId)` make it refuse a row that links two companies.
- A foreign id (another company's) answers **404**, never 403, so nothing leaks.
- Routes never contain business rules, and services never touch Prisma.

Details: [`docs/PROJECT_CONTEXT.md`](docs/PROJECT_CONTEXT.md), [`docs/backend-api.md`](docs/backend-api.md), [`docs/erd.md`](docs/erd.md).

## Getting started

**You need:** Node.js 24, npm, Git, and a free [Neon](https://neon.com) project.

```powershell
git clone https://github.com/hasaa-we/SolarCare.git
cd SolarCare
npm ci
```

1. **Create the environment file.** Copy `.env.example` to `.env` and fill in the values (see the table below). Never commit `.env`.
2. **Create the database tables** on your Neon branch (use a development branch, never production):
   ```powershell
   npm run db:deploy
   ```
3. **Generate the Prisma client and start the app:**
   ```powershell
   npx prisma generate
   npm run dev
   ```
4. Open http://localhost:3000, register a company, and follow the core flow above.

### Lebanese demo data

Run `npm run db:seed` to add **Cedar Solar Care - Demo** to the database selected by your local `DATABASE_URL`. This creates an owner, four technicians, twenty customers, twenty-four systems, four maintenance plans, fourteen subscriptions with generated visits, and two sample report links. The customers and contact details are fictional; equipment and prices are illustrative. This command writes database records, so check your connection first. It does not reset the database or apply migrations.

The owner email is `owner@solarcare-demo.example.com`. Each new staff account receives a different randomly generated password, saved in `.env.demo-accounts.json` in the project root. This file is ignored by Git; keep it private. Sign in at `/login` with an email and password from that file. Technicians see their assigned and in-progress visits; the owner sees the whole demo company. Customers do not have login accounts.

Rerunning the seed skips existing demo records and preserves their edits, passwords, dates, and visit progress. Missing demo records may be recreated. When recreating deleted demo accounts, it reuses their saved local passwords where available. Existing companies are left intact. Dates are based on the first run in the Beirut time zone: some plans end soon, one is expired, and others are active. Karim Saad has a system without a plan for trying the sale flow. Completed visits have checklists and summaries. The seed matches the current `technicianHiddenAt` schema field. Sample report links are saved privately in `.env.demo-reports.json`; only their token hashes are stored in the database.

Use `npx tsx prisma/seed.ts --check` for a read-only summary and to verify the saved passwords against Better Auth's password hashes.

Optional report image: run `npx tsx prisma/seed-report-photo.ts --base-url=https://your-deployed-app.example` after seeding. The deployed app must use the same database and have working private photo storage. This signs in as a demo technician, uploads one AI-generated image marked **DEMO IMAGE** to Maya Nasser's in-progress visit, completes its checklist, and generates a public report as the demo owner. It verifies that both the report and image open without login. The resulting link is added to `.env.demo-reports.json`. Rerunning reuses the photo and saved report link. The asset and its generation notes are in `prisma/demo-assets/`. It does not run automatically during deployment or during the normal seed command.

To explicitly replace **all records in the connected database**, use `npx tsx prisma/seed.ts --replace-all`. This saves every table to a private, Git-ignored `.env.demo-backup-<timestamp>.json` file before deleting and recreating the records in one transaction. It invalidates the old accounts, sessions, and report links; it keeps the schema and stored photo files. Keep the backup private because it contains account hashes and business data. Use the default seed command when you want to preserve existing data.

### Environment variables

| Variable | What it is |
|---|---|
| `DATABASE_URL` | Neon **pooled** connection string (host contains `-pooler`), used by the app |
| `DIRECT_URL` | Neon **direct** connection string, used by Prisma migrations |
| `BETTER_AUTH_SECRET` | Signs the session cookies. Generate with `npx @better-auth/cli@latest secret` |
| `BETTER_AUTH_URL` | The address of the app (`http://localhost:3000` locally) |
| `BETTER_AUTH_TRUSTED_ORIGINS` | The origins Better Auth accepts (the public URL in production) |
| `STORAGE_BUCKET` | The photo bucket name (`solarcare-photos`) |
| `AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | Neon's storage credential. On Vercel use the `STORAGE_ENDPOINT`, `STORAGE_REGION`, `STORAGE_ACCESS_KEY_ID`, `STORAGE_SECRET_ACCESS_KEY` names instead (Vercel reserves some `AWS_*` names) |
| `TEST_DATABASE_URL` | A separate database for the integration tests (never your dev or production URL) |

If photos fail with "Region not accepted", the region variable holds the wrong value: it must be exactly the region name, for example `eu-central-1`.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm test` | Unit tests |
| `npm run test:integration` | Integration tests (need `TEST_DATABASE_URL`) |
| `npm run db:migrate` | Create a new migration while developing (`prisma migrate dev`) |
| `npm run db:deploy` | Apply the committed migrations (`prisma migrate deploy`), also for production |
| `npm run db:studio` | Browse the database |

## Tests and CI

- **Unit tests** (`tests/unit`) check the business rules written as pure functions: visit dates (including month ends and leap years), overdue, active plan, validators, photo type.
- **Integration tests** (`tests/integration`) call the real route handlers against a real, isolated database. The most important one proves that **company A, signed in, cannot read, list, change or create anything with company B's ids**. Others prove the generated visits, the price snapshot, the overlap and renewal rules, the visit lifecycle and the report link behaviour.
- **GitHub Actions** (`.github/workflows/ci.yml`) runs lint, TypeScript, unit tests, the production build and the integration tests (on a throw-away PostgreSQL) on every pull request. Details: [`docs/testing.md`](docs/testing.md).

## Deployment

A merge into `main` deploys to Vercel; pull requests get preview deployments. Environments, variables, the first-time production checklist, the migration rule and a smoke test are in [`docs/deployment.md`](docs/deployment.md).

## Key decisions

| Decision | Why |
|---|---|
| Plans are sold to a **system**, not to a customer | A customer can own several systems, each with its own plan |
| `priceSnapshot` on every subscription | A later price change never rewrites what a customer agreed to; revenue adds up the snapshot |
| Visit dates are computed from the **original start date** | Month ends do not drift (30 Nov every 3 months gives 28 Feb, 30 May, 30 Aug, 30 Nov) |
| Unique `(subscriptionId, sequenceNumber)` | Generating visits twice can never create a duplicate |
| "Active" and "expired" are derived from `endDate` | No background job that can fall behind |
| `onDelete: Restrict` everywhere | Revenue history cannot be deleted by accident |
| Report links: 256-bit random token, only the **hash** stored, expiry, revocation | A copy of the database cannot open a report |
| One file talks to storage, only the **key** is saved | The photo provider can change without touching the data |
| Better Auth hosted inside the app | We need custom `role` and `businessId` fields and our own registration flow |
| Neon (not Supabase) | Free projects do not pause; reliable local connection |
| No release job in CI | Users do not download a build; Vercel serves the app |

## Security at a glance

- Role and company come from the server session; no endpoint accepts a `businessId`.
- Public sign-up is blocked: only owners register, and only owners create technicians.
- Passwords are hashed by Better Auth; cookies are signed and HTTP-only.
- Photos are private; they are read only through authorized routes. The server checks the real file type, the size and the limit per visit.
- Report pages are `noindex`, send no referrer and are never cached; every invalid link looks the same.

## Documentation

| File | Content |
|---|---|
| [`docs/PROJECT_CONTEXT.md`](docs/PROJECT_CONTEXT.md) | The single source of truth: scope, decisions, rules, current status |
| [`docs/requirements.md`](docs/requirements.md) | Functional and non-functional requirements and how each is verified |
| [`docs/erd.md`](docs/erd.md), [`docs/database-schema.md`](docs/database-schema.md) | Data model |
| [`docs/openapi.yaml`](docs/openapi.yaml), [`docs/backend-api.md`](docs/backend-api.md) | The API contract and how the backend works |
| [`docs/authentication.md`](docs/authentication.md) | Sign-in, registration, sessions, technician accounts |
| [`docs/testing.md`](docs/testing.md), [`docs/deployment.md`](docs/deployment.md) | Tests, CI and deployment |

## Known limitations

No password reset (needs an email provider), no rate limiting yet, no visit cancellation, overlapping plans are checked in the service rather than by the database, and photo storage is a beta product. The full list is in [`docs/backend-api.md`](docs/backend-api.md), section 10.
