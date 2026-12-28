# Project Status

**Last updated:** 2026-12-28

## Current state
- React 19 + Vite frontend foundation is merged into `main`.
- Public café landing/menu foundation and shared API client are merged into `main`.
- API client has eight dependency-free automated tests; frontend CI runs tests and production build.
- The Pages deployment for main commit `f245e95` completed successfully.
- Published URL: https://alfredhich6.github.io/ai-cafe/
- The public menu intentionally shows no fabricated dishes or prices.
- Backend repository/API contract has not yet been supplied for frontend integration.
- Current branch: `feat/menu-connection-readiness`; adds a truthful distinction between an unconfigured API and a configured API whose menu integration is still pending, plus keyboard-navigation improvements.

## Scope constraints
- Frontend only until the owner explicitly resumes backend work.
- Do not invent API endpoints, response fields, roles, or café business data.
- Do not expose secrets.
- Merge routine frontend work after required checks pass, as authorized by the owner.
- Do not remove existing functionality or make destructive/security-sensitive changes without explicit approval.

## Completed
- React + Vite foundation and GitHub Pages deployment workflow.
- Responsive customer-facing café landing/menu foundation.
- Shared API client with configurable `VITE_API_BASE_URL`, request cancellation, JSON handling, and structured HTTP/network errors.
- Eight API client tests using Node's built-in test runner.
- Frontend CI runs automated tests and production build.
- API readiness copy now distinguishes missing configuration from a configured API awaiting a verified menu contract.
- Skip-to-content link and visible keyboard focus styles.

## Next priorities
1. Complete accessibility and responsive QA on the public menu.
2. Inspect the actual backend API contract when the owner resumes backend work/provides access.
3. Connect the public menu using verified routes and response fields.
4. Add loading, empty, unavailable, and error states based on real API behavior.
5. Build staff workflows only where verified backend endpoints support them.

## Verification
- PR #2 merged: https://github.com/alfredhich6/ai-cafe/pull/2
- PR #3 merged: https://github.com/alfredhich6/ai-cafe/pull/3
- PR #3 frontend CI: https://github.com/alfredhich6/ai-cafe/actions/runs/52283574542 (success).
- Main Pages deployment after PR #3: https://github.com/alfredhich6/ai-cafe/actions/runs/52284117044 (success).
- Current branch changes are pending CI; no local build/test execution is claimed.

## Session handoff
Read this file first next session. Continue from the newest frontend branch/PR and inspect GitHub Actions before merging. Do not invent API behavior while the backend contract is unavailable. Work occurs during active sessions; no background coding is claimed between sessions.
