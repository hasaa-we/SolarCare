# SolarCare fix pack (audit of SolarCare_511c05.zip)

Built on the files of that zip. **None of it has been run** (no node_modules or database here): run the tests and
tell me what fails. Apply in this order, one pull request each (or all three together if you prefer).

## Step 1: new tests that pass on your CURRENT code (no source change)

Copy `tests/integration/` over yours:

| File | What |
|---|---|
| `setup.ts` (replaces yours) | One added block: tests can never write to your real photo bucket (storage variables are removed, the local folder is used) |
| `edit-delete-isolation.test.ts` (new) | Company A cannot edit or delete B's customers, plans, systems, sales, technicians, visits, records and photos; a technician only reaches their own visit's record and photos; wrong role gives 403 |
| `edit-delete-rules.test.ts` (new) | What may be deleted and what is refused, and that a refused delete changes nothing |

Run `npm run test:integration`. Expected: everything green. If something fails, it is either a test mistake (tell me)
or a real bug (even better).

## Step 2: FIX A, revenue must not change when a plan is edited (no migration)

Copy `FIX-A-mrr/src/...` over yours (2 files) and `FIX-A-mrr/tests/integration/regression-mrr.test.ts` into `tests/integration/`.
To SEE the bug first: add only the test; it fails with 10 instead of 20.

## Step 3: FIX B, "Remove from my logs" must not cancel the visit (needs a migration)

Read `FIX-B-logs-hide/SCHEMA-AND-MIGRATION.md`, do the schema change and migration, then copy
`FIX-B-logs-hide/src/server/repositories/visit.repository.ts` over yours and
`FIX-B-logs-hide/tests/integration/regression-logs-hide.test.ts` into `tests/integration/`.
The screens need no change: the existing dialog text already describes the fixed behaviour.

## Docs to update afterwards (I will do it when you send the zip with the docs folder)

New error codes: HAS_SYSTEMS, HAS_PLANS, PLAN_IN_USE, HAS_REPORT, VISIT_IN_PROGRESS, VISIT_CHANGED, PHOTO_CHANGED,
STORAGE_UNAVAILABLE, INVALID_STORAGE_KEY. New operations: PATCH/DELETE on customers, plans, systems, technicians;
DELETE subscriptions; PATCH /api/visits/:id with technicianId null (unassign); GET/PATCH/DELETE /api/visits/:id/record;
PUT/DELETE /api/photos/:id. Also the local photo folder in development and the rule that a plan edit never changes
revenue already sold.
