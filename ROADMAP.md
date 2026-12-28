# AI Café Frontend Roadmap

## Scope and guardrails
- Frontend: React + Vite.
- Backend work is active. The first-run Manager bootstrap API is being implemented in backend PR #1; integrate only after its contract and security tests are verified.
- Do not invent API endpoints, response fields, roles, authentication behavior, or café business data.
- Keep API access centralized through `VITE_API_BASE_URL`.
- Frontend role/route gating is usability only, never backend authorization.
- Use feature branches and pull requests; merge routine frontend work after required checks pass, as authorized.
- Do not commit secrets or remove existing functionality without approval.

## Product direction
The deliverable is a café-management application with separate customer, staff, kitchen, and manager experiences. The public website remains the customer-facing landing/menu placeholder. Staff/manager workspace shell is now implemented; live operational workflows depend on the backend/API.

### Months 1–2 — Foundation and product shell
- [x] Establish React + Vite foundation and GitHub Pages deployment.
- [x] Build responsive public café landing/menu foundation.
- [x] Add shared API client, structured errors, and dependency-free tests.
- [x] Add skip navigation, semantic landmarks, keyboard focus, reduced-motion support, and narrow-screen layout rules.
- [x] Add page-structure/accessibility smoke tests and verify them in CI.
- [x] Build a separate staff/manager application shell.
- [x] Add navigation and screen areas for overview, orders, kitchen, menu, tables, team, and settings.
- [x] Provide honest disconnected/empty states without fabricated operational data.
- [ ] Complete real-browser keyboard and narrow-viewport QA.

### Months 3–4 — Core workflows
- [ ] Build first-run Manager setup screen using the backend setup-status, CSRF, and create-Manager contracts.
- [ ] Implement normal session sign-in and sign-out using the verified backend security contract.
- [ ] Inspect and document real authentication and API contracts.
- [ ] Connect public menu to verified API data.
- [ ] Implement staff order entry and kitchen order updates against verified endpoints.
- [ ] Implement menu management against verified endpoints.

### Months 5–6 — Operations
- [ ] Order history and table workflows.
- [ ] Manager/staff experiences and permissions enforced by backend.
- [ ] Reporting only where supported by actual backend data.

### Months 7–8 — Quality and safety
- [ ] Validation, loading/error handling, accessibility, and performance.
- [ ] Verify authorization on the backend; never rely on frontend role checks.

### Months 9–10 — Responsive refinement
- [ ] Optimize customer, staff, kitchen, and manager experiences for desktop, tablet, and phone.
- [ ] Visual consistency, usability, and operational edge cases.

### Months 11–12 — Verification and handoff
- [ ] Regression, accessibility, and end-to-end tests.
- [ ] Production build and deployment verification.
- [ ] User and operator documentation.

## Immediate vertical slice
1. Finish browser QA for the new staff workspace.
2. With backend authorization, connect a real menu -> staff order -> kitchen status -> order history workflow.
3. Add authentication and server-enforced roles before exposing operational actions.
