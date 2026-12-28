# Project Status

**Last updated:** 2026-12-28

## Current state
- GitHub repository access confirmed for `alfredhich6/ai-cafe`.
- Repository was empty on the default `main` branch.
- Initial README committed to establish the repository root.
- Working branch: `chore/frontend-bootstrap`.
- React + Vite starter application and responsive placeholder interface added.
- Roadmap and status tracking added.
- GitHub Pages deployment workflow added; Vite is configured for the repository Pages path.
- Draft pull request: https://github.com/alfredhich6/ai-cafe/pull/1

## Scope constraints
Frontend only. Spring Boot, database, installer, licensing server, and backend security are out of scope. Do not invent API endpoints or response fields.

## Next priorities
1. Owner reviews and merges the draft PR into `main`; Pages deployment runs on pushes to `main`.
2. Verify the GitHub Actions build and first Pages deployment; expected preview URL: https://alfredhich6.github.io/ai-cafe/
3. Inspect the existing backend API contract and integration configuration supplied by the owner; no backend repository/source has been inspected in this frontend repository.
4. Confirm API base URL/proxy and authentication behavior from real configuration.
5. Implement the public menu vertical slice using verified endpoints and response fields.
6. Add baseline tests and verify the production build.

## Verification
- GitHub repository metadata and empty contents listing checked.
- GitHub Pages workflow is committed on the feature branch but has not run yet.
- Local dependency installation, automated tests, and production build have **not** been run from this GitHub-only environment.
- No backend code or database files changed.

## Session handoff
Read this file first next session and continue with the next priority above. No background work is performed between sessions.
