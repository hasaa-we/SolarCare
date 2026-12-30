# SolarCare: Deployment

> How the app is deployed and how to repeat it: environments, variables, migrations, the first-time checklist and a smoke test.
> Owner: Dev 2 (platform and backend). Last updated: 7 November 2026.

## The pipeline in one picture

```
feature branch -> pull request -> GitHub Actions (lint, types, unit tests, build, integration tests)
                                  | all green
                               merge into main -> Vercel builds and deploys to Production
```

- **CI** (`.github/workflows/ci.yml`) runs on every pull request and on every push to `main`. The integration job uses its own throw-away PostgreSQL container, never a real database.
- **Make CI mandatory:** GitHub, Settings, Rules, a ruleset for the default branch with "Require a pull request before merging" and "Require status checks to pass", selecting `Lint, types, unit tests, build` and `Integration tests`.
- **Vercel** is connected to the GitHub repository. A push to `main` deploys to Production; every pull request gets its own Preview deployment.
- There is **no release job**: users do not download a build, Vercel serves the app. Create a GitHub Release by hand when the project is final.

## Environments

| | Local | Preview (pull requests) | Production |
|---|---|---|---|
| Hosting | `npm run dev` | Vercel Preview | Vercel Production |
| Database | Neon branch `dev` | Neon branch `dev` | Neon branch `production` |
| Photo bucket | bucket on branch `dev` | bucket on branch `dev` | bucket on branch `production` |
| Tests database | Neon branch `test` (`TEST_DATABASE_URL`) | CI service container | CI service container |

Neon storage is **per branch**: the bucket, the endpoint and the credential of `production` are different from those of `dev`. Never use the `dev` credential for the `production` bucket.

## Environment variables

Set them in Vercel, Settings, Environment Variables. **Paste values without quotes and without spaces.** Changing a variable only affects **new** deployments: redeploy afterwards.

| Variable | Production | Preview | Notes |
|---|---|---|---|
| `DATABASE_URL` | Neon `production`, **pooled** string (host contains `-pooler`) | Neon `dev`, pooled | Used by the app at run time |
| `DIRECT_URL` | Neon `production`, **direct** string | Neon `dev`, direct | Used by Prisma migrations only |
| `BETTER_AUTH_SECRET` | a long random value | a different random value | Signs the session cookies. Generate with `npx @better-auth/cli@latest secret` |
| `BETTER_AUTH_URL` | the public URL, for example `https://your-domain` | the preview URL or the production URL | Must match the address people open, or the cookie is not set |
| `BETTER_AUTH_TRUSTED_ORIGINS` | the public URL | the preview URL | The origins Better Auth accepts requests from |
| `STORAGE_ENDPOINT` | production endpoint | dev endpoint (or leave empty) | `https://...storage...neon.tech` |
| `STORAGE_REGION` | `eu-central-1` | `eu-central-1` | Exactly the region name. A key id here is a classic mistake |
| `STORAGE_ACCESS_KEY_ID` | production credential | dev credential | |
| `STORAGE_SECRET_ACCESS_KEY` | production secret | dev secret | Shown only once when created |
| `STORAGE_BUCKET` | `solarcare-photos` | `solarcare-photos` | One bucket per Neon branch |

**Use the `STORAGE_*` names on Vercel.** Vercel reserves `AWS_REGION` and `AWS_SECRET_ACCESS_KEY` (and sets its own `AWS_*` variables inside functions), so the `AWS_*` names that Neon prints cannot be used there. On your own computer the code also accepts the `AWS_*` names.

**Keep Preview away from Production data.** Give `DATABASE_URL` and `DIRECT_URL` two separate values: one for Production only, one for Preview only. Otherwise a pull request preview works on real data.

## First-time production setup (checklist)

1. **Create the production tables.** In Neon, switch to the `production` branch, open Connect, turn connection pooling **off**, copy the direct string, then:
   ```powershell
   $env:DIRECT_URL = "<the PRODUCTION direct connection string>"
   npx prisma migrate deploy
   Remove-Item Env:DIRECT_URL
   ```
   Use **only** `migrate deploy` here, never `migrate dev` or `migrate reset`.
2. **Create the production bucket.** On the `production` branch, Object storage, create a **private** bucket named `solarcare-photos`, then generate a credential and note the endpoint, the key id and the secret.
3. **Set the variables** from the table above, with separate values for Production and Preview.
4. **Redeploy** the latest Production deployment.
5. **Register a new company** on the live site (production starts empty) and run the smoke test below.

## Every later release

- Merge a green pull request into `main`; Vercel deploys by itself.
- **If the pull request added a folder under `prisma/migrations`, run `migrate deploy` against Production BEFORE merging** (the command in step 1). Vercel does not migrate the database, and new code that expects a missing column fails. Migrations are never run inside the Vercel build, because Preview deployments share `DATABASE_URL` rules and a mistake would migrate the wrong database.
- Never edit a migration that was already applied; create a new one (`docs/database-schema.md`, section 11).

## Smoke test after a deployment (phone, about 5 minutes)

1. Register a company, sign in, and open the Overview.
2. Add a customer and a solar system (panels, inverter, batteries, installation date).
3. Create a plan and sell it to the system; the visits appear on **Visits**.
4. On **Team**, add a technician; assign a visit to them.
5. In a private window, sign in as the technician; start the visit, complete the checklist, **add a photo**, complete.
6. As the owner, create the report link and open it in another private window: the findings and the photo show.
7. Switch the link off and reload it: "This link is no longer valid".
8. Check **Renewals** and the Overview numbers.

## Rollback

- **Code:** in Vercel, Deployments, pick the last good deployment, `...`, **Promote to Production** (or revert the pull request on GitHub).
- **Database:** migrations only go forward. If a migration was wrong, write a new migration that fixes it. Neon can also restore a branch to an earlier point in time (Backup and Restore) for a disaster.

## Limits to remember

- Vercel **Hobby** is for non-commercial use, and the free tiers have hard limits. Real customer data should wait for paid plans.
- **Neon Object Storage is in beta.** All storage code is in one file (`src/server/storage/index.ts`); it uses the standard S3 API, so a move to another provider only changes that file and the variables.
- Secrets live only in the host's environment variables and in your own `.env`, never in Git.
