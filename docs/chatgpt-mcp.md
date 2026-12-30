# SolarCare in ChatGPT

Status: implemented locally; disabled until the additive OAuth migration is applied and the feature is enabled. No database migration or deployment is performed by adding these files.

## What it does

People connect their existing SolarCare staff account to ChatGPT and ask about real SolarCare records. SolarCare adds no AI subscription or checkout. ChatGPT supplies the model, so this integration does not call the OpenAI API and needs no OpenAI API key. ChatGPT controls account, plan, region and workspace eligibility for adding custom MCP servers; do not promise that every Free account can add one.

Examples:

- “Find Karim Saad and show the systems registered for him.”
- “Show all reports for this customer, including their dates and findings.”
- “Which visits are assigned to Rami next week?”
- “Which plans need renewal?”
- “Show the overview and revenue separately in USD and LBP.”

The first version is read-only. It cannot change records, sell plans, assign technicians, create report links, or delete anything. There is no in-site chatbot and no new customer login.

## Tools and permissions

| Tool | Purpose | Access |
|---|---|---|
| `solarcare_profile` | Stable connected account ID, display name and staff-role label | Staff |
| `solarcare_search` | Paginated search across customers, systems, plans, subscriptions, visits, reports and technicians | Owner; technicians can search only assigned visits |
| `solarcare_get_record` | One record, using an ID returned by search | Same limits as search |
| `solarcare_overview` | Existing dashboard totals and recurring revenue per currency | Owner |
| `solarcare_renewals` | Existing due-soon/expired rules | Owner |

Search filters: `entity`, `query`, `customerId`, `systemId`, `technicianId`, `status`, `from`, `to`, `page`, `pageSize`. Inapplicable filters fail validation instead of being ignored. `query` matches customer name for systems/subscriptions/visits/reports, name or phone for customers, plan name for plans, and name for technicians. Dates apply to visit due dates or report creation dates, inclusively. `pageSize` defaults to 10, maximum 25; `page` is 1–1000. `hasMore` and `nextPage` identify incomplete pages. At page 1000, `refineSearch=true` asks for narrower filters; a partial result must never be presented as all records.

Customer detail includes a system count; search systems by `customerId` to retrieve them. System detail contains installed equipment. Visit detail includes contact information, checklist, findings and photo/report counts; it never includes sale prices. Report detail contains that report version's saved findings and recommendations. Report metadata includes revoked/expired versions for the owner's historical records; it does not restore their public access. Photos and raw public report URLs are not returned. Prices in subscriptions are sale snapshots; plan names reflect the current template because the existing schema does not snapshot names.

## Authentication and security

1. ChatGPT can initialize MCP and discover tool definitions before signing in. Every tool declares OAuth and returns an in-band `mcp/www_authenticate` challenge if called without a token; no account lookup or business service runs. `GET /api/mcp` also supplies the HTTP 401 discovery challenge. The protected-resource metadata is at `/.well-known/oauth-protected-resource/api/mcp`.
2. Better Auth advertises OAuth discovery at `/.well-known/oauth-authorization-server/api/auth`, with issuer `{BETTER_AUTH_URL}/api/auth`.
3. ChatGPT identifies itself through CIMD. Only HTTPS client IDs on `chatgpt.com` with the documented `/oauth/client.json` or `/oauth/{callback_id}/client.json` paths are accepted. The official Node transport validates public DNS addresses, pins the selected address, and refuses redirects. Anonymous DCR and browser OAuth resource/client administration are disabled.
4. The user signs in on `/connect/chatgpt/sign-in` and explicitly approves on `/connect/chatgpt/consent`. Both pages verify the signed, unexpired OAuth query before rendering connection details. Consent shows the requesting client ID and callback host. Changing the callback or signed scopes invalidates the request.
5. Authorization codes use PKCE S256. Access tokens are bound to `/api/mcp`, expire in five minutes, and require `solarcare:read`. Refresh tokens rotate with strict replay rejection and a 30-day lifetime. OAuth identity scopes are `openid profile`; `offline_access` enables refresh.
6. Every credential-bearing MCP request verifies signature, issuer, audience, expiry and scope; supplied invalid credentials never fall back to anonymous access. The verified subject is resolved against the current database membership and role. A missing/removed user, missing business, or different token business receives 401. A technician cannot read another technician's visits or owner-only entities. Every business record query has a server-derived `businessId`. Foreign IDs receive 404. The designated profile tool publishes a strict output schema and returns the existing immutable user ID, plus name and role label; its identity remains stable across reconnection and name changes.
7. Session JWT issuance (`/api/auth/token`) and the JWT response header are disabled. Browser cookies alone do not authorize `/api/mcp`. No password hashes, session tokens, report token hashes, photo storage keys, or arbitrary SQL/URLs are tool inputs/outputs. Private responses use `Cache-Control: no-store`.

The MCP boundary intentionally uses verified OAuth bearer identity rather than `requireApiUser()`'s browser cookie. It resolves to the same `AuthUser` type and enforces service/repository tenancy. Other REST routes retain cookie authentication and their existing contracts. OAuth tables are global authentication state, not company business records.

Disconnect using ChatGPT's plugin settings. Short-lived JWTs can remain valid for up to five minutes; refresh-token revocation is handled by Better Auth's standard `/api/auth/oauth2/revoke` endpoint. Removing a technician's workspace access blocks their MCP requests on the next membership check. Already shared chat messages are not deleted by disconnecting.

## Activation order

1. Review the code and migration `prisma/migrations/20261112210000_add_mcp_oauth/migration.sql`. It only creates the eight OAuth/JWT tables, indexes and their foreign keys; it does not change customer, system, plan or visit records. Coordinate the schema change with Dev 2.
2. Apply migrations to the intended environment using the project's usual `npm run db:deploy` process. Use a separate test database to verify first. Never reset the shared database.
3. Set `SOLARCARE_MCP_ENABLED=true` in that environment. Keep it absent or `false` until migrations are applied. Set `BETTER_AUTH_URL` to the exact public HTTPS origin, with no `/api/auth` suffix; use the existing `BETTER_AUTH_SECRET`. Local loopback HTTP is allowed only for development. Do not change the secret just to enable MCP; signing keys are encrypted with it.
4. Deploy through the existing Git/Vercel process. ChatGPT must reach the endpoint and its discovery/JWKS URLs; Vercel preview password protection can block them. No deployment is part of the local implementation.
5. In [ChatGPT Plugins](https://chatgpt.com/plugins), choose **Add custom MCP server**. Enter the deployed URL, for example `https://solarcare.example.com/api/mcp`, choose **OAuth** and **CIMD** (no client secret), then create/install the connection. If that option is unavailable on the account, check ChatGPT account/workspace eligibility. Public protocol discovery does not grant anonymous record access; keep OAuth enabled for every tool.
6. Start a conversation, mention the SolarCare plugin, and sign in to SolarCare when prompted. Check the callback destination, approve read access, then try the examples above. Customer and technician data stays scoped to the connected staff account.

The existing public sign-up block remains in place. New staff should register normally first, then restart the ChatGPT connection. The OAuth sign-in page deliberately allows a fresh password entry even if there is an older browser session.

For local tunnel testing, set `BETTER_AUTH_URL` to the tunnel origin and restart `npm run dev` after changing it. `next.config.ts` allows that exact hostname through Next.js development-origin protection. Without it, font/dev-WebSocket requests can receive 403 and the page may render before its interactive form activates. This allowance applies only in development; it does not replace Better Auth's trusted-origin configuration. Login forms use POST for native fallback so credentials cannot become URL query parameters.

## Verification

Local checks on 12 November 2026: lint and typecheck passed; all 124 unit tests passed. `npm run build -- --webpack` passed. The default Turbopack build hit a local CSS child-process crash; the build script/configuration was not changed. PostgreSQL integration tests stopped at their setup guard because `TEST_DATABASE_URL` is unset. No shared/production migration was applied, and no actual ChatGPT connection has been activated yet.

- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
- Unit tests exercise a real Better Auth OAuth flow with an in-memory adapter: CIMD discovery, login, signed consent, PKCE exchange, callback issuer, single-use codes, signature/issuer/audience/expiry/read-scope checks, current membership, and an MCP tool request. No real database or network credentials are used.
- Connection regression tests cover anonymous initialization/tool discovery, authentication challenges on all five tools without record access, invalid-credential rejection, strict profile output and stable identity after reconnection and display-name changes.
- Unit permission tests reject technician access to owner entities, enforce assignment filtering, validate pagination/filter inputs, and reject tenant IDs as input.
- Added cases in `tests/integration/tenant-isolation.test.ts` exercise all record types against real repository queries, foreign IDs, technician boundaries and sensitive-field exclusions. Run `npm run test:integration` with an isolated `TEST_DATABASE_URL`; never substitute the app's database.
- Schema compatibility tests compare the installed Better Auth plugin schema with the generated Prisma data model.
- After activation, manually test one owner and two technicians from separate companies, revoke/reconnect, and check account removal. Test both consent buttons on a 375 px phone. Actual ChatGPT linking, mobile rendering and PostgreSQL migration application require the activated environment; unit tests are not a substitute for those checks.

## When the plugin shows only “Try now”

The plugin's About page is listing metadata, not proof that a SolarCare account is connected. Open the existing plugin's detail page, refresh its MCP tool definitions after server changes, and use **Try now** in a new chat. Ask it to show your SolarCare account. The profile tool must appear, and its authentication challenge should offer SolarCare sign-in. If no tools appear at all, check that the installed plugin is available in that host/new chat; do not enter passwords or bearer tokens into the conversation. The local tunnel and development server must remain running. This path still requires an actual user sign-in and consent before any reports can be read.

## Primary references

- [OpenAI: connect a custom MCP server](https://developers.openai.com/api/docs/guides/custom-mcp-server)
- [OpenAI: authentication](https://developers.openai.com/plugins/build/auth)
- [Better Auth: MCP](https://better-auth.com/docs/plugins/mcp)
- [Better Auth: login and consent](https://better-auth.com/docs/plugins/oauth-provider/sign-in-flow)
- [Official MCP TypeScript SDK v2](https://ts.sdk.modelcontextprotocol.io/v2/)
