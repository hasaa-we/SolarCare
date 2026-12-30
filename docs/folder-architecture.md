# SolarCare Folder Architecture

This project is organized around a Next.js App Router architecture with a clear separation between UI, API routes, domain logic, and persistent data access. The codebase has expanded substantially, and the folder layout now reflects a SaaS dashboard, customer and service management app, and a multi-role operational workflow.

At a high level:

- `src/app/` defines routes, route handlers, and page-level composition
- `src/components/` holds reusable UI and feature-specific dashboard components
- `src/server/` contains server-only business logic, validation, auth, and Prisma repositories
- `src/lib/` contains shared client/server helpers and API wrappers
- `src/generated/prisma/` is generated Prisma output used for type-safe DB access
- `prisma/` stores the database schema and migration history
- `docs/` holds project knowledge and technical references

---

## 1. High-level project structure

```text
solarcare/
├─ docs/                     # Product and engineering documentation
├─ prisma/                   # Prisma schema + migrations
├─ public/                   # Static assets served directly by the web app
├─ src/
│  ├─ app/                   # App Router pages and API routes
│  ├─ components/            # Reusable UI and feature components
│  ├─ generated/             # Generated Prisma client artifacts
│  ├─ hooks/                 # Reusable React hooks
│  ├─ lib/                   # API helpers, domain utilities, request wrappers
│  ├─ server/                # Server-side auth, validation, services, repositories
│  ├─ styles/                # App-wide and landing-page CSS
│  └─ ...
├─ AGENTS.md                 # Repo-specific agent instructions
├─ README.md                 # Project overview and setup guidance
├─ components.json           # shadcn/ui configuration
├─ eslint.config.mjs         # ESLint config
├─ next.config.ts            # Next.js config
├─ next-env.d.ts             # TS Next.js type declarations
├─ package.json              # Scripts and dependencies
├─ postcss.config.mjs        # Tailwind/PostCSS config
├─ prisma.config.ts          # Prisma config
├─ tsconfig.json             # TypeScript compiler config
├─ tsconfig.tsbuildinfo      # Build metadata
└─ ...
```

---

## 2. Root-level folders and files

### `docs/`
Project documentation and architecture references.

Current contents include:

- `PROJECT_CONTEXT.md` — business context and project goals
- `authentication.md` — authentication flow and requirements
- `database-schema.md` — domain and schema reference
- `folder-architecture.md` — this document
- `solarcare-erd.mmd` and `solarcare-erd.png` — entity relationship diagram

This folder acts as the project knowledge base for humans and AI assistants.

### `prisma/`
The canonical database layer for the project.

Responsibilities:

- `schema.prisma` — Prisma schema and DB model definitions
- `migrations/` — SQL migration history for schema evolution
- `migration_lock.toml` — Prisma migration lock metadata

This is the source of truth for the database model and schema versioning.

### `public/`
Contains static files served directly by the app.

Examples include generated app placeholders and default assets such as:

- `file.svg`
- `globe.svg`
- `next.svg`
- `vercel.svg`
- `window.svg`

These are public-facing assets and can be replaced or supplemented with brand-specific resources as the app matures.

### Root config files

- `package.json` — scripts, dependencies, and app-level metadata
- `tsconfig.json` — TypeScript compiler options
- `next.config.ts` — Next.js runtime behavior
- `eslint.config.mjs` — lint rules and code quality checks
- `components.json` — shadcn/ui component configuration
- `postcss.config.mjs` — CSS processing setup
- `prisma.config.ts` — Prisma project configuration

These files govern runtime behavior, tooling, and frontend/backend integration.

---

## 3. `src/app/` — routing and page-level orchestration

This is the main Next.js App Router entry point. The project uses route groups to separate public, auth, and dashboard experiences while keeping URLs clean.

### Current route structure

```text
src/app/
├─ layout.tsx
├─ (auth)/
│  ├─ layout.tsx
│  ├─ login/
│  │  └─ page.tsx
│  └─ register/
│     └─ page.tsx
├─ (dashboard)/
│  ├─ layout.tsx
│  ├─ customers/
│  │  ├─ page.tsx
│  │  ├─ new/page.tsx
│  │  └─ [id]/page.tsx
│  ├─ dashboard/
│  │  └─ page.tsx
│  ├─ plans/
│  │  ├─ page.tsx
│  │  └─ new/page.tsx
│  ├─ renewals/
│  │  └─ page.tsx
│  ├─ systems/
│  │  └─ page.tsx
│  ├─ team/
│  │  └─ page.tsx
│  ├─ technician/
│  │  ├─ page.tsx
│  │  └─ visits/
│  │     └─ [id]/page.tsx
│  └─ visits/
│     └─ page.tsx
├─ (marketing)/
│  ├─ layout.tsx
│  └─ page.tsx
├─ api/
│  ├─ auth/
│  │  └─ [...all]/route.ts
│  ├─ customers/
│  │  ├─ route.ts
│  │  └─ [id]/route.ts
│  ├─ plans/
│  │  └─ route.ts
│  ├─ register/
│  │  └─ route.ts
│  ├─ subscriptions/
│  │  └─ route.ts
│  ├─ systems/
│  │  └─ route.ts
│  ├─ technicians/
│  │  └─ route.ts
│  └─ visits/
│     ├─ route.ts
│     ├─ [id]/route.ts
│     ├─ [id]/complete/route.ts
│     └─ [id]/start/route.ts
└─ ...
```

### Responsibilities of `src/app/`

- page routes for landing, auth, dashboard, customer, subscription, and field-service flows
- route handlers under `app/api` for domain operations and data fetching
- route grouping by user role and product area
- top-level app layout and route-specific wrappers

This layer orchestrates the request lifecycle but keeps business rules in the server layer instead of embedding them directly in the page code.

---

## 4. `src/components/` — reusable UI and feature modules

This folder contains the app’s reusable UI and feature-specific React components. Components are organized by responsibility instead of being dumped into a single flat structure.

### Current structure

```text
src/components/
├─ auth/
│  ├─ login-form.tsx
│  └─ register-form.tsx
├─ dashboard/
│  ├─ customers/
│  │  ├─ customer-details.tsx
│  │  ├─ customer-form.tsx
│  │  └─ customer-list.tsx
│  ├─ plans/
│  │  ├─ plan-card.tsx
│  │  ├─ plan-form.tsx
│  │  └─ plan-list.tsx
│  ├─ subscriptions/
│  │  ├─ sell-plan-dialog.tsx
│  │  └─ system-plan-section.tsx
│  ├─ systems/
│  │  ├─ system-card.tsx
│  │  ├─ system-form.tsx
│  │  └─ system-list.tsx
│  ├─ team/
│  │  ├─ add-technician-dialog.tsx
│  │  └─ team-view.tsx
│  ├─ technician/
│  │  ├─ my-visits.tsx
│  │  └─ visit-checklist.tsx
│  └─ visits/
│     ├─ visit-card.tsx
│     └─ visit-list.tsx
├─ forms/
│  └─ field.tsx
├─ landingPage/
│  ├─ care-workflow.tsx
│  ├─ cta.tsx
│  ├─ explore-link.tsx
│  ├─ features.tsx
│  ├─ footer.tsx
│  ├─ hero.tsx
│  ├─ how-it-works.tsx
│  ├─ navbar.tsx
│  ├─ product-preview.tsx
│  └─ scene-provider.tsx
├─ layout/
│  ├─ app-shell.tsx
│  ├─ app-sidebar.tsx
│  ├─ bottom-navigation.tsx
│  ├─ empty-state.tsx
│  ├─ nav-items.ts
│  ├─ page-header.tsx
│  ├─ topbar.tsx
│  └─ user-menu.tsx
├─ ui/
│  ├─ badge.tsx
│  ├─ button.tsx
│  ├─ card.tsx
│  ├─ dialog.tsx
│  ├─ dropdown-menu.tsx
│  ├─ input.tsx
│  ├─ label.tsx
│  ├─ select.tsx
│  ├─ separator.tsx
│  ├─ sheet.tsx
│  ├─ sidebar.tsx
│  ├─ skeleton.tsx
│  ├─ sonner.tsx
│  ├─ table.tsx
│  ├─ tabs.tsx
│  ├─ textarea.tsx
│  └─ tooltip.tsx
├─ theme-provider.tsx
├─ theme-toggle.tsx
└─ ...
```

### Component categories

- `ui/` — reusable primitive interfaces built for the app shell and forms
- `layout/` — shell, sidebar, topbar, navigation, page headers, mobile navigation, empty states
- `landingPage/` — marketing page sections for the public-facing homepage
- `auth/` — login and registration forms
- `dashboard/` — domain-specific customer, plan, subscription, system, technician, and visit views
- `forms/` — shared form-field helpers and patterns

This folder keeps presentation logic and cross-feature UI separate from the data access layer.

---

## 5. `src/server/` — server-side business logic and data layer

This is the primary backend boundary in the project. It separates explicit business logic from UI and HTTP routing.

```text
src/server/
├─ auth/
│  ├─ auth.ts
│  ├─ permissions.ts
│  └─ session.ts
├─ db/
│  └─ prisma.ts
├─ repositories/
│  ├─ business.repository.ts
│  ├─ customer.repository.ts
│  ├─ plan.repository.ts
│  ├─ subscription.repository.ts
│  ├─ system.repository.ts
│  ├─ technician.repository.ts
│  ├─ user.repository.ts
│  └─ visit.repository.ts
├─ services/
│  ├─ auth.service.ts
│  ├─ customer.service.ts
│  ├─ plan.service.ts
│  ├─ subscription.service.ts
│  ├─ system.service.ts
│  ├─ technician.service.ts
│  ├─ visit.dto.ts
│  └─ visit.service.ts
├─ validators/
│  ├─ auth.ts
│  ├─ common.ts
│  ├─ customer.ts
│  ├─ plan.ts
│  ├─ subscription-query.ts
│  ├─ subscription.ts
│  ├─ system-query.ts
│  ├─ system.ts
│  ├─ technician.ts
│  ├─ visit-query.ts
│  └─ visit.ts
├─ dates.ts
├─ errors.ts
└─ ...
```

### Responsibilities

- `auth/` — Better Auth setup, permissions, and session/session-related logic
- `db/prisma.ts` — singleton Prisma client used across the app
- `validators/` — Zod validation for request payloads and query structures
- `repositories/` — Prisma-based data access layer for customers, plans, subscriptions, systems, technicians, visits, and users
- `services/` — business logic, workflow rules, DTO shaping, and domain operations
- `errors.ts` — custom error types and centralized error handling patterns
- `dates.ts` — server-side date utilities used by scheduling and operational flows

This matches the intended layered architecture:

- API routes parse HTTP inputs
- validators enforce expected request shapes
- services apply business rules
- repositories interact with Prisma
- DB access stays isolated from UI concerns

This is the strongest domain boundary in the app and should remain the default place for business-logic additions.

---

## 6. `src/lib/` — shared helpers and client/server API wrappers

This folder contains reusable helper logic and typed API access utilities used by both the UI and server-adjacent parts of the codebase.

```text
src/lib/
├─ api-client.ts
├─ api-response.ts
├─ auth-api.ts
├─ auth-client.ts
├─ checklist.ts
├─ customers-api.ts
├─ equipment.ts
├─ form-helpers.ts
├─ plans-api.ts
├─ plans.ts
├─ schedule-preview.ts
├─ subscriptions-api.ts
├─ subscriptions.ts
├─ systems-api.ts
├─ technicians-api.ts
├─ utils.ts
├─ visits-api.ts
├─ visits.ts
└─ ...
```

### Common responsibilities

- API access wrappers and request helpers
- response-shape normalization and typed clients
- form helpers and client-side utility logic
- domain helpers such as equipment, plans, subscriptions, visits, scheduling previews, and checklists

This folder is not the main business layer, but it is the shared utility layer that supports both front-end interaction and backend integration.

---

## 7. `src/generated/prisma/` — generated Prisma client output

This folder contains the generated Prisma client artifacts created by `prisma generate`.

It includes model-specific files such as:

- `models/Business.ts`
- `models/Customer.ts`
- `models/MaintenancePlan.ts`
- `models/MaintenanceVisit.ts`
- `models/SolarSystem.ts`
- `models/Subscription.ts`
- `models/User.ts`
- `models/VisitReport.ts`

The generated client is used by the app for type-safe database access. This code is generated and should generally not be edited manually.

---

## 8. `src/styles/` — styling layer

```text
src/styles/
├─ globals.css
├─ landing.css
```

Responsibilities:

- `globals.css` — shared app-wide styling, Tailwind layers, and global theme rules
- `landing.css` — marketing and landing-page-specific styling

This keeps public-facing visuals and app-wide styling separated from component logic.

---

## 9. `src/hooks/` — custom React hooks

This folder contains browser-specific and reusable behavior hooks.

Current example:

- `use-mobile.ts` — detects mobile viewport state for responsive layout behavior

This helps keep component code cleaner and isolates interaction logic from view rendering.

---

## 10. `public/` and static assets

Public assets are served directly by the web server and are not processed by the React app bundle.

They are useful for:

- brand icons and SVGs
- static visual assets
- generic public files and placeholders
- files that should be available without application routing

---

## 11. Data flow architecture

The project now follows a layered data flow that is common in SaaS dashboards:

```text
Browser / UI
  -> Next.js page or route handler
  -> server validators and services
  -> Prisma repositories
  -> PostgreSQL database
```

This structure reduces coupling between:

- presentation logic
- HTTP request handling
- business rules
- persistence and database models

The app keeps request shaping and page composition at the route boundary while enforcing real workflow rules inside the server layer.

---

## 12. Architectural intent

The codebase is shaped for a solar service management SaaS with the following goals:

- maintainability through clearer feature boundaries
- role-aware operational workflows for admins, technicians, and managers
- mobile-first layout support for field and office users
- strong validation and service-layer business rules
- Prisma-based persistence and schema consistency
- reusable UI without tight coupling to business logic

The project is no longer a generic template; it is organized around SolarCare’s operational domain: customers, maintenance plans, subscriptions, systems, visits, technicians, and service workflows.

---

## 13. Recommended contributor mental model

When adding or updating a feature, follow the project’s current structure:

1. Add or update a page in `src/app/`
2. Build or reuse UI in `src/components/`
3. Add validation in `src/server/validators/`
4. Implement business logic in `src/server/services/`
5. Use Prisma access in `src/server/repositories/`
6. Expose helper utilities in `src/lib/`
7. Keep shared styling in `src/styles/`
8. Store schema changes in `prisma/`

This keeps feature work predictable and aligned with the project’s architecture as it continues to grow.
