# Project Status

**Last updated:** 2026-12-28

## Current state
- React 19 + Vite frontend is published at https://alfredhich6.github.io/ai-cafe/.
- Backend PRs #1–#5 are merged. The Spring Boot API provides public menu/order endpoints, session authentication, CSRF, Manager menu/staff administration, staff order/kitchen workflow, and credentialed CORS for the configured frontend origin.
- Frontend PR #16 is merged: public menu reads live category/item data; Orders and Kitchen read the staff order queue and submit CSRF-protected status changes; Manager Menu and Team read their protected data; Overview/Settings read backend status.
- Frontend PR #17 is merged: customers can build an order from live menu items, submit it to the API, receive an order reference, and refresh the public receipt status.
- Current Manager menu controls branch adds category/item create and edit forms plus category activation and item availability controls using the documented Manager endpoints.
- API base URL is configured with `VITE_API_BASE_URL`; local frontend uses `http://localhost:8080/api/v1` when the backend runs on port 8080.
- Tables remain unavailable because the backend does not yet expose table endpoints.
- No fake orders, menu items, staff, or sales values are generated.

## Scope constraints
- Use only verified backend endpoints and response fields.
- Frontend visibility is not authorization; backend roles and active-account checks remain authoritative.
- Do not expose secrets or commit credentials.
- Merge routine frontend/backend work after required CI checks pass, as authorized by the owner.
- Do not make destructive production changes or weaken security controls.

## Completed
- React + Vite foundation, GitHub Pages workflow, responsive public café landing page, and staff/manager workspace.
- Shared API client, structured errors, and automated tests.
- Backend public menu, customer order submission/receipt, first-run Manager setup, session authentication, CSRF, Manager staff/menu administration, staff order/kitchen lifecycle APIs, and credentialed CORS.
- Frontend live integration for public menu, staff orders/kitchen, Manager menu/team read views, and backend service status (PR #16 merged; CI passed).
- Customer basket, server-calculated order submission, and public receipt status refresh (PR #17 merged; CI passed).

## Next priorities
1. Complete Manager menu create/update/availability controls.
2. Build customer and staff first-run setup/login experience and verify session behavior in a real browser.
3. Implement tables/service state in backend before connecting the Tables screen.
4. Add staff account creation/role/activation controls to Team.
5. Continue responsive, accessibility, and end-to-end verification.

## Verification
- Frontend PR #16: https://github.com/alfredhich6/ai-cafe/pull/16 (merged; CI tests and production build passed).
- Frontend PR #17: https://github.com/alfredhich6/ai-cafe/pull/17 (merged; CI tests and production build passed).
- Backend PR #1: first-run setup and session security (merged).
- Backend PR #2: Manager staff administration (merged).
- Backend PR #3: Manager menu administration (merged).
- Backend PR #4: staff order lifecycle and kitchen queue (merged).
- Backend PR #5: credentialed CORS and CSRF header support (merged; backend CI passed).

## Session handoff
Read this file first. Continue implementing the real café product, not landing-page polish. Keep customer, staff, kitchen, and manager workflows backed by verified API data. Work occurs during active sessions; no background coding is claimed between sessions.
