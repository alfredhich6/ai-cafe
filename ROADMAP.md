# AI Café Product Roadmap

Build the café application in this product order. Each area should be backed by real API data, secure server-side permissions, and a usable responsive workflow.

## Six-part operations roadmap

1. **Overview** — a genuinely useful live dashboard.
   - Live order and sales metrics, status breakdown, recent orders, and table/seat occupancy.
   - Implemented in frontend PR #29 with the protected backend dashboard API.

2. **Orders** — complete order management from customer submission through completion.
   - Customer checkout and receipt tracking.
   - Staff order search, filters, lifecycle actions, workload totals, and timestamps.
   - Implemented across frontend PR #30 and backend PR #11. Live production workflow verification remains.

3. **Kitchen** — a proper kitchen display.
   - Dedicated live ticket board grouped into New, Accepted, Preparing, and Ready.
   - Clear item quantities, waiting time, quick stage actions, and automatic refresh.
   - Implemented in frontend PR #31: four-stage live ticket board, item quantities, elapsed waiting indicators, secure stage actions, and 15-second visible-screen refresh.

4. **Tables** — visual floor plan and table-service workflow.
   - Persisted tables, seating capacity, and AVAILABLE/OCCUPIED/RESERVED state are implemented.
   - Implemented in frontend PR #32 and backend PR #12: visual floor-plan board, active dine-in order assignment, automatic OCCUPIED state, and safe table release.

5. **Team** — complete staff administration.
   - Staff account creation, role changes, activation/deactivation, and backend-enforced safeguards.
   - Implemented in frontend PR #33: searchable staff directory, active/inactive and role filters, account summaries, manual refresh, stale-data feedback, credential validation, and responsive layout.
   - Staff identity/profile fields, password reset/change, audit history, and shift/time-clock workflows are not currently supported by the backend and should be treated as separate future requirements rather than simulated in the UI.

6. **Settings** — real café configuration.
   - Implemented in frontend PR #34 and backend PR #13: persisted public café profile, Manager-only editor, public display name/tagline/contact details, server-side validation, and CSRF-protected updates.
   - Currency, tax, payment, opening-hours, and order-acceptance settings are intentionally not included until their business rules and effects on orders/reporting are specified.
   - Production migration/deployment and browser verification remain.

## Product-wide quality requirements

- Use only verified backend endpoints and actual response fields; do not fabricate orders, menu items, staff, tables, or sales.
- Keep session authentication, CSRF, active-account checks, and role authorization enforced by the backend.
- Preserve accessible keyboard navigation, loading/error/empty states, and responsive layouts.
- Add API contract and browser end-to-end coverage for the real customer and staff workflows.
- Verify database backup/restore, migrations, session secret rotation, and production deployment before production readiness.
- Routine changes may be merged after required CI checks pass. Never merge failing or unverified checks.
