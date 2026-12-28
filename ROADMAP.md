# AI Café Frontend Roadmap

## Scope and guardrails
- Frontend: React + Vite.
- Integrate with the Spring Boot API only after inspecting its actual routes, request/response fields, authentication flow, and error behavior.
- Do not modify backend, database, installer, licensing, or backend security while working on the frontend.
- Do not invent endpoints, response fields, roles, or café business data.
- Keep API access centralized and use the configured `VITE_API_BASE_URL`.
- Use feature branches and pull requests for frontend changes; merge routine frontend work after required checks pass, without repeated approval prompts.
- Do not commit secrets or remove existing functionality without approval.

## 12-month plan

### Months 1–2 — Audit and foundation
- [x] Establish React + Vite foundation and GitHub Pages deployment.
- [x] Build responsive public café landing/menu foundation.
- [x] Add a shared API client with configurable base URL and structured errors.
- [x] Add dependency-free API client tests and run them in CI.
- [x] Add skip navigation, visible keyboard focus, reduced-motion support, and semantic page landmarks.
- [x] Parse structured JSON error media types and preserve plain-text error bodies in the API client.
- [x] Add descriptive document metadata and font preconnect hints.
- [x] Normalize response-body read failures and preserve abort behavior.
- [ ] Add automated page-structure/accessibility smoke checks and verify them in CI.
- [ ] Complete keyboard and narrow-viewport QA in a real browser.
- [ ] Inspect the backend API contract when available.

### Months 3–4 — Core workflows
- [ ] Public menu driven by real API data.
- [ ] Sign-in/setup and staff order entry where existing endpoints support them.
- [ ] Menu management and role-aware navigation based on existing backend behavior.

### Months 5–6 — Operations
- [ ] Order history and table workflows.
- [ ] Manager/staff experiences.
- [ ] Reporting only where supported by existing endpoints.

### Months 7–8 — Quality and safety
- [ ] Frontend validation, loading/error handling, accessibility, and performance.
- [ ] Treat UI role/route gating as usability only, never as backend authorization.

### Months 9–10 — Responsive polish
- [ ] Responsive refinement for public, staff, and manager surfaces.
- [ ] Visual consistency, usability, and edge-case handling.

### Months 11–12 — Verification and handoff
- [ ] Regression and accessibility tests.
- [ ] Production build verification and frontend documentation.

## Immediate vertical slice
1. Audit available API routes and frontend/backend integration conventions.
2. Build the public menu against verified API responses, including loading, empty, unavailable, and error states.
3. Build responsive staff sign-in and order entry only if the existing API supports them.
