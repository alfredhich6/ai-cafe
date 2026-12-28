# Project Status

**Last updated:** 2026-12-28

## Current state
- React 19 + Vite frontend is published at https://alfredhich6.github.io/ai-cafe/.
- Backend PRs #1–#8 are merged. Backend PR #9 adds the persistent table service API and is awaiting CI review.
- Frontend PRs #16–#21, #23, #25, #26, and #27 are merged. PR #27 clarifies first-run Manager password requirements and corrects the disabled-button cursor.
- Coordinated Tables implementation is in progress: backend PR #9 exposes authenticated table list/create/status endpoints; this frontend branch connects the Tables workspace to those endpoints.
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
- Backend public menu, customer order submission/receipt, first-run Manager setup, session authentication, CSRF, Manager staff/menu administration, staff order/kitchen lifecycle APIs, and credentialed CORS for API and session endpoints.
- Frontend live integration for public menu, customer checkout/receipt, staff orders/kitchen, Manager menu and team administration, backend status, first-run setup/sign-in, protected staff route gating, defensive menu data handling, and setup validation feedback (PRs #16–#21, #23, #25–#27 merged; CI passed).

## In progress
1. Backend PR #9: persistent table model, migration, staff-authorized table API, and PostgreSQL integration tests.
2. Frontend Tables integration: create tables, view the floor plan, and update AVAILABLE/OCCUPIED/RESERVED state using CSRF-protected requests.

## Next priorities
1. Merge both Tables PRs after their required CI checks pass.
2. Verify first-run setup/sign-in and customer, staff, kitchen, menu, team, and table workflows end-to-end in a real browser.
3. Add audit events for security-sensitive Manager actions.
4. Add order history/operational reporting only where backed by verified APIs; continue accessibility and responsive verification.

## Verification
- Frontend PRs #16–#21, #23, and #25–#27: live customer and staff workflows, Manager administration, authentication gates, defensive menu handling, and setup feedback (merged; CI passed).
- Backend PRs #1–#8: setup/security, Manager staff/menu APIs, order/kitchen workflow, and credentialed CORS (merged; CI passed).
- Backend PR #9 and the coordinated frontend Tables integration are pending GitHub Actions verification.

## Session handoff
Read this file first. Continue implementing the real café product, not landing-page polish. Keep customer, staff, kitchen, and manager workflows backed by verified API data. Work occurs during active sessions; no background coding is claimed between sessions.
