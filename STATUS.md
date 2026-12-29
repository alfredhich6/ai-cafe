# Project Status

**Last updated:** 2026-12-29

## Current state
- React 19 + Vite frontend is published at https://alfredhich6.github.io/ai-cafe/.
- Backend PRs #1–#12 are merged. PR #12 adds dine-in table assignment through Flyway V7 and a protected staff endpoint.
- Frontend PRs #16–#33 are merged. PR #30 completes the Orders workspace, PR #31 adds the dedicated Kitchen board, PR #32 adds the visual Tables workflow, and PR #33 completes the Team directory workflow.
- Overview is connected to the protected live dashboard API: UTC-day orders, completed order value, active queue, all-time status counts, table/seat occupancy, and recent orders; it refreshes every 30 seconds.
- Tables has a responsive visual floor plan, live table status/capacity, active dine-in order assignments, and 15-second visible-screen refresh.
- Team supports Manager staff account creation, role changes, activation/deactivation, searchable accounts, active/inactive and role filters, account summary counts, manual refresh, and stale-data feedback. Existing backend safeguards prevent self-deactivation, self-demotion, and removal or demotion of the last active Manager.
- Kitchen has a dedicated four-stage live ticket board (New, Accepted, Preparing, Ready), with real item quantities, elapsed waiting time, one-action status transitions, and 15-second refresh.
- API base URL is configured with `VITE_API_BASE_URL`; local frontend uses `http://localhost:8080/api/v1` when the backend runs on port 8080.
- Spring Security login/logout are root-level routes, separate from versioned `/api/v1` endpoints.

## Six-part product roadmap
1. **Overview** — live operations dashboard implemented (frontend PR #29; backend PR #10).
2. **Orders** — customer submission through staff completion implemented (frontend PR #30; backend PR #11); production end-to-end verification remains.
3. **Kitchen** — dedicated live ticket board implemented (frontend PR #31).
4. **Tables** — visual floor plan and dine-in order assignment implemented (frontend PR #32; backend PR #12). Production end-to-end verification remains.
5. **Team** — Manager staff administration, searchable directory, account-state/role filters, summary counts, and refresh/error feedback implemented (frontend PR #33).
6. **Settings** — real café configuration remains; current screen is a service-status view.

## Scope constraints
- Use only verified backend endpoints and response fields.
- Frontend visibility is not authorization; backend roles and active-account checks remain authoritative.
- Do not expose secrets or commit credentials.
- Merge routine frontend/backend work after required CI checks pass, as authorized by the owner.
- Do not make destructive production changes or weaken security controls.
- No fake orders, menu items, staff, tables, or sales values are generated.

## Verification
- Frontend PR #33: Team summary counts, username search, role/status filters, manual refresh, stale-data feedback, credential validation, responsive directory, regression tests, and production build (merged; CI passed).
- Frontend PR #32: visual floor plan, dine-in order assignment queue, responsive table board, 15-second refresh, regression tests, and production build (merged; CI passed).
- Frontend PR #31: dedicated Kitchen board, responsive layout, status actions, visible-screen auto-refresh, regression tests, and production build (merged; CI passed).
- Frontend PR #30: Orders search, filters, workload totals, timestamps, refresh/error handling, tests, and production build (merged; CI passed).
- Backend PR #12: Flyway V7 table assignment, protected assignment workflow, table-state safeguards, and integration tests (merged; CI passed).
- Backend PR #11: Flyway V6 persisted `updated_at`, customer/staff response fields, and integration tests (merged; CI passed).
- Frontend PR #29 / Backend PR #10: live Overview metrics and dashboard API (merged; CI passed).
- Frontend PR #28 / Backend PR #9: Tables API integration and persistent table service workflow (merged; CI passed).
- Frontend PRs #16–#27 and Backend PRs #1–#8: customer order flow, authentication/setup, menu/team administration, staff order lifecycle, and security foundations (merged; CI passed).

## Session handoff
Read this file first. Continue in the six-part roadmap order. Keep customer, staff, kitchen, table, and manager workflows backed by verified API data. Work occurs during active sessions; no background coding is claimed between sessions.
