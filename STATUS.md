# Project Status

**Last updated:** 2026-12-28

## Current state
- React 19 + Vite frontend is published at https://alfredhich6.github.io/ai-cafe/.
- PRs #2–#11 are merged. PR #11 added six dependency-free accessibility/responsive structure smoke tests; CI passed before merge.
- The shared API client is configurable through `VITE_API_BASE_URL`; eleven API client tests cover success, empty responses, network/abort behavior, HTTP errors, structured JSON and text errors, and response-stream failures.
- Frontend CI runs automated tests and a production build.
- The public menu deliberately shows no fabricated dishes or prices.
- **The published site is still only a customer-facing landing/menu placeholder, not the café-management application.** This is the main product gap; further landing-page polish is not the priority.
- Backend work remains paused by the owner. No verified backend API contract or persistent café workflows are available to integrate yet.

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
- Eleven API client tests and six page-structure/accessibility smoke tests.
- Frontend CI for automated tests and production build.
- Skip navigation, semantic landmarks, visible keyboard focus, reduced-motion support, and narrow-screen layout rules.
- API response-body read failures are normalized while abort errors remain distinguishable.

## Next priorities
1. **Shift from the landing page to the café-management product:** establish staff/manager application areas for orders, kitchen, menu, tables, and team/settings, with clear disconnected states and no invented live data.
2. Keep the public customer menu separate from the staff/manager application.
3. Resume backend work only when the owner explicitly authorizes it; persistent orders, menu changes, authentication, and role permissions require a real backend/API contract.
4. Once backend work is authorized, inspect its actual routes and contracts before wiring workflows.
5. Run browser-based keyboard, responsive, and end-to-end checks as real screens become available.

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
- PR #11: https://github.com/alfredhich6/ai-cafe/pull/11 (merged; accessibility/responsive smoke-test CI passed).
- PR #11 frontend CI: https://github.com/alfredhich6/ai-cafe/actions/runs/52290335214 (success).

## Session handoff
Read this file first. The next engineering work should visibly move the product beyond the public landing page. Do not claim real order/menu persistence until the backend is authorized, implemented, and connected. Work occurs during active sessions; no background coding is claimed between sessions.
