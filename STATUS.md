# Project Status

**Last updated:** 2026-12-28

## Current state
- React 19 + Vite frontend foundation is merged into `main`.
- Public café landing/menu foundation and shared API client are merged into `main` via PR #2.
- PR #2 was merged on 2026-12-28; the GitHub Pages deployment for the merge commit completed successfully.
- Frontend CI for PR #2 completed successfully; the Pages deployment build also completed successfully.
- Published URL: https://alfredhich6.github.io/ai-cafe/
- The public menu deliberately shows an API-not-configured state; no fabricated menu products, prices, categories, or endpoint paths are displayed.
- The backend repository/API contract has not yet been supplied for frontend integration.
- Current work: add dependency-free automated tests for the shared API client and run them in GitHub Actions.

## Scope constraints
- Frontend only until the owner explicitly resumes backend work.
- Do not invent API endpoints, response fields, roles, or café business data.
- Do not expose secrets.
- Use feature branches and pull requests for frontend changes; owner approval is required before merge or deployment.
- Do not remove existing functionality without approval.

## Completed
- React + Vite foundation and GitHub Pages deployment workflow.
- Responsive customer-facing café landing/menu foundation.
- Shared API client with configurable `VITE_API_BASE_URL`, request cancellation, JSON handling, and structured HTTP/network errors.
- Frontend CI workflow for pull requests and feature branches.

## Next priorities
1. Add and verify automated API client tests and keep build checks green.
2. Inspect the actual backend API contract when the owner provides access/details.
3. Connect the public menu using verified routes and response fields.
4. Add loading, empty, unavailable, and error states based on real API behavior.
5. Add responsive staff workflows only where verified backend endpoints support them.

## Verification
- PR #2 merged: https://github.com/alfredhich6/ai-cafe/pull/2
- Frontend CI for PR #2: https://github.com/alfredhich6/ai-cafe/actions/runs/52279385320 (success).
- GitHub Pages deployment after PR #2: https://github.com/alfredhich6/ai-cafe/actions/runs/52280216701 (success).
- This session's API client test changes are pending GitHub Actions verification; no local build/test execution is claimed.

## Session handoff
Read this file first next session. Continue from the newest frontend feature branch/PR, inspect GitHub Actions results, and connect the public menu only after the backend API contract is available. No background work is performed between sessions.
