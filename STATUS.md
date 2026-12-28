# Project Status

**Last updated:** 2026-12-28

## Current state
- React 19 + Vite frontend is published at https://alfredhich6.github.io/ai-cafe/.
- The staff/manager workspace has separate navigation for Overview, Orders, Kitchen, Menu, Tables, Team, and Settings.
- The Spring Boot backend is active again. Backend PRs #1–#4 are merged; the order lifecycle and kitchen queue API is now available.
- The frontend API client is configured through `VITE_API_BASE_URL`.
- Current integration branch connects the public menu to `GET /menu/categories` and `GET /menu/items`.
- Current integration branch connects Orders and Kitchen to `GET /staff/orders`, including status updates with server-issued CSRF tokens.
- Manager Menu and Team screens read from their documented manager-only endpoints; service status reads `GET /system/status`.
- Session credentials are sent for staff endpoints. Backend CORS must allow the exact frontend origin, credentials, and the CSRF request header.
- Tables remain an explicit unavailable state because the backend does not yet expose table endpoints.
- No fake orders, menu items, staff, or sales values are generated.

## Scope constraints
- Use only verified backend endpoints and response fields.
- Frontend visibility is not authorization; backend roles and active-account checks remain authoritative.
- Do not expose secrets or commit credentials.
- Merge routine frontend/backend work after required CI checks pass, as authorized by the owner.
- Do not make destructive production changes or weaken security controls.

## Completed
- React + Vite foundation and GitHub Pages deployment workflow.
- Responsive customer-facing café landing page.
- Shared API client with configurable base URL, structured errors, cancellation, and dependency-free tests.
- Responsive staff/manager workspace shell and operational navigation.
- Backend public menu, customer order, first-run Manager setup, session authentication, CSRF, Manager staff/menu administration, and staff order/kitchen lifecycle APIs.
- Initial live frontend integration for customer menu, staff orders, kitchen queue, manager menu read, team read, and backend status (pending CI and merge).

## Next priorities
1. Verify frontend integration build/tests and backend credentialed CORS/CSRF changes in CI.
2. Connect Manager menu create/update/availability controls using the existing API contract.
3. Build customer order submission and receipt tracking using the existing public endpoints.
4. Add a complete sign-in/setup experience and verify session behavior in a real browser.
5. Implement tables/service state in backend before connecting the Tables screen.
6. Continue responsive, accessibility, and end-to-end verification.

## Verification
- Frontend PRs #11–#13 merged; CI passed for the staff/manager workspace.
- Backend PR #1: first-run setup and session security (merged).
- Backend PR #2: Manager staff administration (merged).
- Backend PR #3: Manager menu administration (merged).
- Backend PR #4: staff order lifecycle and kitchen queue (merged).

## Session handoff
Read this file first. Continue implementing the real café product, not landing-page polish. Keep customer, staff, kitchen, and manager workflows backed by verified API data. Work occurs during active sessions; no background coding is claimed between sessions.
