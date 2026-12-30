# SolarCare: Testing

> How the automated tests are organised and how to run them.
> Owner: Dev 2 (platform and backend). Last updated: 7 November 2026.

## Two kinds of test

| Kind | Folder | Needs a database | Command | What it proves |
|---|---|---|---|---|
| Unit | `tests/unit/` | no | `npm test` | Business rules written as pure functions: visit dates, overdue, active plan, validators, photo type |
| Integration | `tests/integration/` | yes (isolated) | `npm run test:integration` | The real route handlers, services, repositories and PostgreSQL work together: tenant isolation, roles, generated visits, lifecycle, report links |

Both run on every pull request in GitHub Actions (`.github/workflows/ci.yml`), together with lint, the TypeScript check and the production build.

## What the integration tests replace, and what they do not

They call the **real route handlers** (for example `GET` from `src/app/api/customers/[id]/route.ts`) with a `Request`, and read the -`Response`. Route, Zod validation, service, repository and database are all real.

The **only** thing replaced is `requireApiUser()`, the step that reads the sign-in cookie (`tests/integration/setup.ts`). Each test says who is signed in with `signInAs(user)`. Sign-in itself (Better Auth) is therefore not covered by these tests; it is verified by hand (`docs/authentication.md`, section 11).

## The test database

The tests create and delete companies, so they **refuse to run** unless `TEST_DATABASE_URL` is set and is different from `DATABASE_URL` / `DIRECT_URL` in your `.env`.

- **On your computer:** a Neon branch called `test`, created from `dev`. Put its connection string in your own `.env` as `TEST_DATABASE_URL=...` (never commit it). When the schema changes, update that branch (Neon: "Reset from parent", or run the migration against it).
- **In CI:** a throw-away Postgres container, created empty for each run and filled with `prisma migrate deploy`.

Every row a test creates has a random suffix (`...@isolation.test`) and is deleted at the end (`deleteCompany` in `helpers.ts`), so a crashed run leaves nothing that can collide with the next one.

## First-time setup (about 10 minutes)

1. `package.json` has the script `"test:integration": "vitest run --config vitest.integration.config.ts"`.
2. In Neon create a branch called **`test`** from `dev` (Branches, Create branch). Open it, Connect, copy the connection string and put it in your own `.env`:
   ```
   TEST_DATABASE_URL=postgresql://...   (the TEST branch, not dev)
   ```
   `.env.example` lists the variable with an empty value.
3. Run `npm run test:integration`. The first run can take a minute (the database wakes up).
4. When the schema changes, bring the test branch up to date: Neon, the `test` branch, **Reset from parent**, or run `npx prisma migrate deploy` with `DIRECT_URL` set to the test string.
5. **Make CI mandatory:** GitHub, Settings, Rules, a ruleset for the default branch with "Require a pull request before merging" and "Require status checks to pass", then select `Lint, types, unit tests, build` and `Integration tests` (the names appear after CI has run once).

## Which files test what

| File | Proves |
|---|---|
| `tenant-isolation.test.ts` | Company A, signed in, cannot read, list, change or create anything with company B's ids (customers, systems, plans, subscriptions, visits, photos, reports, dashboard, renewals); a technician only reaches their own visits; wrong roles get 403 |
| `business-rules.test.ts` | Selling a plan creates the right visits (month-end dates); generating twice never duplicates; the price is a snapshot; overlapping plans are refused and a renewal on the end date is accepted; the visit lifecycle; the report link works without sign-in and a revoked, expired or unknown link look identical |

## Adding a test

1. Unit test: a function with no database goes in `tests/unit/` (import it with `@/...`). Files that start with `import "server-only"` cannot be imported there.
2. Integration test: copy the pattern in `tenant-isolation.test.ts`: `createCompany`, `seedCompanyData`, `signInAs`, call the handler, check the status.
3. Write the expected value by hand, never by copying what the code returned.
