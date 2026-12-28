# Project Status

**Last updated:** 2026-12-28

## Current state
- React 19 + Vite frontend is published at https://alfredhich6.github.io/ai-cafe/.
- PRs #2–#12 are merged. PR #11 added accessibility/responsive structure smoke tests; PR #12 reset priorities around the management product.
- PR #13 is the current staff/manager workspace implementation.
- The staff workspace now has separate navigation and views for Overview, Orders, Kitchen, Menu, Tables, Team, and Settings, alongside the existing public café page.
- The workspace uses explicit disconnected/empty states; it does not invent orders, sales figures, menu items, tables, or staff accounts.
- The shared API client is configurable through `VITE_API_BASE_URL`; eleven API client tests remain in place.
- PR #13 CI run https://github.com/alfredhich6/ai-cafe/actions/runs/52291332993 passed the tests and production build.
- Backend work has resumed. The initial Manager bootstrap API and session-security implementation are under review in backend PR #1; frontend setup UI must wait for its verified API contract and passing CI.


## First-run Manager setup (frontend)
- The first-run screen calls `GET /api/v1/setup/status` and displays only the setup-required state; it must never request or display staff records.
- When setup is required, obtain the session CSRF token from `GET /api/v1/security/csrf`, then submit the owner's chosen username and password to `POST /api/v1/setup/manager` with cookies and the CSRF token. Never send or accept a role field.
- Show safe validation/conflict errors. On success, direct the owner to the ordinary sign-in flow and re-check setup status; when setup is complete, hide/disable the initial setup form and show the normal sign-in entry point.
- Do not implement client-side IP checks as a security control. The backend enforces loopback-only setup; the owner uses the café PC locally or an SSH local port-forward for a remote backend. The public deployment must not expose setup routes.
- Do not persist or log the submitted password. Keep session cookies and CSRF behavior intact; do not use wildcard credentialed CORS or disable CSRF to simplify integration.

## Scope constraints
- Frontend only until the owner explicitly resumes backend work.
- Do not invent API endpoints, response fields, roles, authentication behavior, or café business data.
- Do not expose secrets.
- Merge routine frontend work after required checks pass, as authorized by the owner.
- Do not remove existing functionality or make destructive/security-sensitive changes without explicit approval.

## Completed
- React + Vite foundation and GitHub Pages deployment workflow.
- Responsive customer-facing landing/menu placeholder.
- Shared API client with configurable base URL, JSON/text handling, cancellation, and structured errors.
- Eleven API client tests and seven page-structure/accessibility smoke tests.
- Frontend CI for automated tests and production build.
- Skip navigation, semantic landmarks, visible keyboard focus, reduced-motion support, and narrow-screen layout rules.
- Separate staff/manager workspace shell with seven navigable operational areas.
- Responsive staff workspace styling and honest disconnected states.

## Next priorities
1. Complete PR #13 review and verify the Pages deployment after merge.
2. Add real browser-level checks for staff navigation, keyboard use, and narrow layouts.
3. Resume backend work only when the owner explicitly authorizes it; persistent orders, menu changes, authentication, and role permissions require a real backend/API contract.
4. Once backend work is authorized, inspect its actual routes and contracts before wiring one complete operational workflow.

## Verification
- PR #11: https://github.com/alfredhich6/ai-cafe/pull/11 (merged; CI passed).
- PR #12: https://github.com/alfredhich6/ai-cafe/pull/12 (merged; CI passed).
- PR #13: https://github.com/alfredhich6/ai-cafe/pull/13 (staff/manager workspace; CI tests and build passed).
- PR #13 frontend CI: https://github.com/alfredhich6/ai-cafe/actions/runs/52291332993 (success).

## Session handoff
Read this file first. Continue building the real staff/manager product, not more landing-page polish. Do not claim real order/menu persistence until backend work is authorized, implemented, and connected. Work occurs during active sessions; no background coding is claimed between sessions.
