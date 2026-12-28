# Project Status

**Last updated:** 2026-12-28

## Current state
- React 19 + Vite frontend foundation is merged into `main`.
- GitHub Pages starter deployment is available at https://alfredhich6.github.io/ai-cafe/.
- The published site was a project placeholder, not a working café-management application.
- Backend repository/API contract has not yet been supplied for frontend integration.
- Public menu foundation is being developed on `feat/public-menu-foundation`.
- The new customer-facing layout shows an honest API-not-configured state; no fabricated menu products, prices, categories, or endpoint paths are used.

## Scope constraints
Frontend only until the owner explicitly starts backend work. Do not invent API endpoints or response fields. Do not expose secrets. Keep main protected and use feature branches/PRs; owner approval is required before merge or deployment.

## Next priorities
1. Complete and review the public menu page foundation and shared API client.
2. Inspect the actual backend API contract when the owner provides access/details.
3. Connect the public menu using verified routes and response fields.
4. Add loading, empty, unavailable, and error states based on real API behavior.
5. Add automated tests and verify `npm run build` in CI.
6. Continue with staff workflows only where verified backend endpoints support them.

## Verification
- Read this file first and inspected the existing React app, styles, entry point, package configuration, Vite configuration, and roadmap.
- API base URL is designed to come from `VITE_API_BASE_URL`.
- No backend routes, response fields, or business menu data have been assumed.
- Build/tests have not yet been run in this session; CI verification is pending.

## Session handoff
Read this file first next session. Continue on `feat/public-menu-foundation`, inspect CI results, and proceed with public menu integration when the backend contract is available. No background work is performed between sessions.
