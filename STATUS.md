# Project Status

**Last updated:** 2026-12-28

## Current state
- React 19 + Vite frontend is published at https://alfredhich6.github.io/ai-cafe/.
- Backend PRs #1–#7 are merged. The Spring Boot API provides public menu/order endpoints, session authentication, CSRF, Manager menu/staff administration, staff order/kitchen workflow, and credentialed CORS for versioned API and session login/logout paths.
- Frontend PRs #16–#20 are merged: live public menu, customer checkout/receipt, staff order/kitchen queue and status changes, Manager menu create/edit/availability, Manager Team account creation/role/activation, backend status view, and first-run Manager setup/sign-in.
- API base URL is configured with \`VITE_API_BASE_URL\`; local frontend uses \`http://localhost:8080/api/v1\` when the backend runs on port 8080.
- Spring Security login/logout are root-level routes, separate from the versioned \`/api/v1\` endpoints. The active fix branch routes staff login to the server root and adds regression tests.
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
- Backend public menu, customer order submission/receipt, first-run Manager setup, session authentication, CSRF, Manager staff/menu administration, staff order/kitchen lifecycle APIs, and credentialed CORS for API and session endpoints.
- Frontend live integration for public menu, customer order checkout/receipt, staff orders/kitchen, Manager menu controls, Manager staff account controls, backend status, and first-run Manager setup/sign-in (PRs #16–#20 merged; CI passed).

## Next priorities
1. Verify login, first-run setup, checkout, staff orders, kitchen updates, menu administration, and Team administration end-to-end in a real browser.
2. Implement tables/service state in backend before connecting the Tables screen.
3. Add order history and operational reporting only where supported by backend APIs.
4. Continue responsive, accessibility, and regression verification.

## Verification
- Frontend PR #16: live API integration (merged; CI passed).
- Frontend PR #17: customer checkout and receipt tracking (merged; CI passed).
- Frontend PR #18: Manager menu administration UI (merged; CI passed).
- Frontend PR #19: first-run Manager setup/sign-in (merged; CI passed).
- Frontend PR #20: Manager staff account administration UI (merged; CI passed).
- Backend PRs #1–#7: setup/security, Manager staff/menu APIs, order/kitchen workflow, and credentialed CORS (merged; CI passed).
- Frontend root-login fix: regression tests added; pending CI and merge.

## Session handoff
Read this file first. Continue implementing the real café product, not landing-page polish. Keep customer, staff, kitchen, and manager workflows backed by verified API data. Work occurs during active sessions; no background coding is claimed between sessions.
