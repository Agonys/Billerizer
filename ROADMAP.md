# Billerizer v2: Roadmap

Step-by-step breakdown of every phase. Overall design and decisions: [PLAN.md](PLAN.md).

## Phase 0: Environment & skeleton ✅
1. ✅ Repo, `.gitignore`
2. ✅ NestJS project (ESM, pnpm, Vitest)

## Phase 1: Database foundation + Categories ✅
1. ✅ Postgres in Docker
2. ✅ Drizzle, schema and first migration
3. ✅ Categories CRUD with search, validation, 404/409 handling
4. ✅ OpenAPI UI at `/api/docs`
5. ✅ e2e tests against a throwaway Postgres

## Phase 2: Accounts & Transactions ✅
1. ✅ `Account` entity (name, currency, opening balance + date) + migration
2. ✅ `Transaction` entity: `numeric(14,2)`, `date`, relationships (Account required, Category optional; decide what happens when a category is deleted), indexes
3. ✅ Accounts endpoints (list, create, update)
4. ✅ Transactions CRUD
5. ✅ Filtering (date range, account, category, direction, text search), sorting, paging (response with total count)
6. ✅ Extract business logic from controllers into services (when and why)
7. ✅ Dev data seeder: realistic fake transactions in Development
8. ✅ Unit tests for business logic; e2e tests for each new module
9. ✅ CI: GitHub Actions running build + tests on push

**Done when:** you can create a transaction with a category and list it filtered by month with paging; tests pass in CI.

## Phase 3: Auth & multi-user
1. Pick the auth approach; `users` and session tables (DisplayName, AvatarUrl) + migration
2. Cookie auth config: 401/403 instead of redirects; HttpOnly/Secure/SameSite
3. Login / logout / `me` endpoints
4. Roles (Admin, User, Demo); admin seeding from secrets; admin-only create-user endpoint (no public sign-up)
5. Ownership: `UserId` on Account/Category/Transaction (migration; reset dev data), unique (UserId, Name) for categories
6. Current-user decorator; every service query filtered by `userId`
7. Require auth by default (global guard); only login is marked public
8. Default account created with every new user
9. Demo user: seeded data, read-only policy (writes → 403)
10. Login rate limiting + lockout
11. Isolation tests (user A can't read or change user B's data)
12. Profile endpoint (display name, avatar)

**Done when:** tests prove isolation; the demo user can read but not write.

## Phase 4: HAR import
1. Capture a real HAR, sanitize it, study the structure, save a fake-data test fixture (never commit a real HAR)
2. HAR types + shape validation
3. `BankHarParser` interface + the first bank parser, unit-tested against the fixture
4. Upload endpoint: multipart, size limit, in-memory only, target account
5. Deduplication: `ExternalHash` + unique index
6. `ImportBatch` entity: import history endpoint, undo an import
7. (Optional) Preview → confirm flow

**Done when:** importing the same file twice adds 0 rows the second time; undo removes a batch.

## Phase 5: Dashboard
1. Range enum (1m/3m/6m/1y/3y/all) + date range helper, unit-tested
2. Summary tiles endpoint
3. Balance history: opening balance + running sum, bucketed by day/week/month depending on range
4. Category distribution: top 5 + "rest"
5. Last transactions (5–10, incoming and outgoing)
6. Optional account filter on all dashboard endpoints (default: all accounts)
7. Performance pass: inspect generated SQL, add indexes

**Done when:** tests against known seeded data return the expected numbers.

## Phase 6: Recurring payments & calendar
1. `RecurringPayment` entity + CRUD
2. Recurrence logic (monthly on day X; day 31 in short months), unit-tested
3. Matching transactions to occurrences (category + amount tolerance + date window)
4. Calendar endpoint per month: paid / upcoming / overdue
5. "Upcoming payments" summary tile

**Done when:** the calendar shows correct paid/upcoming status for seeded data.

## Phase 7: Audit log
1. `AuditLog` entity (JSON details column)
2. Record create/update/delete from services (interceptor)
3. Explicit events (login, import completed, import undone)
4. Audit log endpoint with filtering + paging
5. Retention (delete old entries)

**Done when:** every change and import shows up in the log endpoint.

## Phase 8: Production & deployment
1. Production config review (env vars, nothing secret in images)
2. Health check endpoint
3. Structured logging (JSON logs)
4. Multi-stage `Dockerfile` + `.dockerignore`
5. Production compose: db (no published port) + api + Caddy (serves frontend, proxies `/api`, HTTPS)
6. Applying migrations in production (separate migrate step vs at startup: decide)
7. VPS setup: SSH keys, firewall, Docker
8. Domain + HTTPS via Caddy
9. Database backups (`pg_dump` schedule, tested restore)
10. CI/CD: build image → GitHub Container Registry → deploy

**Done when:** the app runs on the VPS over HTTPS, and a backup restore has been tested.

## After the backend
Frontend (SvelteKit single-page app).

**Backlog (later):** transfers between own accounts (excluded from income/expense), multiple currencies,
more bank parsers, auto-categorization rules, CSV export, avatar upload, nightly demo reset.
