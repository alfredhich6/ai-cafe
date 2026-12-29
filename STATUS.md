# Project Status

**Last updated:** 2026-12-29

## Current state
- React 19 + Vite frontend is published at https://alfredhich6.github.io/ai-cafe/.
- Backend PRs #1–#13 are merged. PR #13 adds persisted café profile settings through Flyway V8 with public read and Manager-only update endpoints.
- Frontend PRs #16–#34 are merged. PR #30 completes the Orders workspace, PR #31 adds the dedicated Kitchen board, PR #32 adds the visual Tables workflow, PR #33 completes Team administration, and PR #34 completes the Settings profile editor.
- Overview is connected to the protected live dashboard API: UTC-day orders, completed order value, active queue, all-time status counts, table/seat occupancy, and recent orders; it refreshes every 30 seconds.
- Tables has a responsive visual floor plan, live table status/capacity, active dine-in order assignments, and 15-second visible-screen refresh.
- Team supports Manager staff account creation, role changes, activation/deactivation, searchable accounts, active/inactive and role filters, account summary counts, manual refresh, and stale-data feedback. Existing backend safeguards prevent self-deactivation, self-demotion, and removal or demotion of the last active Manager.
- Settings now edits the persisted public café profile: display name, tagline, optional contact email, phone, and address. The public site reads and displays the saved branding/contact details. Writes require an active Manager session and CSRF.
- Kitchen has a dedicated four-stage live ticket board (New, Accepted, Preparing, Ready), with real item quantities, elapsed waiting time, one-action status transitions, and 15-second refresh.
- API base URL is configured with `VITE_API_BASE_URL`; local frontend uses `http://localhost:8080/api/v1` when the backend runs on port 8080.
- Spring Security login/logout are root-level routes, separate from versioned `/api/v1` endpoints.

## Six-part product roadmap
1. **Overview** — live operations dashboard implemented (frontend PR #29; backend PR #10).
2. **Orders** — customer submission through staff completion implemented (frontend PR #30; backend PR #11); production end-to-end verification remains.
3. **Kitchen** — dedicated live ticket board implemented (frontend PR #31).
4. **Tables** — visual floor plan and dine-in order assignment implemented (frontend PR #32; backend PR #12). Production end-to-end verification remains.
5. **Team** — Manager staff administration, searchable directory, account-state/role filters, summary counts, and refresh/error feedback implemented (frontend PR #33).
6. **Settings** — persisted café profile and Manager editor implemented (frontend PR #34; backend PR #13). Production migration/deployment and browser verification remain.

## Scope constraints
- Use only verified backend endpoints and response fields.
- Frontend visibility is not authorization; backend roles and active-account checks remain authoritative.
- Do not expose secrets or commit credentials.
- Merge routine frontend/backend work after required CI checks pass, as authorized by the owner.
- Do not make destructive production changes or weaken security controls.
- No fake orders, menu items, staff, tables, or sales values are generated.
- Café profile settings do not change currency, menu prices, historical order totals, or sales metrics.

## Verification
- Frontend PR #34: persisted Settings editor, public branding/contact display, CSRF-protected save, responsive styling, regression tests, and production build (merged; CI passed).
- Backend PR #13: Flyway V8 café profile table, public read endpoint, Manager-only read/update endpoints, validation, PostgreSQL integration tests (merged; CI passed).
- Frontend PR #33: Team summary counts, username search, role/status filters, manual refresh, stale-data feedback, credential validation, responsive directory, regression tests, and production build (merged; CI passed).
- Frontend PR #32: visual floor plan, dine-in order assignment queue, responsive table board, 15-second refresh, regression tests, and production build (merged; CI passed).
- Frontend PR #31: dedicated Kitchen board, responsive layout, status actions, visible-screen auto-refresh, regression tests, and production build (merged; CI passed).
- Frontend PR #30: Orders search, filters, workload totals, timestamps, refresh/error handling, tests, and production build (merged; CI passed).
- Backend PR #12: Flyway V7 table assignment, protected assignment workflow, table-state safeguards, and integration tests (merged; CI passed).
- Backend PR #11: Flyway V6 persisted `updated_at`, customer/staff response fields, and integration tests (merged; CI passed).
- Frontend PR #29 / Backend PR #10: live Overview metrics and dashboard API (merged; CI passed).
- Frontend PR #28 / Backend PR #9: Tables API integration and persistent table service workflow (merged; CI passed).
- Frontend PRs #16–#27 and Backend PRs #1–#8: customer order flow, authentication/setup, menu/team administration, staff order lifecycle, and security foundations (merged; CI passed).

## Customer and staff ordering enhancement (merged; frontend PR #35 and backend PR #15; CI passed)
- Manager setting controls whether anonymous customers may submit orders; staff and Managers remain able to submit orders regardless of this setting.
- Customer dine-in checkout now requests an available table, and the backend validates and assigns it at order creation.
- Staff Orders workspace includes a counter-order form that submits to the same shared queue.
- Customer order reference is retained in browser local storage and the receipt automatically refreshes status every 10 seconds. This is browser/device-specific tracking, not an account-based cross-device order history.
- Backend migration V9 adds the setting for PostgreSQL schema history; SQLite receives the matching V2 migration.

## Session handoff
All six product areas have implementation work merged. Next, verify GitHub Pages deployment and the production backend/API integration, including Flyway V8. Back up the production database before applying pending migrations. Keep production changes cautious and do not claim live functionality until verified.


## Dine-in table labels on order cards (PR #38)
- The staff Orders workspace loads the staff table list and resolves each dine-in order's `tableId` to its table label.
- Order cards display the table label; if a dine-in order has no assignment, the card explicitly says so. Table labels are included in order search.
- CI initially exposed a stale structural test assertion for the previous `OrderList` signature; the test now asserts the new table-label behavior.


## Order payment recording (in progress)
- Staff Orders cards show whether each order is unpaid or paid, allow Staff/Managers to record cash, external card-terminal, or other payment collection, and show the recorded amount/method/time.
- The customer order receipt reflects whether payment has been recorded and explains that payment is collected by café staff.
- The frontend uses the protected `PATCH /api/v1/staff/orders/{publicId}/payment` endpoint with CSRF and refreshes the live order queue after recording.
- This is payment bookkeeping only; no card details are collected and no payment gateway is connected.
