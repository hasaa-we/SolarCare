# SolarCare: Functional and non-functional requirements

> One page for the review. Every requirement says HOW it is verified, so a reviewer can check it.
> Owner: Dev 1 (product and frontend). Last updated: 2026-11-06.

## Functional requirements

| Id | Requirement | How it is verified |
|---|---|---|
| FR-01 | A business owner can create a workspace (register) and add technician accounts | Register, then add a technician on the Team page; the technician can sign in |
| FR-02 | The owner can register customers and their installed solar systems (panels, inverter, batteries, installation date) | Add a customer and a system; both appear in the lists |
| FR-03 | The owner can define maintenance plans and sell a plan to a system | Create a plan, sell it to a system; the system shows the active plan |
| FR-04 | The server generates the recurring visit dates without duplicates | Selling a plan creates the right number of visits; the database refuses a duplicate (unique key) |
| FR-05 | An assigned technician can complete a checklist with notes and photos on a phone and mark the visit completed | Sign in as the technician, open the visit on a phone, complete it |
| FR-06 | A customer can open a secure, read-only report without an account | Open the report link in a private window |
| FR-07 | The owner can identify plans that are about to expire and see the pilot figures | Renewals page and the Overview numbers |

## Non-functional requirements

| Id | Area | Measurable requirement | How it is verified |
|---|---|---|---|
| NFR-01 | Phone use | Every screen works at 375, 768 and 1280 px widths without horizontal scrolling or clipped controls; primary inputs and action buttons have touch targets at least 44 px tall. | Manually check every screen in light and dark mode at each width, including dialogs, loading, empty and error states; confirm document scroll width does not exceed viewport width. Visual verification pending. |
| NFR-02 | Tenant privacy | Every authenticated read or mutation of business data is scoped to the signed-in business; another business's resource identifiers return 404 and mutations leave the resource unchanged. | With two businesses, substitute business B's identifiers in business A's detail and mutation requests; confirm 404, no leaked records in lists, and unchanged B data. Automated tenant-isolation integration tests to be added; manual checks pending. |
| NFR-03 | Input validation | Every API route validates applicable body, query and identifier inputs before using them; malformed input returns a 4xx response and causes no database mutation. | Run schema unit tests for plan, customer, visit assignment and completion rules. Audit all API routes and exercise invalid bodies, query values and identifiers; endpoint integration tests to be added. Schema tests alone do not verify route enforcement. |
| NFR-04 | Authorization | Every protected endpoint rejects unauthenticated callers with 401; server-side checks reject callers with the wrong role with 403. A technician cannot start or complete another technician's visit. | Call owner-only endpoints as a technician and technician-only endpoints as an owner, then call protected endpoints signed out. Test another technician's visit and confirm rejection with no mutation (404 is acceptable for concealed resources). Automated authorization integration tests to be added; manual checks pending. |
| NFR-05 | Report links | Production report tokens contain at least 128 bits of cryptographic randomness; only their hashes are persisted. At or after expiry, and immediately after revocation, access fails. Unknown, expired and revoked tokens show the same customer message. | Review token generation and stored report records for entropy and absence of raw tokens; exercise valid, unknown, expired and revoked links, including the expiry boundary. Confirm the message is “This link is no longer valid” for all three invalid cases. Real-backend integration tests to be added; the current fake report API does not satisfy cryptographic token generation or hash-only storage. |
| NFR-06 | Tests | Unit tests cover recurring schedule boundaries (including leap years and month ends), overdue and assignment rules for all five visit statuses, active-subscription selection, and every declared plan/customer/visit validation rule. All unit tests must pass. Endpoint integration coverage is to be added. | Run `npm test` and review the four files in `tests/unit/`. No endpoint integration tests currently exist; tenant isolation, validation, authorization, subscription creation and report-link lifecycle integration tests are to be added. |
| NFR-07 | Deployment | The deployed app is reachable at a documented public HTTPS URL with a valid TLS certificate; HTTP requests redirect to HTTPS and the browser reports no mixed-content requests. | Deployment URL to be added. Open it in a private browser window, check the certificate and network requests, and confirm an HTTP request redirects to HTTPS. Deployment verification pending. |
