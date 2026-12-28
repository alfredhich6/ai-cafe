# Project Status

**Last updated:** 2026-12-28

## Current state
- React 19 + Vite frontend is published at https://alfredhich6.github.io/ai-cafe/.
- Backend PRs #1–#8 are merged. The Spring Boot API provides public menu/order endpoints, session authentication, CSRF, Manager menu/staff administration, staff order/kitchen workflow, and credentialed CORS for versioned API and session login/logout paths.
- Frontend PRs #16–#21, #23, #25, and #26 are merged: live public menu, customer checkout/receipt, staff order/kitchen queue and status changes, Manager menu create/edit/availability, Manager Team account creation/role/activation, backend status view, first-run Manager setup/sign-in, and root-level Spring Security login routing.
- API base URL is configured with `VITE_API_BASE_URL`; local frontend uses `http://localhost:8080/api/v1` when the backend runs on port 8080.
- Spring Security login/logout are root-level routes, separate from the versioned `/api/v1` endpoints. Frontend PR #21 derives the root URL from the configured API base and includes regression coverage for absolute and same-origin proxy URLs.
- Invalid `#staff/...` deep links are normalized to the valid Overview route on initial load and hash changes (PR #23; CI passed).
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
- Frontend live integration for public menu, customer order checkout/receipt, staff orders/kitchen, Manager menu controls, Manager staff account controls, backend status, first-run Manager setup/sign-in, root-level sign-in routing, and invalid staff-route normalization. PR #25 fixed defensive menu data handling and added a favicon; PR #26 added the protected-endpoint authentication gate across staff workspace sections (all merged; CI passed).

## Next priorities
1. Verify first-run Manager setup and sign-in, then checkout, staff orders, kitchen updates, menu administration, and Team administration end-to-end in a real browser.
2. Implement tables/service state in backend before connecting the Tables screen.
3. Add order history and operational reporting only where supported by backend APIs.
4. Continue responsive, accessibility, and regression verification; improve setup form feedback so disabled controls explain validation requirements.

## Verification
- Frontend PRs #16–#21 and #23: live customer and staff workflows, Manager administration, root-level login fix, and invalid staff-route fallback (merged; CI passed).
- Legacy frontend PRs #14 and #15 closed as superseded; their useful route behavior was reapplied and merged in PR #23, and their setup documentation is already reflected in the current roadmap/status.
- Backend PRs #1–#8: setup/security, Manager staff/menu APIs, order/kitchen workflow, credentialed CORS, and status documentation (merged; CI passed).

## Session handoff
Read this file first. Continue implementing the real café product, not landing-page polish. Keep customer, staff, kitchen, and manager workflows backed by verified API data. Work occurs during active sessions; no background coding is claimed between sessions.


## Latest session update (2026-12-28)
- Confirmed PR #26 is merged: all staff workspace sections now wait for a protected staff endpoint before displaying staff content.
- Current first-run setup support issue: the Manager username `admin` is valid, but the password must be 12–72 characters and confirmation must match. The loopback-only setup rule remains intentional.
- Follow-up frontend improvement in progress: show explicit password-length guidance and use a not-allowed cursor for disabled controls so they do not look like requests are loading.
