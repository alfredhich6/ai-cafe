# AI Café

**AI Café** is an integrated café operations and management system. It is being built to connect customer ordering, staff service, kitchen preparation, table management, inventory, and financial reporting through shared, persisted records.

The goal is not just to provide separate screens. The modules should work together across the café's operating cycle: menu → order → kitchen → completion and payment recording → ingredient consumption and cost → management reporting.

## Product documentation

Start here to understand the product:

- **[PRODUCT_GUIDE.md](PRODUCT_GUIDE.md)** — the purpose, users, responsibilities, workflows, boundaries, and completion criteria for every module.
- **[ROADMAP.md](ROADMAP.md)** — delivery order, planned capabilities, and implementation priorities.
- **[STATUS.md](STATUS.md)** — current implementation progress, merged work, remaining work, and verification notes.

The Product Guide describes the intended product. It does not imply that every planned capability is already implemented; use the Status and Roadmap documents to check availability.

## Main workspaces

| Area | Goal |
|---|---|
| Overview | Give managers a live picture of café operations. |
| Orders | Manage customer and staff orders through the service lifecycle. |
| Kitchen | Coordinate preparation with a live ticket workflow. |
| Tables | Manage seating, availability, and dine-in service. |
| Team | Manage staff accounts and access. |
| Settings | Maintain shared café configuration. |
| Menu | Maintain the catalogue customers can order. |
| Inventory | Control ingredients, purchasing, stock, recipes, waste, and ingredient costs. |
| Finance | Understand sales, tenders, expenses, COGS, and financial performance. |

See [PRODUCT_GUIDE.md](PRODUCT_GUIDE.md) for detailed responsibilities and boundaries.

## Repositories

- **Frontend:** [alfredhich6/ai-cafe](https://github.com/alfredhich6/ai-cafe) — React application built with Vite.
- **Backend:** [alfredhich6/backend](https://github.com/alfredhich6/backend) — Java 21 / Spring Boot REST API with SQLite and Flyway migrations.

The frontend uses the backend as its source of truth. It must not fabricate operational or financial data, and frontend visibility is not a substitute for backend authorization.

## Current technology

- React 19
- Vite 7
- Java 21
- Spring Boot 3.5
- SQLite for the local Windows-oriented database setup
- Flyway database migrations
- Maven
- GitHub Actions

Check each repository's package.json, Maven configuration, and workflow files for the exact versions and commands.

## Run the frontend locally

Requirements: Node.js **20.19 or newer** and npm.

From the frontend repository directory:

    npm install
    $env:VITE_API_BASE_URL="http://localhost:8080/api/v1"
    npm run dev

Open the local URL printed by Vite (normally http://localhost:5173/ai-cafe/).

Build and test:

    npm test
    npm run build

To preview the production build locally:

    npm run preview

The frontend needs a running, reachable backend for live café data and staff/manager workflows. If the API is unavailable or not configured, the app should show a clear connection state rather than inventing sample business data.

## Run the backend locally

Requirements: Java 21 and Maven.

From the backend repository directory:

    mvn spring-boot:run

The API listens on port 8080 by default. Health and service checks:

- http://localhost:8080/actuator/health
- http://localhost:8080/api/v1/system/status

### SQLite database

On Windows, the default database file is:

    C:\ProgramData\AICafe\Data\ai-cafe.db

The backend creates the parent directory and SQLite database when needed. Set AICAFE_DB_PATH to override the full database path. Keep the database outside the Git repository and maintain secure backups. A hidden directory is not encryption.

The SQLite setup is a fresh database path; it does not automatically import data from an earlier PostgreSQL database. Review the backend migration and backup documentation before changing or replacing a database.

## Important product and security boundaries

- Staff and Manager APIs remain protected by backend authentication and role checks.
- Initial Manager setup is restricted to the documented secure setup procedure; do not expose setup routes publicly.
- Customer ordering can be disabled by a Manager while staff order entry remains available.
- Payment recording is offline bookkeeping for cash, an external card terminal, or other permitted tenders. No online payment gateway or card credential storage is included.
- EUR is the initial inventory valuation base currency, not a permanent hard-coded choice. Changing it requires the controlled, audited revaluation workflow.
- Inventory uses moving weighted average per ingredient and stock location. Unpriced or incomplete stock is not assigned guessed costs.
- Actual ingredient COGS is not the same as total profit. Labor, packaging, tax, discounts, refunds, and overhead require their own supported records and accounting rules.
- Do not use mock values to fill missing orders, stock, prices, payments, costs, or financial reports.

## Project principles

- Real persisted backend data and documented API contracts.
- Server-side validation, authorization, and transactional integrity.
- Auditable changes and corrections; no silent rewriting of posted financial history.
- Decimal-safe money and quantity calculations with explicit currencies and units.
- Clear loading, empty, error, unavailable, and incomplete-data states.
- Responsive, accessible interfaces for customers, staff, and managers.
- Local end-to-end verification before a workflow is described as production-ready.

## Deployment and production readiness

The GitHub Pages frontend URL is a hosted frontend preview, not proof that the full café service is deployed. A working installation also needs a correctly configured backend, database path, allowed frontend origin, secure session/CSRF settings, and a protected initial setup process.

No production server or database should be changed by a documentation update. Before a production rollout, verify the complete customer-to-staff workflow, inventory and payment behavior, database backup/restore, migration safety, HTTPS, and account permissions.

## Contributing and development workflow

- Work on main for the main product unless a task explicitly targets a separate preview branch.
- Keep the mixed indoor/outdoor Tables visual preview branch separate; it is not approved for merging into main.
- Make related frontend/backend changes against a documented API contract.
- Add or update tests and documentation with each feature.
- Merge only after required CI checks pass and the implementation has been reviewed.
- Update ROADMAP.md and STATUS.md when scope or implementation status changes.

## License

No license is declared in this repository. All rights remain with the repository owner unless a license is added.
