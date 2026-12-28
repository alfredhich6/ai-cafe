# AI Café Frontend Roadmap

## Scope and guardrails
- Frontend: React + Vite.
- Backend: Java Spring Boot with PostgreSQL and Flyway.
- Keep API access centralized through `VITE_API_BASE_URL`.
- Use only documented backend endpoints and actual response fields.
- Frontend role/route gating is usability only; backend authorization is authoritative.
- Merge routine changes after required checks pass, as authorized.
- Do not commit secrets or weaken security controls.

## Product direction
Build a working café-management application with separate customer, staff, kitchen, and manager experiences. The public website is the customer menu and order entry point; the staff workspace handles live orders and kitchen status; managers administer the menu and team.

### Months 1–2 — Foundation and product shell
- [x] Establish React + Vite foundation and GitHub Pages deployment.
- [x] Build responsive public café landing/menu foundation.
- [x] Add shared API client, structured errors, and dependency-free tests.
- [x] Add accessibility foundations and narrow-screen layout rules.
- [x] Build staff/manager shell with operational navigation.

### Months 3–4 — Core workflows
- [x] Resume backend/API work and verify the actual contracts.
- [x] Backend public menu, customer order submission/receipt, Manager setup/authentication, menu/staff administration, and staff order/kitchen APIs.
- [x] Connect public menu to live category and item data.
- [x] Connect Orders and Kitchen screens to live order data and status transitions.
- [x] Add customer order basket, server-calculated order submission, and public receipt tracking.
- [x] Add credentialed CORS, session cookies, and CSRF request-header support for the configured frontend origin.
- [x] Add Manager menu category/item create, edit, activation, and availability controls.
- [x] Add first-run Manager setup and session sign-in flow.

### Months 5–6 — Operations
- [ ] Add staff account creation, activation, and role controls to Team (implementation in progress).
- [ ] Implement backend table/service state and connect the Tables screen.
- [ ] Add order history and reporting only where supported by actual backend data.

### Months 7–8 — Quality and safety
- [ ] Verify login, first-run setup, checkout, and staff operations end-to-end in a real browser.
- [ ] Validation, loading/error/empty states, accessibility, and performance.
- [ ] Verify authorization and session revocation on the backend; never rely on frontend role checks.
- [ ] Add API contract and browser end-to-end tests.

### Months 9–10 — Responsive refinement
- [ ] Optimize customer, staff, kitchen, and manager experiences for desktop, tablet, and phone.
- [ ] Visual consistency, usability, and operational edge cases.

### Months 11–12 — Verification and handoff
- [ ] Regression, accessibility, and end-to-end tests.
- [ ] Production build and deployment verification.
- [ ] User and operator documentation.

## Immediate vertical slice
1. Live public menu from PostgreSQL-backed API.
2. Customer order submission and public receipt lookup.
3. Staff order queue and kitchen status transitions with session authentication and CSRF.
4. Manager menu maintenance and staff administration.
5. Table/service workflow once backend endpoints are implemented.
