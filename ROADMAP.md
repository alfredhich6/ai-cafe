# AI Café Frontend Roadmap

## Scope and guardrails

- Frontend only: React + Vite.
- Integrate with the existing Spring Boot API only after inspecting its actual routes, request/response fields, authentication flow, and error behavior.
- Do not modify Spring Boot, database, installer, licensing server, or backend security.
- Do not invent endpoints, response fields, roles, or café business data.
- Keep API access centralized and reuse the repository's existing base URL/proxy once discovered.
- Protected main: work on feature branches and use pull requests. No merge or deployment without owner approval.
- Do not commit secrets. Do not remove existing functionality without approval.

## 12-month plan

### Months 1–2 — Audit and foundation
- Inspect repository and backend API contract.
- Establish React + Vite build, shared components, API layer, responsive shell, and baseline tests.
- Resolve critical frontend issues.

### Months 3–4 — Core workflows
- Public menu driven by real API data.
- Sign-in/setup and staff order entry where existing endpoints support them.
- Menu management and role-aware navigation based on existing backend behavior.

### Months 5–6 — Operations
- Order history and table workflows.
- Manager/staff experiences.
- Reporting only where supported by existing endpoints.

### Months 7–8 — Quality and safety
- Frontend validation, loading/error handling, accessibility, and performance.
- Treat UI role/route gating as usability only, never as backend authorization.

### Months 9–10 — Responsive polish
- Responsive refinement for public, staff, and manager surfaces.
- Visual consistency, usability, and edge-case handling.

### Months 11–12 — Verification and handoff
- Regression and accessibility tests.
- Production build verification and frontend documentation.

## Immediate vertical slice
1. Audit available API routes and frontend/backend integration conventions.
2. Build the public menu against verified API responses, including loading, empty, unavailable, and error states.
3. Build responsive staff sign-in and order entry only if the existing API supports them.
