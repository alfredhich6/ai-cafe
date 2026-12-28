# Project Status

**Last updated:** 2026-12-28

## Current state
- React 19 + Vite frontend foundation, public café landing/menu foundation, and shared API client are merged into `main`.
- Eight dependency-free API client tests run in frontend CI alongside the production build.
- PR #4 and PR #5 are merged. PR #5 makes the skip-link destination focusable and removes an inaccurate current-page marker from in-page navigation.
- Main Pages deployment for commit `54466ce` completed successfully; deployment for latest main commit `0b331b0` is queued.
- Published URL: https://alfredhich6.github.io/ai-cafe/
- The public menu intentionally shows no fabricated dishes or prices.
- Backend repository/API contract has not been supplied for frontend integration; backend work remains paused.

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
- API readiness copy distinguishes missing configuration from a configured API awaiting a verified menu contract.
- Skip-to-content link, focus-visible styling, and a focusable main-content destination.
- Narrow-screen header refinements and reduced-motion handling.

## Next priorities
1. Continue accessibility and responsive QA; verify the latest Pages deployment.
2. Inspect the actual backend API contract when the owner resumes backend work/provides access.
3. Connect the public menu using verified routes and response fields.
4. Add loading, empty, unavailable, and error states based on real API behavior.
5. Build staff workflows only where verified backend endpoints support them.

## Verification
- PR #2: https://github.com/alfredhich6/ai-cafe/pull/2
- PR #3: https://github.com/alfredhich6/ai-cafe/pull/3
- PR #4: https://github.com/alfredhich6/ai-cafe/pull/4
- PR #5: https://github.com/alfredhich6/ai-cafe/pull/5
- PR #3 frontend CI: https://github.com/alfredhich6/ai-cafe/actions/runs/52283574542 (success).
- PR #4 frontend CI: https://github.com/alfredhich6/ai-cafe/actions/runs/52285185606 (success).
- PR #5 frontend CI: https://github.com/alfredhich6/ai-cafe/actions/runs/52287041985 (success).
- Pages deployment after PR #4: https://github.com/alfredhich6/ai-cafe/actions/runs/52286946087 (success).
- Latest Pages deployment: https://github.com/alfredhich6/ai-cafe/actions/runs/52287714927 (queued at last check).

## Session handoff
Read this file first next session. Continue from the newest frontend branch/PR and inspect GitHub Actions before merging. Do not invent API behavior while the backend contract is unavailable. Work occurs during active sessions; no background coding is claimed between sessions.
