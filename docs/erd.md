# SolarCare: Entity relationship diagram

> The data model at a glance: entities, relations, tenant keys and uniqueness rules.
> **`prisma/schema.prisma` is the source of truth.** The column details are in `docs/database-schema.md`; this page is the picture and the rules around it.
> Owner: Dev 2 (platform and backend). Last updated: 7 November 2026.

## Diagram

```mermaid
erDiagram
  Business ||--o{ user : employs
  Business ||--o{ Customer : has
  Business ||--o{ MaintenancePlan : defines
  Customer ||--o{ SolarSystem : owns
  SolarSystem ||--o{ Subscription : "is covered by"
  MaintenancePlan ||--o{ Subscription : "is sold as"
  Subscription ||--o{ MaintenanceVisit : generates
  user |o--o{ MaintenanceVisit : "is assigned to"
  MaintenanceVisit ||--o{ ChecklistResult : has
  MaintenanceVisit ||--o{ VisitPhoto : has
  MaintenanceVisit ||--o{ VisitReport : has
  user ||--o{ session : has
  user ||--o{ account : has

  Business {
    string id PK
    string name
    string email
    string phone
    datetime createdAt
  }
  user {
    string id PK
    string email UK
    string name
    enum role "OWNER or TECHNICIAN"
    string businessId FK
  }
  session {
    string id PK
    string token UK
    datetime expiresAt
    string userId FK
  }
  account {
    string id PK
    string providerId
    string password "hashed by Better Auth"
    string userId FK
  }
  Customer {
    string id PK
    string businessId FK
    string name
    string phone
    string address
  }
  SolarSystem {
    string id PK
    string businessId FK
    string customerId FK
    enum panelType
    int panelCount
    int panelWattage
    enum inverterType
    int inverterPowerWatts
    int inverterCount
    enum batteryType
    int batteryCount
    int batteryVoltage
    int batteryCapacityAh
    date installedAt
  }
  MaintenancePlan {
    string id PK
    string businessId FK
    string name
    decimal price "current price"
    string currency
    int intervalMonths
    int durationMonths
  }
  Subscription {
    string id PK
    string businessId FK
    string solarSystemId FK
    string planId FK
    date startDate
    date endDate
    decimal priceSnapshot "price at the time of the sale"
    string currency
    enum status
  }
  MaintenanceVisit {
    string id PK
    string businessId FK
    string subscriptionId FK
    int sequenceNumber "unique with subscriptionId"
    date dueDate
    enum status
    string technicianId FK
    datetime startedAt
    datetime completedAt
    string summary
    string recommendations
  }
  ChecklistResult {
    string id PK
    string businessId FK
    string visitId FK
    string itemKey "unique with visitId"
    enum status
    string notes
  }
  VisitPhoto {
    string id PK
    string businessId FK
    string visitId FK
    string storageKey UK "key in private storage"
    string contentType
    int sizeBytes
  }
  VisitReport {
    string id PK
    string businessId FK
    string visitId FK
    int version "unique with visitId"
    string summary "frozen copy"
    string recommendations "frozen copy"
    string tokenHash UK "hash only, never the token"
    datetime expiresAt
    datetime revokedAt
  }
```

`Business` also has a direct relation to every business-owned table through `businessId` (the "tenant key"). Those lines are left out of the picture to keep it readable.

Customers have **no account**. `Customer` is a record that a solar company keeps. Only `user` rows (OWNER and TECHNICIAN) can sign in, and each belongs to exactly one `Business`. A customer only ever sees a read-only report link (`VisitReport`).

## Relations

| From | To | Kind | Meaning |
|---|---|---|---|
| Business | user, Customer, MaintenancePlan | one to many | A company has staff, customers and plans |
| Business | SolarSystem, Subscription, MaintenanceVisit, ChecklistResult, VisitPhoto, VisitReport | one to many | Every business-owned row carries `businessId` |
| Customer | SolarSystem | one to many | A customer can own several systems |
| SolarSystem | Subscription | one to many | A system can have several plans over time (a renewal is a new row) |
| MaintenancePlan | Subscription | one to many | A plan is sold many times |
| Subscription | MaintenanceVisit | one to many | A sale generates its visits |
| user (technician) | MaintenanceVisit | one to many, optional | A visit has no technician until it is assigned |
| MaintenanceVisit | ChecklistResult, VisitPhoto, VisitReport | one to many | Findings, pictures and report links of one visit |
| user | session, account | one to many | Better Auth tables |

**A plan is sold to a system, not to a customer.** "Which plan does this customer have?" is answered by looking at each of the customer's systems for an active subscription. "No plan" means no active subscription.

## Tenant keys: how one company is kept away from another

1. **Every business-owned table has `businessId`**, and every query filters by it (repositories take `businessId` as their first argument). The value always comes from the server session.
2. **Composite foreign keys** make the database itself refuse a link across companies. A child row points to its parent with `(parentId, businessId)`, and the parent has `@@unique([id, businessId])` for that purpose:

| Child | Parent | Foreign key |
|---|---|---|
| SolarSystem | Customer | `(customerId, businessId)` |
| Subscription | SolarSystem | `(solarSystemId, businessId)` |
| Subscription | MaintenancePlan | `(planId, businessId)` |
| MaintenanceVisit | Subscription | `(subscriptionId, businessId)` |
| ChecklistResult, VisitPhoto, VisitReport | MaintenanceVisit | `(visitId, businessId)` |

3. **Not enforced by the database:** that a visit's `technicianId` is a TECHNICIAN of the same business. The service checks it (`technicianRepo.findById(businessId, id)`).
4. The automated proof is `tests/integration/tenant-isolation.test.ts`: company A, signed in, cannot read or change anything with company B's ids.

## Uniqueness and integrity rules

| Rule | Where | Why |
|---|---|---|
| `@@unique([subscriptionId, sequenceNumber])` on MaintenanceVisit | schema | Visit generation is idempotent: running it twice never creates a second copy of a visit |
| `@@unique([visitId, itemKey])` on ChecklistResult | schema | One answer per checklist item |
| `@@unique([visitId, version])` on VisitReport | schema | A visit can have several report links, each with its own version |
| `tokenHash @unique` on VisitReport | schema | The share token is looked up by its hash. The raw token is never stored |
| `storageKey @unique` on VisitPhoto | schema | One row per stored file. Only the key is saved, never a URL |
| `email @unique` on user | schema | One account per email, so one email belongs to one company |
| `@@unique([id, businessId])` on Customer, SolarSystem, MaintenancePlan, Subscription, MaintenanceVisit | schema | Targets of the composite foreign keys above |
| `priceSnapshot` on Subscription | design | Preserves what the customer agreed to; revenue adds up the snapshot, never the plan's current price |
| `onDelete: Restrict` on every business relation | schema | The database refuses to delete a row that others depend on. Only `session` and `account` cascade from `user`. The MVP has no delete buttons for business data |

## Rules that live in code, not in the database

- **Active subscription:** `status = ACTIVE` and `endDate` not in the past. It is derived (no background job), so `EXPIRED` is not written.
- **No overlapping plans** on one system. A renewal that starts on the day the old plan ends is allowed.
- **Visit lifecycle:** `SCHEDULED -> ASSIGNED -> IN_PROGRESS -> COMPLETED`, each step a guarded update.
- **Checklist items** are constants in `src/lib/checklist.ts`, not a table.
- **Calendar dates** (`installedAt`, `startDate`, `endDate`, `dueDate`) are `@db.Date` columns, handled as `"YYYY-MM-DD"` strings and converted with UTC midnight (`src/server/dates.ts`).

## Migrations

Prepared addition: `20261112210000_add_mcp_oauth` (not applied by this change). The business diagram above is unchanged. The optional authentication relationships are:

```mermaid
erDiagram
  user |o--o{ oauthClient : owns
  user |o--o{ oauthAccessToken : authorizes
  user ||--o{ oauthRefreshToken : authorizes
  user |o--o{ oauthConsent : approves
  session |o--o{ oauthAccessToken : originates
  session |o--o{ oauthRefreshToken : originates
  oauthClient ||--o{ oauthClientResource : accesses
  oauthResource ||--o{ oauthClientResource : permits
  oauthClient ||--o{ oauthAccessToken : receives
  oauthClient ||--o{ oauthRefreshToken : receives
  oauthClient ||--o{ oauthConsent : requests
  oauthRefreshToken |o--o{ oauthAccessToken : renews
  jwks {
    string id PK
    string publicKey
    string privateKey "encrypted"
  }
  oauthClientAssertion {
    string id PK
    datetime expiresAt
  }
```

These are provider-managed authentication records. Business access still comes from the verified subject's live `user.businessId` and role, never from client-supplied tenant IDs. See [chatgpt-mcp.md](./chatgpt-mcp.md).

| Migration | Adds |
|---|---|
| `init` | All tables, enums, composite foreign keys and constraints |
| `add_equipment_details` | Panel, inverter and battery detail fields on `SolarSystem` |
| `add_visit_findings` | `summary` and `recommendations` on `MaintenanceVisit` |

The same diagram as a standalone file: `docs/solarcare-erd.mmd` (and `docs/solarcare-erd.png`).
