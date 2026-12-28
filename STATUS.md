# Project Status

**Last updated:** 2026-12-28

## Current state
- GitHub repository access confirmed for `alfredhich6/ai-cafe`.
- Repository was empty on the default `main` branch.
- Initial README committed to establish the repository root.
- Working branch created: `chore/frontend-bootstrap`.
- React + Vite starter application and responsive placeholder interface added on the working branch.
- Roadmap and status tracking added.

## Scope constraints
Frontend only. Spring Boot, database, installer, licensing server, and backend security are out of scope. Do not invent API endpoints or response fields.

## Next priorities
1. Inspect the existing backend API contract and integration configuration supplied by the owner; no backend repository/source has been inspected in this frontend repository.
2. Confirm API base URL/proxy and authentication behavior from real configuration.
3. Implement the public menu vertical slice using verified endpoints and response fields.
4. Add baseline tests and run `npm run build` in an environment with Node.js/npm.

## Verification
- GitHub repository metadata and empty contents listing checked.
- Local dependency installation, automated tests, and production build have **not** been run from this GitHub-only environment.
- No backend code or database files changed.

## Session handoff
Read this file first next session and continue with the next priority above. No background work is performed between sessions.
