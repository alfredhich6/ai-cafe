# Project Status

**Last updated:** 2026-12-28

## Current state
- React 19 + Vite frontend is published at https://alfredhich6.github.io/ai-cafe/.
- Backend PRs #9–#10 are merged (CI passed): persistent table service APIs and the protected live operations dashboard are available.
- Frontend PRs #16–#21, #23, #25–#29 are merged. PR #27 improved Manager setup validation feedback; PR #28 connected the Tables workspace to the live backend API.
- Tables supports creating named tables (1–20 seats), viewing the floor plan, and changing AVAILABLE, OCCUPIED, and RESERVED state.
- Overview is connected to a protected live dashboard API: UTC-day orders, completed order value, active queue, all-time orders, status breakdown, table/seat occupancy, and six recent orders; it refreshes every 30 seconds and preserves the last successful snapshot during transient refresh errors.
- API base URL is configured with `VITE_API_BASE_URL`; local frontend uses `http://localhost:8080/api/v1` when the backend runs on port 8080.
- Spring Security login/logout are root-level routes, separate from the versioned `/api/v1` endpoints.
- No fake orders, menu items, staff, tables, or sales values are generated.

## Scope constraints
- Use only verified backend endpoints and response fields.
- Frontend visibility is not authorization; backend roles and active-account checks remain authoritative.
- Do not expose secrets or commit credentials.
- Merge routine frontend/backend work after required CI checks pass, as authorized by the owner.
- Do not make destructive production changes or weaken security controls.

## Completed
- React + Vite foundation, GitHub Pages workflow, responsive public café landing page, and staff/manager workspace.
- Shared API client, structured errors, and automated tests.
- Backend public menu, customer order submission/receipt, first-run Manager setup, session authentication, CSRF, Manager staff/menu administration, staff order/kitchen lifecycle APIs, credentialed CORS, and persistent table service APIs.
- Frontend live integration for public menu, customer checkout/receipt, staff orders/kitchen, Manager menu and team administration, backend status, first-run setup/sign-in, protected staff route gating, defensive menu data handling, setup validation feedback, and Tables floor management and the live Overview dashboard (PRs #16–#21, #23, #25–#29 merged; CI passed).

## Next priorities
1. Verify first-run Manager setup/sign-in and customer, staff, kitchen, menu, team, and table workflows end-to-end in a real browser.
2. Add audit events for security-sensitive Manager actions.
3. Add order history and operational reporting only where backed by verified APIs.
4. Continue responsive, accessibility, API contract, and end-to-end regression verification.

## Verification
- Frontend PR #29: live Overview metrics, order flow, recent orders, seat occupancy, 30-second refresh, responsive UI, regression tests, and production build (merged; CI passed).
- Frontend PR #28: Tables API integration, regression tests, and production build (merged; CI passed).
- Frontend PRs #16–#21, #23, and #25–#27: live customer and staff workflows, Manager administration, authentication gates, defensive menu handling, and setup feedback (merged; CI passed).
- Backend PR #10: staff dashboard aggregation, active STAFF/MANAGER authorization, recent-order limit, and PostgreSQL integration tests (merged; CI passed).\n- Backend PR #9: Flyway V5 table migration, active staff authorization, table service endpoints, and PostgreSQL integration tests (merged; CI passed).
- Backend PRs #1–#8: setup/security, Manager staff/menu APIs, order/kitchen workflow, and credentialed CORS (merged; CI passed).

## Session handoff
Read this file first. Continue implementing the real café product, not landing-page polish. Keep customer, staff, kitchen, table, and manager workflows backed by verified API data. Work occurs during active sessions; no background coding is claimed between sessions.
