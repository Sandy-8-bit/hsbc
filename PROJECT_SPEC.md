# Merchant Banking Demo — Codex implementation specification

## Mission and non-negotiable boundaries
Build a complete, responsive, fictional merchant banking sandbox using Next.js App Router, TypeScript, Tailwind CSS v4 and Supabase. Implement working navigation, synthetic records, charts, filtering and a separate scenario administration console. This is a demonstration, not a banking service. Use the fictional identity **Aster Merchant Demo** until the owner supplies authorized branding. Do not reproduce HSBC's logo, login screen, proprietary assets or identity. Every financial screen must display a persistent, non-dismissible `DEMO — SIMULATED DATA — NOT A BANK ACCOUNT` label, including mobile layouts, print views and exports. No real financial credentials, account identifiers, payment rails or real money movement. Do not implement a mode that removes the demo disclosure.

## Design direction
The supplied sample is a desktop merchant overview with left navigation, top notification/profile bar, merchant summary, four KPI cards and recent transactions. Preserve that information hierarchy, not the real bank identity. Public HSBC design material describes restrained use of red, clear typography and logical layouts; use these general principles with an original visual identity.

Sources (visual inspiration only, not a verified merchant product specification):
- https://create.hsbc/external/newsfeed/why-creative-direction-matters.html
- https://create.hsbc/

Use original tokens: primary #A51C38, sidebar #641D30, active #8E2941, background #F5F6F8, surface #FFFFFF, text #20252C, muted #667085, border #DDE1E6. Semantic success #18764A, warning #946000, danger #B42318. Use Arial or Inter, 14px body, 24–28px page heading, tabular numerals. Desktop sidebar 232px, header 72px, content padding 32px, 16px gaps. Use restrained borders, 6–8px radius, minimal shadows, Lucide icons, accessible contrast and visible keyboard focus. No decorative gradients. On mobile use a drawer and stacked KPI cards; tables scroll horizontally or render accessible cards.

## Stack and project structure
- Next.js stable App Router, TypeScript strict, Tailwind v4, shadcn/ui where useful, Lucide, Recharts, TanStack Query, React Hook Form, Zod.
- Supabase Postgres, Auth, RLS; use @supabase/ssr for authenticated admin sessions. Server-only service key, never expose it to browser. Use SQL migrations and deterministic seed data.
- Vitest and Playwright for unit/integration/E2E tests. ESLint and typecheck scripts.
- Organize `app/(demo)`, `app/admin`, `app/api/demo`, `components`, `lib`, `supabase/migrations`, `supabase/seed.sql`, `tests`.
- Include `.env.example`, README, setup instructions, and a local Supabase workflow. Never commit secrets.

## Access and presentation
- `/` is a clearly labeled demo welcome page with a display alias field and Enter Demo button. Accept any nonempty fictional alias without authentication; do not ask for passwords, OTPs or banking credentials. An optional sample persona can be selected with one click. Do not store entered alias as a credential.
- Demo users have read-only access to the published synthetic scenario. No edit controls on presentation pages. The persistent demo disclosure remains visible at all times.
- `/admin/login` uses actual Supabase Auth for authorized scenario editors; no arbitrary credential bypass. Admin is a separate console with a distinct layout. Enforce authorization server-side and in RLS, not just by hiding navigation. Unauthorized requests return 401/403.
- Admin actions update draft scenarios. Publish a version explicitly to update the read-only demo. Show scenario name and version on presentation pages. Allow resetting to original seed. Keep audit history. Do not allow changing the disclosure or using real bank branding.

## Pages and functionality
| Route | Requirements |
|---|---|
| /dashboard | Merchant name, synthetic ID, status, simulated available balance, pending settlements, transaction count, successful payments, pending settlement count, refunds, recent transaction table, revenue chart, payment-method breakdown, date filter |
| /transactions | Search, status/type/method/date/amount filters, pagination, sortable columns, transaction detail drawer, clearly labeled sample export |
| /accounts | Fictional account aliases, simulated balances, holds, account history; no real account numbers or IFSC |
| /merchant-services | Fictional stores, POS terminal inventory, payment-method settings preview, nonfunctional QR/payment-link mockups explicitly marked demo |
| /payments | Simulated incoming/outgoing payments, beneficiary examples, scheduled payments and approval history; no external payment execution |
| /settlements | Pending/completed/failed batches, gross, fees, tax, net, scheduled date, reconciliation preview |
| /refunds | Full/partial synthetic refund history, status and related transaction |
| /disputes | Sample dispute cases, reasons, status, timeline |
| /cards | Fictional business card summaries with masked non-real identifiers, sample limits and activity; no card credential fields |
| /reports | Date-range reports, revenue trends, method mix, store breakdown, settlement and refund summaries; demo-marked CSV exports |
| /account-management | Sample team members, roles, business profile and maker/checker workflow explanation |
| /notifications | Synthetic alerts, read/unread local UI state, notification details |
| /settings | Local display preferences, timezone, notification preview; disclosure cannot be disabled |
| /support | FAQ, synthetic support cases, help information; no real bank contact impersonation |
| /admin | Scenario overview, draft/published version, audit activity |
| /admin/scenarios | Create, clone, preview, publish, reset synthetic scenarios |
| /admin/transactions | Add/update/delete draft synthetic transactions including transaction date, amount, method, type and status; validate inputs and record audit events |
| /admin/merchant | Edit fictional merchant profile, stores and scenario opening balance |
| /admin/settlements | Manage draft settlement batches and linked records |
| /admin/content | Manage sample notifications, support cases, team members and other demo content |
| /admin/audit | Read-only history of scenario changes and publishing |

## Dashboard details
Use a horizontal merchant summary with icon, merchant name, merchant ID, status, simulated available balance and pending settlement. Below it show four KPI cards in a responsive grid. Recent transactions columns: Date & Time, Reference, Type, Amount, Status. Include View All, loading skeleton, empty state, error/retry state, and accessible status text. Header includes notifications, demo persona and logout. Display INR using Intl.NumberFormat('en-IN', {style:'currency',currency:'INR'}). Use Asia/Kolkata display timezone, store timestamps as timestamptz.

## Data model
All business tables are synthetic and scoped to scenario/version. Use UUID primary keys, foreign keys, timestamps and indexes. Store monetary values as bigint integer paise, not floating point. Validate positive transaction amounts and supported enum values. Use `DEMO-` prefixes for all visible identifiers.

| Table | Key fields |
|---|---|
| admin_profiles | user_id, role, active |
| scenarios | id, name, description, created_by, published_version_id |
| scenario_versions | id, scenario_id, version_number, state (draft/published/archived), opening_balance_paise, created_at |
| merchants | id, version_id, display_name, demo_reference, status, category |
| stores | id, version_id, merchant_id, name, location_label |
| terminals | id, version_id, store_id, demo_reference, status |
| transactions | id, version_id, merchant_id, store_id, demo_reference, occurred_at, amount_paise, type, method, status, description |
| settlements | id, version_id, demo_reference, scheduled_at, completed_at, status, gross_paise, fee_paise, tax_paise |
| settlement_items | settlement_id, transaction_id |
| refunds | id, version_id, transaction_id, amount_paise, occurred_at, status |
| disputes | id, version_id, transaction_id, reason, status, opened_at |
| demo_accounts | id, version_id, alias, demo_reference, status |
| demo_cards | id, version_id, alias, status, limit_paise |
| demo_team | id, version_id, display_name, role |
| notifications | id, version_id, title, message, created_at, severity |
| support_cases | id, version_id, subject, status, created_at |
| audit_events | id, actor_id, scenario_id, entity_type, entity_id, action, before_json, after_json, created_at |

Published versions are immutable. All editing happens in drafts. Publishing is atomic and records actor and timestamp. RLS denies all anonymous writes, restricts admin writes to authorized roles and draft records, and permits only approved synthetic published data through read-only server endpoints. Audit records are append-only. Validate scenario membership for all foreign-key relationships.

## Seed data and calculations
Seed on initial setup; no empty dashboard on first run. Use a deterministic generator with a fixed reference date of 2026-12-12 and 60–100 fictional transactions spanning 30 days, plus 3 stores, 5 terminals, 8 settlements, 6 refunds, 3 disputes, 8 notifications and 4 support cases. Include example transaction rows:

| Reference | Date (IST) | Type | Amount INR | Status |
|---|---|---|---:|---|
| DEMO-TXN-001 | 2026-12-12 14:00 | Payment | 15750 | Successful |
| DEMO-TXN-002 | 2026-12-12 13:20 | Refund | 1250 | Processed |
| DEMO-TXN-003 | 2026-12-11 17:45 | Payment | 27500 | Successful |
| DEMO-TXN-004 | 2026-12-11 16:10 | Settlement | 52000 | Pending |
| DEMO-TXN-005 | 2026-12-10 12:18 | Payment | 8900 | Successful |

Link refunds and settlements to valid synthetic payment records. Define one authoritative calculation service: counts and charts derive from records; settlement net = gross minus fees and tax; pending settlement sums pending batch net; simulated available balance = scenario opening balance plus completed net settlements minus any separately modeled outgoing debits. Avoid double-counting refunds or settlement rows. Document refund treatment and enforce consistency. Do not allow independent overrides of computed KPI totals. Recompute after draft edits and publication. Date filters affect activity metrics; account balance is a snapshot as of the selected end date. Default filter covers seed dates.

## Admin editing experience
Provide a table with filters, row detail, edit form and validation for synthetic amount and timestamp. Require confirmation for deletion and publishing. Preview draft with the same demo labels as published view. Show before/after audit records, validation errors, success feedback, and optimistic concurrency checks. Refresh published query cache after publish. Scenario opening balance is editable in draft; dashboard values remain derived. Reset restores the original deterministic fixture without deleting audit history.

## API contract
Use typed server route handlers or server actions. Suggested endpoints: GET /api/demo/dashboard, /transactions, /transactions/:id, /accounts, /settlements, /refunds, /reports, /notifications; authenticated admin CRUD under /api/admin/scenarios/:id/draft; POST /api/admin/scenarios/:id/publish and /reset; GET /api/admin/audit. Validate all inputs with Zod, use pagination and bounded date ranges, return consistent error envelopes. Never connect to banking APIs. Sample exports include DEMO in filename, headers and every row; print views repeat the disclosure on every page. No authentic-looking bank statements or proof-of-funds documents.

## Implementation sequence
1. Scaffold project, install dependencies, configure environment and lint/typecheck.
2. Create migrations, RLS policies, seed fixtures and calculation tests.
3. Implement demo entry, admin auth and route authorization.
4. Build responsive shell, reusable cards/tables/charts and dashboard.
5. Implement remaining read-only pages and reports.
6. Implement admin draft editing, validation, audit, publishing and reset.
7. Add loading/error/empty states, accessibility and responsive testing.
8. Run lint, typecheck, unit and E2E tests; fix failures and document startup commands.

## Acceptance criteria
- First launch after seeding displays a populated dashboard with working navigation and consistent metrics.
- Demo entry accepts any nonempty alias, requests no financial credentials and grants no admin permissions.
- Admin can change synthetic dates and amounts in draft; publishing updates dashboard and reports consistently; original published versions remain immutable.
- Presentation pages have no editing controls and always display clear demo labeling, including mobile, print and exports.
- Anonymous users cannot mutate database records or access admin APIs, even by direct requests.
- Invalid amounts, inconsistent links and unauthorized scenario access are rejected.
- Filters, pagination, details, charts, reset and audit history work end to end.
- No real bank logo, real account credentials, real money transfer or external banking integration exists.
- README includes exact installation, Supabase setup, migration/seed, admin provisioning and run/test instructions.

## Codex execution instruction
Read this entire specification before coding. Inspect the repository first and preserve unrelated work. If empty, scaffold the app. Implement working features rather than static placeholders; explicitly label simulated operations. Make reasonable technical decisions and document them. Do not claim production banking readiness. Report files changed, commands executed, test results and remaining blockers. Do not invent Supabase credentials; if unavailable, implement migrations and document setup while keeping a clearly labeled local fixture preview available.
