# Project Status

**Last updated:** 2026-12-28

## Current state
- React 19 + Vite frontend foundation and public café landing/menu are on `main`.
- PRs #4–#10 are merged; PR #10 refreshed this handoff after API client hardening.
- PR #7 added semantic page landmarks; PR #8 improved API error parsing and public-page metadata; PR #9 hardened response-body read and cancellation handling.
- The shared API client is configurable through `VITE_API_BASE_URL`; eleven dependency-free tests cover success, empty responses, network/abort behavior, HTTP errors, structured JSON and text errors, and response-stream failures.
- Frontend CI runs tests and a production build.
- Published URL: https://alfredhich6.github.io/ai-cafe/
- Deployment after PR #9 succeeded: https://github.com/alfredhich6/ai-cafe/actions/runs/52289949478
- Deployment after PR #10 is queued: https://github.com/alfredhich6/ai-cafe/actions/runs/52290203722
- The public menu intentionally shows no fabricated dishes or prices.
- Backend repository/API contract has not been supplied for frontend integration; backend work remains paused.
- Current work: PR #11 adds dependency-free source-structure smoke tests for skip navigation, landmarks, section labels, menu placeholder integrity, keyboard focus, reduced motion, and narrow-screen breakpoints.

## Scope constraints
- Frontend only until the owner explicitly resumes backend work.
- Do not invent API endpoints, response fields, roles, or café business data.
- Do not expose secrets.
- Merge routine frontend work after required checks pass, as authorized by the owner.
- Do not remove existing functionality or make destructive/security-sensitive changes without explicit approval.

## Completed
- React + Vite foundation and GitHub Pages deployment workflow.
- Responsive customer-facing café landing/menu foundation.
- Shared API client with configurable base URL, request cancellation, JSON handling, and structured HTTP/network errors.
- Eleven API client tests using Node's built-in test runner.
- Frontend CI runs automated tests and production build.
- API readiness copy distinguishes missing configuration from a configured API awaiting a verified menu contract.
- Skip-to-content link, focus-visible styling, and a focusable main-content destination.
- Narrow-screen header refinements and reduced-motion handling.
- Semantic page landmarks and a named About section.
- Structured JSON error media-type parsing, plain-text error preservation, descriptive page metadata, and font preconnect hints.
- Response-body read failures are normalized while abort errors remain distinguishable.

## Next priorities
1. Verify PR #10's Pages deployment and PR #11's automated checks.
2. Complete real-device/browser keyboard and narrow-viewport QA; source checks do not replace manual testing.
3. Inspect the actual backend API contract when the owner resumes backend work/provides access.
4. Connect the public menu using verified routes and response fields.
5. Build staff workflows only where verified backend endpoints support them.

## Verification
- PR #2: https://github.com/alfredhich6/ai-cafe/pull/2
- PR #3: https://github.com/alfredhich6/ai-cafe/pull/3
- PR #4: https://github.com/alfredhich6/ai-cafe/pull/4
- PR #5: https://github.com/alfredhich6/ai-cafe/pull/5
- PR #6: https://github.com/alfredhich6/ai-cafe/pull/6
- PR #7: https://github.com/alfredhich6/ai-cafe/pull/7
- PR #8: https://github.com/alfredhich6/ai-cafe/pull/8
- PR #9: https://github.com/alfredhich6/ai-cafe/pull/9
- PR #10: https://github.com/alfredhich6/ai-cafe/pull/10
- PR #8 frontend CI: https://github.com/alfredhich6/ai-cafe/actions/runs/52289614599 (success).
- PR #9 frontend CI: https://github.com/alfredhich6/ai-cafe/actions/runs/52289884465 (success).
- PR #10 frontend CI: https://github.com/alfredhich6/ai-cafe/actions/runs/52290020180 (success).
- Pages deployment after PR #8: https://github.com/alfredhich6/ai-cafe/actions/runs/52289743971 (success).
- Pages deployment after PR #9: https://github.com/alfredhich6/ai-cafe/actions/runs/52289949478 (success).
- Pages deployment after PR #10: https://github.com/alfredhich6/ai-cafe/actions/runs/52290203722 (queued at handoff).

## Session handoff
Read this file first next session. Continue from the newest frontend branch/PR and inspect GitHub Actions before merging. Do not invent API behavior while the backend contract is unavailable. Work occurs during active sessions; no background coding is claimed between sessions.
