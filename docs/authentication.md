# SolarCare: Authentication

Optional addition (12 November 2026): [read-only ChatGPT MCP](./chatgpt-mcp.md) adds OAuth 2.1 account linking behind `SOLARCARE_MCP_ENABLED`. Existing email/password login and registration remain in place. Its eight additive JWT/OAuth tables must be migrated before enabling it. The connection uses bearer tokens and current database membership, not browser session cookies, for tool access. No OpenAI API key is required.

> How login, registration and "who is this user?" work in SolarCare.
> Library: **Better Auth** (self-hosted inside the app, Prisma adapter, email + password).
> Owner: Dev 2 (platform and backend). Last updated: 7 November 2026.
> Status: implemented and verified by hand (register, duplicate email, validation, login, session). Tenant isolation and role checks are covered by the automated integration tests, which replace only `requireApiUser()`; sign-in, registration and the rollback are therefore still manual tests (section 11).

---

## 1. Overview

- Only **company staff** have accounts: `OWNER` and `TECHNICIAN`. Each user belongs to exactly one `Business`.
- **Customers never log in.** They open a read-only report link (see `VisitReport`).
- Better Auth does the risky parts: password hashing, sessions and signed cookies. We only configure it and read its result.
- The user's company (`businessId`) and role come **from the server session**, never from anything the browser sends.

---

## 2. Files

| File | Job |
|---|---|
| `src/server/auth/auth.ts` | Better Auth configuration: database adapter, password rules, the extra `role` and `businessId` fields |
| `src/app/api/auth/[...all]/route.ts` | The HTTP door for all Better Auth endpoints. Also blocks public sign-up |
| `src/lib/auth-client.ts` | Browser-side helper (`authClient.signIn.email(...)`) |
| `src/server/auth/session.ts` | Server-side helpers: `getSession`, `getCurrentUser`, `requireUser` and `requireOwner` (pages, redirect), `requireApiUser` (route handlers, throws 401) |
| `src/server/services/auth.service.ts` | Registration rules: creates the Business and its OWNER |
| `src/server/repositories/business.repository.ts`, `user.repository.ts` | The only code that touches Prisma for registration |
| `src/app/api/register/route.ts` | `POST /api/register`: validates input and calls the service |
| `src/server/validators/auth.ts` | Zod schemas `loginSchema`, `registerSchema` (shared with the forms, no `server-only`) |
| `src/lib/auth-api.ts` | `loginUser` and `registerOwner`: the two functions the login and register forms call |
| `src/server/errors.ts`, `src/lib/api-response.ts` | `AppError`, `handleRouteError`, and the `ok()` / `fail()` response helpers |
| `src/server/auth/permissions.ts` | `assertOwner(user)` and `assertTechnician(user)`: the first line of every role-restricted service function |
| `src/server/services/technician.service.ts` | The owner creates technician accounts (same pattern as registration, with rollback) |

### Why the folder is called `[...all]`

In Next.js, `[...name]` is a **catch-all** segment: one `route.ts` receives every URL under `/api/auth/` (sign-in, sign-out, get-session, and so on) and hands it to Better Auth. The word `all` is only a name, and it is the convention in the Better Auth docs.

---

## 3. Configuration (`auth.ts`)

- **Adapter:** `prismaAdapter(prisma, { provider: "postgresql" })`. Better Auth uses our `user`, `session`, `account` and `verification` models.
- **Email + password:** enabled, minimum 8 and maximum 128 characters.
- **`autoSignIn: false`:** registration only creates the account. The client signs in as a second step.
- **Extra user fields**, both with `input: false` so a client can never send them:
  - `role`: default `TECHNICIAN` (least privilege). Registration sets `OWNER` on the server.
  - `businessId`: set on the server after the Business exists.
- **`nextCookies()`** must stay the **last** plugin, so `auth.api` calls inside Next.js server code can set cookies.
- **Environment variables:** `BETTER_AUTH_SECRET` (signs the cookies) and `BETTER_AUTH_URL`.

---

## 4. Public sign-up is blocked

Better Auth exposes `POST /api/auth/sign-up/email` by default. Our route handler returns **404** for that path. Accounts are created only by `POST /api/register`, which also creates the Business and sets the role.

Our own server code calls `auth.api.signUpEmail(...)` as a **function**, so it is not affected by the HTTP block.

---

## 5. Registration flow

```
Register form
  -> POST /api/register                 validates the body with registerSchema (Zod)
  -> authService.registerOwner          business rules
       1. email already used?           -> 409 EMAIL_TAKEN
       2. create Business               (businessRepo)
       3. auth.api.signUpEmail          Better Auth hashes the password, creates user + account
       4. set role = OWNER, businessId  (userRepo.assignToBusiness)
  -> 201 { data: { businessId } }
  -> client then calls signIn.email     (done inside registerOwner in auth-api.ts)
```

**Rollback:** Better Auth cannot join a Prisma transaction. If step 3 or 4 fails, the service deletes the new user (if any) and the new Business, so no half-created company remains. A user left with the default `TECHNICIAN` role and no business could not access anything anyway.

### Technician accounts

The owner creates technicians on the **Team** page (`POST /api/technicians`). It is the same pattern as registration:

1. `assertOwner`, then check the email is free (409 `EMAIL_TAKEN`).
2. `auth.api.signUpEmail(...)` creates the user and the password account. `autoSignIn` is off, so nobody is signed in and the owner's session stays intact. The role is the default `TECHNICIAN`.
3. The server sets the business with `assignToBusiness(userId, ownerBusinessId, "TECHNICIAN")`. The `businessId` comes from the **owner's session**, never from the request.
4. If a step fails, the new user is deleted.

The owner chooses a temporary password and shares it; the technician signs in at `/login`. There is no password reset in version one.

---

## 6. Login and session

1. The form calls `loginUser`, which calls `authClient.signIn.email({ email, password })`.
2. Better Auth checks the password hash in `account`, creates a row in `session`, and sets a **signed, HTTP-only cookie**.
3. The browser sends that cookie with every later request.
4. Server code reads it through `getSession()`, and Better Auth returns the session and the user, including `role` and `businessId`.

Sessions last about **7 days** (Better Auth default; observed `expiresAt` one week ahead).

---

## 7. Who is the current user? (server side)

```ts
import { requireUser } from "@/server/auth/session";

const user = await requireUser();   // { id, name, email, role, businessId }
```

| Helper | Use | If not signed in |
|---|---|---|
| `getSession()` | Raw Better Auth session, cached per request | `null` |
| `getCurrentUser()` | Typed `AuthUser`, or `null` | `null` (also `null` when the user has **no `businessId`**) |
| `requireUser()` | Pages and layouts | redirects to `/login` |
| `requireOwner()` | Owner-only pages | redirects (technicians go to `/technician`) |
| `requireApiUser()` | **Route handlers** | throws `UNAUTHENTICATED` (401), never redirects |

**Rules:**

1. `businessId` for every query comes from `requireUser()` / `requireApiUser()` / `getCurrentUser()`, **never** from request bodies, query strings or URL params.
2. A user without a business gets no access to anything.
3. Role checks (`OWNER` vs `TECHNICIAN`) live in the **service layer**: `assertOwner(user)` / `assertTechnician(user)` from `src/server/auth/permissions.ts`.
4. `requireApiUser()` (in `session.ts`) is for **route handlers**. It throws `AppError("UNAUTHENTICATED", ..., 401)` instead of redirecting and must be called **inside** the `try`, so `handleRouteError` can answer. Pages use `requireUser()` / `requireOwner()`.

---

## 8. HTTP contract

### `POST /api/register` (public)

Request body (`registerSchema`):

| Field | Rule |
|---|---|
| businessName | 2 to 100 characters |
| name | 2 to 100 characters (the owner's full name) |
| email | valid email (stored lower-case) |
| password | 8 to 128 characters |
| businessPhone | optional, up to 30 characters |

| Status | Body | Meaning |
|---|---|---|
| 201 | `{ "data": { "businessId": "..." } }` | Account and company created |
| 400 | `{ "error": { "code": "VALIDATION_ERROR", "message": "..." } }` | Invalid input (first problem is returned) |
| 400 | `{ "error": { "code": "REGISTRATION_FAILED", "message": "..." } }` | Better Auth rejected the sign-up. Rolled back |
| 409 | `{ "error": { "code": "EMAIL_TAKEN", "message": "..." } }` | An account with this email exists |
| 500 | `{ "error": { "code": "INTERNAL_ERROR", "message": "Something went wrong" } }` | Unexpected error. Details only in the server log |

### Better Auth endpoints in use

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/auth/sign-in/email` | Log in |
| GET | `/api/auth/get-session` | Read the current session |
| POST | `/api/auth/sign-out` | Log out |
| GET | `/api/auth/ok` | Health check |
| POST | `/api/auth/sign-up/email` | **Blocked (404)** |

### Response format for all our APIs

Success `{ data }`, failure `{ error: { code, message } }`. Services throw `AppError(code, message, status)`. Every route handler catches errors with `handleRouteError`, so unknown errors become a generic 500 without leaking internals.

---

## 9. Security decisions

| Decision | Why |
|---|---|
| `role` and `businessId` use `input: false` | Clients must never choose their own role or company |
| Default role `TECHNICIAN` | Least privilege if anything goes wrong during registration |
| Business identity only from the session | Core of tenant isolation (see `PROJECT_CONTEXT.md`, section 5) |
| Public sign-up endpoint blocked | Prevents accounts that skip the Business creation step |
| Passwords hashed by Better Auth | We never see or store plain passwords. Never log passwords |
| Signed, HTTP-only cookies | `BETTER_AUTH_SECRET` signs them. Keep the same secret on every environment that shares sessions |
| Generic 500 messages | Internal errors stay in the server log |

---

## 10. Known limitations and to-do before real companies use it

| Item | Notes |
|---|---|
| **Rate limiting** | Better Auth rate-limits its own HTTP endpoints, but server-side calls are not limited, and `/api/register` is our own public route. Add limits on `/api/register` and login |
| **Password reset and email verification** | Need an email provider (for example Resend). Not in version one |
| **Technician password** | The owner chooses and shares a temporary password. There is no change or reset flow until an email provider exists |
| **Session cookie in production** | `BETTER_AUTH_URL` and `BETTER_AUTH_TRUSTED_ORIGINS` must match the public URL, or login does not set the cookie |
| **Page protection (`proxy.ts`)** | Next.js 16 renamed `middleware` to `proxy`. Optional redirect for logged-out visitors. Real authorization stays in the service layer |
| **Automated tests for sign-in** | Isolation and roles are tested (`tests/integration`, see `docs/testing.md`). Registration, duplicate email, rollback and sign-in itself are manual tests (section 11) |
| **One business per user** | `user.businessId` is a single value, so one email cannot belong to two companies |
| **Session length** | Default (about 7 days). Review before production |

---

## 11. Testing by hand (PowerShell, with `npm run dev` running)

```powershell
# Register
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/register -ContentType "application/json" -Body '{"businessName":"Sunrise Solar","name":"Rami","email":"rami@example.com","password":"12345678"}'

# Log in and read the session
$h = @{ Origin = "http://localhost:3000" }
Invoke-WebRequest -UseBasicParsing -Method Post -Uri http://localhost:3000/api/auth/sign-in/email -ContentType "application/json" -Headers $h -Body '{"email":"rami@example.com","password":"12345678"}' -SessionVariable s | Out-Null
$r = Invoke-RestMethod -Uri http://localhost:3000/api/auth/get-session -WebSession $s
$r.user | Format-List
```

Expected: `role` is `OWNER` and `businessId` matches the `Business` row. Registering the same email again returns `EMAIL_TAKEN`, and a password shorter than 8 characters returns `VALIDATION_ERROR`. Public sign-up (`/api/auth/sign-up/email`) returns 404.

**Clean up test data in Prisma Studio:** delete the `user` row first (its `session` and `account` rows cascade), then the `Business` row. Deleting the Business first is refused by `Restrict`.

---

## 12. Troubleshooting

| Symptom | Likely cause |
|---|---|
| Sessions do not work between machines | Different `BETTER_AUTH_SECRET` values |
| `signUpEmail` complains about unknown fields | The `user` model and the `additionalFields` in `auth.ts` do not match |
| Cookie not set after login in production | `BETTER_AUTH_URL` does not match the public URL |
| `Module not found '@/generated/prisma/...'` | Run `npx prisma generate` |
| Better Auth CLI `generate` fails | It can choke on the `server-only` import. Skip it; a working registration is the real test |
