# AI Café Frontend Roadmap

## Scope and guardrails
- Frontend: React + Vite.
- Backend work remains paused until the owner explicitly resumes it.
- Do not invent API endpoints, response fields, roles, authentication behavior, or café business data.
- Keep API access centralized through `VITE_API_BASE_URL`.
- Frontend role/route gating is usability only, never backend authorization.
- Use feature branches and pull requests; merge routine frontend work after required checks pass, as authorized.
- Do not commit secrets or remove existing functionality without approval.

## Product direction
The current public website is only a landing/menu placeholder. The actual deliverable is a café-management application with separate customer, staff, kitchen, and manager experiences. The next work must move visibly toward that product rather than continue polishing the landing page.

### Months 1–2 — Foundation and product shell
- [x] Establish React + Vite foundation and GitHub Pages deployment.
- [x] Build responsive public café landing/menu foundation.
- [x] Add shared API client, structured errors, and dependency-free tests.
- [x] Add skip navigation, semantic landmarks, keyboard focus, reduced-motion support, and narrow-screen layout rules.
- [x] Add page-structure/accessibility smoke tests and verify them in CI.
- [ ] Build the staff/manager application shell, separate from the public menu.
- [ ] Add distinct navigation and screen areas for orders, kitchen, menu, tables, and team/settings.
- [ ] Provide honest disconnected/empty states until a real API is available.
- [ ] Complete real-browser keyboard and narrow-viewport QA.

### Months 3–4 — Core workflows
- [ ] Resume backend/API work when explicitly authorized by the owner.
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
1. Create a real staff/manager application shell, separate from the public café page.
2. Add operational screens with truthful API-disconnected states; do not display fabricated live orders, dishes, revenue, or staff.
3. When backend work is authorized, connect one end-to-end vertical slice: real menu -> staff order -> kitchen status -> order history.
