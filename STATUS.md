# Project Status

**Last updated:** 2026-12-28

## Current state
- React 19 + Vite frontend is published at https://alfredhich6.github.io/ai-cafe/.
- Backend PRs #1–#5 are merged; the Spring Boot API provides public menu/order endpoints, session authentication, CSRF, Manager menu/staff administration, staff order/kitchen workflow, and credentialed CORS for the configured frontend origin.
- Frontend PRs #16–#18 are merged: live public menu, customer checkout/receipt, staff order/kitchen queue and status changes, Manager menu create/edit/availability, Team read view, and backend status view.
- Backend PR #6 is in progress to apply credentialed CORS to Spring Security /login and /logout.
- Current frontend branch adds first-run Manager setup using the documented setup-status and create-manager endpoints, followed by session sign-in.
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
- Backend public menu, customer order submission/receipt, first-run Manager setup API, session authentication, CSRF, Manager staff/menu administration, staff order/kitchen lifecycle APIs, and credentialed CORS for versioned API requests.
- Frontend live integration for public menu, customer order checkout/receipt, staff orders/kitchen, Manager menu controls, and backend status (PRs #16–#18 merged; CI passed).

## Next priorities
1. Complete cross-origin login session flow and verify it in a real browser.
2. Finish the first-run Manager setup experience and test it from a local loopback browser.
3. Add staff account creation, activation, and role controls to Team using the existing Manager endpoints.
4. Implement tables/service state in backend before connecting the Tables screen.
5. Continue responsive, accessibility, and end-to-end verification.

## Verification
- Frontend PR #16: live API integration (merged; CI passed).
- Frontend PR #17: customer checkout and receipt tracking (merged; CI passed).
- Frontend PR #18: Manager menu administration UI (merged; CI passed).
- Backend PR #1: first-run setup and session security (merged).
- Backend PR #2: Manager staff administration (merged).
- Backend PR #3: Manager menu administration (merged).
- Backend PR #4: staff order lifecycle and kitchen queue (merged).
- Backend PR #5: credentialed CORS and CSRF header support (merged; CI passed).
- Backend PR #6: CORS for Spring Security login/logout (CI in progress).

## Session handoff
Read this file first. Continue implementing the real café product, not landing-page polish. Keep customer, staff, kitchen, and manager workflows backed by verified API data. Work occurs during active sessions; no background coding is claimed between sessions.
