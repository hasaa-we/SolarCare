# Lebanese demo seed

The fixtures are fictional: Lebanese-style names and addresses, plausible +961 phone
numbers, and example addresses for the five staff accounts. These addresses
are not verified or owned mailboxes. Do not use the contacts for real email or calls.
Customers do not have an email field in the current schema.

The demo workspace contains 20 customers, 24 systems, one owner, four technicians,
and these four maintenance plans. Prices are illustrative totals in USD.

| Plan | Total price | Schedule | Duration |
| --- | --- | --- | --- |
| Essential care | $120 | Every 6 months | 12 months |
| Premium care | $240 | Every 3 months | 12 months |
| Monthly rooftop care | $480 | Every month | 12 months |
| Seasonal care | $135 | Every month | 3 months |

## Run

Use the database configured in `.env` / `.env.local`. This changes online records
if `DATABASE_URL` points to Neon. The default seed adds the demo workspace and leaves
other companies alone. Existing fixture records and passwords are preserved on reruns.

```powershell
node --import tsx prisma/seed.ts --validate
npm run db:seed
node --import tsx prisma/seed-report-photo.ts --base-url=https://solarcare.example.com
node --import tsx prisma/seed.ts --check
```

The photo command must point to an app connected to the same database. It verifies
the signed-in demo workspace before uploading. The deployed app supplies its own
private storage configuration, so storage credentials do not need to be copied locally.

The photo command completes the prepared Maya Nasser and Dalia Farah visits,
uploads one marked demo rooftop image to each, and generates two report links.
Dalia's example includes an inverter cooling-fan issue. A separate visit stays in
progress so the technician workflow can still be demonstrated. Every photo report
is fetched without a session, and the image response is checked. Reruns reuse valid
links and existing photos rather than creating duplicates.

Passwords are randomly generated and saved only in `.env.demo-accounts.json`.
Report links are saved in `.env.demo-reports.json`. Both files are ignored by Git.
Previous private files are backed up when creating a new workspace against a fresh
database. The seed does not send email or run automatically during deployment.

The sample photograph is AI-generated and explicitly marked **DEMO IMAGE**;
see [demo-assets/README.md](demo-assets/README.md).
