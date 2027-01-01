# AI Café Product Roadmap

Build the café application in this product order. Each area must use real persisted backend data, secure server-side permissions, clear metric definitions, and a usable responsive workflow.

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
   - Currency, tax, payment, opening-hours, and order-acceptance settings require explicit business rules before implementation.
   - Production migration/deployment and browser verification remain.

## Next major product area: Accounting, financial control, and Business Intelligence

**Goal:** give managers a reliable picture of what the café sold, what money was collected, what it owes, what it spent, where margins are being lost, and what actions need attention. This is a first-class management module, not just a sales chart page.

### Product principles and accounting boundaries

### Cross-cutting requirement: independently usable modules and progressive completeness

Every module must be independently usable wherever its business workflow permits. Orders, sales reporting, kitchen operations, and tender recording must continue when a café does not use Inventory, supplier purchasing, tax configuration, expenses, labor, or advanced accounting. Missing optional data may limit dependent calculations, but must never erase valid sales or block unrelated operations.

- Sales and recorded collections remain reportable without ingredient tracking.
- Ingredient COGS and **ingredient contribution** are shown only with clear coverage. Ingredient contribution means net sales less actual ingredient COGS; it is not net profit. Never substitute zero for untracked costs or label partial contribution as complete.
- Tax configuration is optional for general sales operations. Without configured tax rules, tax is “Not configured/Not assessed”, never an assumed zero rate or a guessed statutory rate.
- Expenses, labor, tips, discounts/refunds, and accounting records are independent inputs. Their absence makes only dependent reports incomplete.
- Reports, charts, APIs, and exports must distinguish genuine zero from Not configured, Not tracked, Not assessed, Pending, Partial, and Unavailable. Show period, currency, formulas, and coverage.
- Later activation must not silently rewrite history. Historical enrichment requires explicit, evidence-backed and auditable action.
- Add integration tests proving that orders, completion, tender recording, sales reports, and dashboards still work with Inventory and Tax unconfigured, as well as tests for partially configured data and module-service failures.

This requirement applies to all roadmap items and must be included in the acceptance criteria for Inventory completion and every subsequent financial milestone. The detailed product policy is in [PRODUCT_GUIDE.md](PRODUCT_GUIDE.md), under “Optional modules and progressive completeness”.


- **No online payment gateway.** Do not integrate Stripe, PayPal, or card processing. Card payments happen on the café's external terminal; cash and other offline tenders are collected by staff.
- **Keep the existing order lifecycle.** Do not add a separate customer payment workflow or make payment collection a gateway transaction. Payment confirmation should be captured as part of the existing staff **Complete order** action (or its confirmation step): confirm amount received and tender type, then complete the order. The order's operational status remains the existing lifecycle; financial tender details are separate recorded facts, not invented order statuses.
- Completion must not silently imply money was received. The completion action must explicitly capture paid / not paid, amount collected, tender method, and any permitted split tender. If a manager completes an unpaid order, retain a visible outstanding balance and include it in receivables/unpaid-order reporting.
- Support CASH, external CARD TERMINAL, and OTHER initially. Design the data model so split tender, multiple tenders, refunds, and corrections can be added safely.
- Never store card numbers, CVVs, PINs, bank credentials, or other sensitive payment credentials.
- Distinguish gross sales, discounts, refunds, net sales, tax collected, tips, tender collected, and outstanding customer balances. Do not label order totals or completed orders as cash received.
- Every financial figure must have a documented formula, source, time basis, currency, and inclusion/exclusion rules. Use decimal-safe monetary arithmetic, not floating-point calculations.
- Use append-only financial events or controlled reversal/adjustment records for money-related history. Do not silently overwrite or delete posted financial records. Record who did what and when.
- The system should clearly identify estimates and missing inputs. Do not fabricate food cost, labor cost, profit, tax, inventory, or cash balances when the required source data is not present.
- Treat statutory accounting, tax filing, payroll compliance, and official financial statements as requiring jurisdiction-specific configuration and review by the café's accountant. The app's management reports must not claim to replace certified accounting software or professional advice.

### A. Manager finance & BI workspace

Create a dedicated **Finance / Reports** area, Manager-only by default, with a consistent filter bar:
- Business date range (today, yesterday, week, month, quarter, year, custom).
- Comparison period (previous period, previous year where data exists).
- Business-day cutoff and timezone, configurable in Settings.
- Order channel/type, dine-in/takeaway, product/category, tender type, staff member, and status filters where relevant.
- Clear indication of last refresh, data completeness, and whether values are actual, estimated, or unavailable.
- Drill-down from every KPI/chart segment into the exact source rows. Keep filters when navigating between charts and detail tables.

Dashboard pages:
1. **Financial overview:** net sales, gross sales, discounts, refunds, tax, tips, collected tenders, unpaid balance, gross margin (only when costs exist), operating expenses, and profit (only when a complete supported calculation exists). Show period-over-period changes and target variance.
2. **Sales analysis:** trend over time, sales by hour/daypart/day of week, channel, dine-in vs takeaway, category, item, and staff where attribution is valid.
3. **Payments & cash control:** tender mix, expected cash, recorded cash, cash over/short, external-card-terminal totals, other tenders, unpaid/completed orders, refunds, and reconciliation exceptions.
4. **Costs & profitability:** food/beverage COGS, labor, prime cost, expense categories, gross profit, operating profit, and margin trends, with explicit missing-data warnings.
5. **Menu intelligence:** item popularity, revenue contribution, contribution margin when recipe costs exist, category mix, modifiers/add-ons, low-performing items, and menu-engineering quadrants (stars, plowhorses, puzzles, dogs) only when both popularity and contribution margin are measurable.
6. **Operations intelligence:** order volume, average order value, prep/fulfilment time, cancellation/refund rates, table turns, seat utilization, sales per available seat-hour where capacity/opening hours are known, and peak workload.
7. **Budget & forecast:** budgets by period/category and actual-vs-budget variance; forecasts based on historical data with assumptions and confidence ranges, clearly separated from actual results.
8. **Exceptions & alerts:** unusual discounts, voids/refunds, repeated corrections, unpaid completed orders, cash variances, missing closeouts, unusual cost changes, low stock (once inventory exists), and incomplete records.

### B. Core accounting records and workflows

1. **Sales journal / daily sales close**
   - Produce a business-date sales summary from completed orders and recorded adjustments.
   - Reconcile order totals to discounts, refunds, taxes, tips, and tender collections without double-counting.
   - Manager shift/day close checklist, closeout notes, expected-vs-counted cash, external terminal batch total entered manually, variance reason, reviewer, and locked closeout with controlled reopen/audit trail.
   - Late adjustments must be visible in the period they affect and linked to the original transaction.

2. **Tender and cash management**
   - Record one or more tender lines against an order, including method, amount, received timestamp, staff member, and reference/note where appropriate.
   - Support split payments (for example cash plus external card terminal), partial payments, change given, and unpaid balances.
   - Cash drawer sessions: opening float, cash sales, cash refunds, paid-outs, expected closing cash, counted closing cash, over/short, and manager sign-off.
   - Manual external terminal settlement reconciliation; no gateway or bank connection assumed.
   - Refunds and voids require reason, permission, original-order linkage, and immutable history. A refund is not the same as cancelling an unfulfilled order.

3. **Expenses and supplier accounts**
   - Expense categories and chart-of-accounts mapping; capture date, vendor, description, net/tax/gross amounts, due/paid dates, payment method, receipt/invoice attachment, recurring flag, and approving manager.
   - Supplier directory, bills, due dates, partial payments, credits, and accounts-payable aging (current, 1–30, 31–60, 61–90, 90+ days).
   - Purchase orders and goods-received workflow can follow; match invoice quantities/prices to purchase records and flag discrepancies.
   - Track recurring rent, utilities, insurance, subscriptions, repairs, marketing, packaging, delivery commissions, and other operating expenses.
   - Avoid claiming full accounts payable until bills, credits, payments, and opening balances are implemented.

4. **Inventory, recipes, and cost of goods**
   - Ingredient/product units, conversion factors, stock locations, suppliers, purchase prices, receiving, transfers, waste/spoilage, stock counts, and adjustments.
   - Recipe/BOM for each menu item, ingredient quantities, yields, and current/weighted purchase cost.
   - Theoretical usage from sold items vs actual usage from stock counts; variance and waste analysis.
   - Calculate COGS and item contribution margin only when recipes, stock movements, and cost data are sufficiently complete.
   - Stock valuation method and accounting treatment must be configurable and reviewed before formal reporting.

5. **Labor and staff cost**
   - Future shift scheduling and time-clock records, breaks, roles, hourly rates, overtime, and approved adjustments.
   - Optional payroll import/manual payroll summary for gross wages, employer taxes, benefits, and other employment costs; do not build statutory payroll filing in this phase.
   - Labor cost by day, role, and department; sales per labor hour; labor percentage; overtime and scheduled-vs-actual analysis.
   - Tips are tracked separately as amounts collected/owed/distributed; do not treat tips as café revenue or wages without the correct accounting policy.

6. **General ledger foundation**
   - Configurable chart of accounts covering assets, liabilities, equity, income, cost of sales, and operating expenses.
   - Double-entry journal entries with balanced debits/credits, source links, posting dates, period locks, reversal entries, and full audit trail.
   - Opening balances, manual journals with approval, account reconciliation records, and period-end close.
   - Map order sales, discounts, tax, tips, tenders, refunds, supplier bills, inventory, and payroll summaries to ledger accounts.
   - Build trial balance, general ledger, income statement/P&L, balance sheet, and cash-flow statement only after the underlying journal and opening-balance workflows are reliable.
   - Export accountant-ready transaction detail and journal summaries. Integration/export to external accounting software may be considered later, but is not a payment gateway.

### C. Essential KPI catalogue (definitions must be documented)

**Sales and revenue**
- Gross sales: sum of item selling prices before discounts/refunds, using a defined tax-inclusive or tax-exclusive basis.
- Discounts and comps: separately totalled by type, authorizing staff, and reason.
- Refunds/voids: separately reported and linked to original orders.
- Net sales: gross sales minus discounts and refunds, excluding sales tax and tips when the configured accounting policy requires it.
- Average order value: net sales divided by eligible completed orders; disclose the order population.
- Covers/guest count and average spend per guest only when guest counts are captured reliably.
- Sales mix by category/item/channel/daypart; same-period growth only for comparable periods.
- Tax collected and tips collected shown as separate liabilities/collections, not silently included in revenue.

**Cash and payments**
- Collected amount by tender; unpaid amount = amount due less valid tender allocations.
- Expected cash = opening float + cash receipts - cash refunds - paid-outs, adjusted for recorded change handling.
- Cash over/short = counted closing cash - expected cash.
- External card terminal variance = manually entered terminal settlement less recorded card-terminal tender, with settlement date and batch reference.
- Refund rate, discount rate, void rate, and unpaid-completed-order rate with clear denominators.

**Costs and profitability**
- COGS % = cost of goods sold / net sales (or configured food/beverage sales base).
- Gross profit = net sales - COGS; gross margin % = gross profit / net sales.
- Labor % = defined labor cost / net sales.
- Prime cost = COGS + labor cost; prime cost % = prime cost / net sales.
- Operating expenses by account/category; operating profit only when all required costs and allocations are available.
- Budget variance = actual - budget, displayed in currency and percentage; handle zero-budget cases explicitly.
- Inventory turnover, waste %, theoretical-vs-actual usage, and stock variance only after inventory data exists.

**Operational and menu performance**
- Order count, cancellation rate, average preparation/fulfilment time, on-time-ready rate, and peak order load.
- Table turn rate and seat utilization only with reliable seating/opening-hour data.
- Sales per labor hour only when hours are recorded; revenue per available seat-hour only when operating hours and seat capacity are configured.
- Item popularity, revenue share, and contribution margin; do not infer profitability from sales volume alone.

### D. BI visualization and table standards

Use charts to reveal patterns and tables to support investigation. Every chart must have a title, unit/currency, period, legend where needed, accessible labels, and a clear empty/insufficient-data state. Avoid 3D charts and misleading truncated axes.

Recommended visual forms:
- Line/area: daily/weekly sales, tender collections, expense and margin trends.
- Grouped/stacked bars: sales by category/channel/daypart, tender mix, budget vs actual, cost composition.
- Horizontal ranked bars: top/bottom items, categories, suppliers, expense accounts, staff metrics.
- Heatmaps: day-of-week vs hour sales/order volume and workload.
- Waterfall: gross-to-net sales bridge, profit bridge, and cash movement where inputs are complete.
- Donut only for a small number of mutually exclusive parts (e.g. tender mix); always show exact values and avoid it for long category lists.
- Scatter/quadrant: menu popularity vs contribution margin, with thresholds and source data visible.
- KPI cards with period comparison and target status, never unexplained standalone numbers.

Every report also needs a sortable, searchable, paginated detail table with totals, subtotals, drill-through, stable row identifiers, and export (CSV first; XLSX/PDF where useful). Include report filters in exports and show generation time, timezone, currency, and applied filters. Support column selection and sensible precision. Charts and tables must use the same filtered dataset and definitions.

### E. Permissions, audit, and data integrity

- Managers own finance configuration, closeouts, budgets, account mappings, approvals, and period locks.
- Staff permissions are least-privilege: only the actions required for order completion, tender capture, and assigned cash-drawer tasks.
- Audit actor, timestamp, action, source record, before/after values, and reason for every financial change.
- Never hard-delete posted financial events. Use reversals and linked corrections.
- Prevent duplicate tender capture, overpayment beyond configured rules, cross-order allocations, invalid currency mixing, and posting into locked periods.
- Server validates every calculation and permission; UI is not the source of truth.
- Use deterministic decimal arithmetic, idempotency protection for completion/payment actions, database constraints, and transactional writes.
- Define retention, backup/restore, access logging, and export permissions before production use.

### F. Delivery sequence for the accounting and BI programme

Deliver in independently testable increments, backend first where a new data contract is required:

1. **Payment-at-completion foundation:** revise the current payment-recording UI so tender confirmation is part of the existing Complete order action, not a separate payment button/status workflow. Add explicit paid/unpaid confirmation, tender method, amount, partial/split tender support as agreed, receipt display, duplicate protection, and audit history. Preserve the existing order statuses. Do not merge a UI that implies completion automatically proves collection.
2. **Daily sales and manager closeout:** sales summary, tender breakdown, cash drawer open/close, expected-vs-counted cash, external terminal totals, variances, and closeout report.
3. **Finance overview and BI framework:** Manager-only filters, metric definitions, KPI cards, chart library patterns, drill-down tables, CSV export, comparison periods, and accessible loading/error states. Implementation in progress on `feature/finance-bi-framework`; current scope is completed-order sales, recorded tenders, unpaid balances, daily trends and source-order drill-down. Expense/profit dashboards remain blocked on source records.
4. **Sales, discounts, refunds, and menu analytics:** daily/period sales, category/item/channel/daypart analysis, discounts, comps, cancellations, refunds, and exception reports.
5. **Expense and supplier bookkeeping:** expense capture, receipts, supplier bills, approvals, due dates, and payable aging.
6. **Inventory and recipe costing:** purchasing/stock movements, recipes, COGS, waste, theoretical-vs-actual usage, and contribution margin.
7. **Labor and prime-cost analytics:** shifts/time records or payroll imports, labor cost, labor percentage, and prime cost.
8. **General ledger and financial statements:** chart of accounts, double-entry journals, reconciliations, trial balance, P&L, balance sheet, cash flow, and period close.
9. **Budgets, forecasts, alerts, and accountant exports:** budget-vs-actual, transparent forecasts, exception alerts, scheduled reports, and accountant-ready exports.
10. **Hardening and independent verification:** migration/backup restore tests, financial invariants, role/permission tests, reconciliation tests, large date-range performance, audit verification, accessibility, and browser end-to-end testing.

Do not attempt to implement every accounting capability in one large change. Each increment needs an approved data model, migration, API contract, permission rules, metric definitions, tests, and an updated STATUS.md. Do not claim a report is complete when its source records are not yet captured.

### Current delivery handoff — Inventory and Purchasing
- The core inventory and recipe-costing implementation described in item 6 is now merged across the backend and frontend. The remaining work is precision/UI hardening and end-to-end verification against the Windows SQLite database; see `STATUS.md`.
- Purchasing currently covers supplier purchase packs, append-only supplier price history, receipt recording and receipt-to-price traceability. Formal purchase-order approvals and invoice-to-receipt matching are not currently part of the agreed Inventory scope.
- Once Inventory and Purchasing passes its completion checks, continue the next financial coding milestones in this order: **Discounts and Refunds → Tax and Tips → Profitability Reporting → Expenses integration → Accounting and Financial Statements → Labor Costs → Financial Forecasting and Alerts**. These remain future work and should be started only after the Inventory completion checks pass.

## Product-wide quality requirements

- Use only verified backend endpoints and actual response fields; do not fabricate orders, menu items, staff, tables, expenses, inventory, labor, or sales.
- Keep session authentication, CSRF, active-account checks, and role authorization enforced by the backend.
- Preserve accessible keyboard navigation, loading/error/empty states, and responsive layouts.
- Add API contract and browser end-to-end coverage for the real customer and staff workflows.
- Verify database backup/restore, migrations, session secret rotation, and production deployment before production readiness.
- Routine changes may be merged after required CI checks pass. Never merge failing or unverified checks.


## Cross-cutting prerequisite: trusted staff terminal access

The secure trusted-terminal prerequisite is implemented in both repositories. Real-browser verification against the local SQLite backend remains outstanding; see STATUS.md.

- Goal: a café workstation reopens the staff workspace without asking for a username/password on every visit.
- Proposed model: a Manager authorizes the terminal and assigns an existing active STAFF or MANAGER account. The server remains the authority for identity and permissions.
- Requirements: opaque high-entropy HttpOnly cookie; only a one-way credential hash stored server-side; explicit expiry/rotation; Manager list/revoke controls; immediate invalidation on revocation, account deactivation, or disallowed role change; CSRF and exact-origin credentialed CORS retained.
- Existing form login and initial loopback-only Manager setup must remain intentionally supported until the terminal flow is complete.
- Backend authorization/filter precedence must ensure an old browser session cannot bypass terminal revocation.
- Backend persistence, APIs, security integration, SQLite/PostgreSQL migrations, and integration tests are merged in backend PR #20 (CI passed). React Manager controls, terminal list/revocation UI, logout, and silent workspace bootstrap are merged in frontend PR #43 (CI passed).
- Remaining verification: run the enrollment, silent reopen, role restriction, logout, account-deactivation, and revocation flows in a real browser against the locally running SQLite backend. Do not deploy to a production server without explicit approval.
- Do not deploy to a production server without explicit approval.


## Accounting delivery status — 2026-12-29
- Sequence item 1, payment-at-order-completion foundation, is implemented and merged in backend PR #18 and frontend PR #41. It records one full tender at completion; split/partial tender ledger remains future work.
- Sequence item 2, daily sales and Manager closeout, is implemented and merged: backend PRs #21 and #22, frontend PR #44; all required CI checks passed.
- Initial closeout scope is one café-wide drawer per business date/time zone. Multi-till allocation, controlled reopen/late-arrival corrections, refunds, discounts, tax/tips, expenses, inventory, labor, COGS and profit remain later increments.


## Daily sales closeout implementation merged
- Backend PR #21 and accuracy correction PR #22 are merged; frontend PR #44 is merged. CI passed in both repositories.
- Finance UI uses recorded sales/tenders only. Browser verification against the local SQLite database remains outstanding; no production deployment was performed.



## Finance overview and BI framework — merged 2026-12-29
- Backend PR #23 and frontend PR #45 are merged; backend CI #133 and frontend CI #126 passed.
- Delivered: date presets/custom range, equal-length previous-period comparison, completed-sales/order/AOV/collected-tender/unpaid KPIs, daily sales and tender charts, source-order drill-down and filtered CSV export.
- The reporting API is Manager-only, uses the selected IANA time zone for business dates, and caps date ranges at 366 days and detail rows at 5,000.
- This is a verified sales/tender reporting foundation, not a complete P&L. Refunds, discounts, tax/tips, expenses, inventory, COGS, labor and profit must wait for their own source records and workflows.
- Remaining verification: browser-test the merged Finance workspace against the local SQLite backend. Next planned accounting increments are sales/item/category analytics where data supports them, followed by refunds/discounts and tax/tip source records, then expenses and supplier bookkeeping.


## Sales and menu analytics — implementation in progress
- Following the Finance overview/BI framework, this increment adds completed sales analysis by menu category, item and order channel.
- Category attribution is snapshotted at order placement. Existing historical order lines without a category snapshot remain unattributed; do not infer their old category from today's menu assignment.
- Reports use order-time item name and unit-price snapshots, and completed order totals for channel sales.
- Discounts/refunds/tax/tips and item cost/margin are not yet source-backed; keep them out of totals until their dedicated records and correction workflows are implemented.


## Supplier and expense bookkeeping — first increment
- [x] Manager-only supplier directory and expense-bill register API (backend PR #26).
- [x] Separate append-only payment entries with partial-payment and outstanding-balance tracking.
- [x] Decimal-safe gross = net + tax validation, due-date validation, overpayment rejection and optimistic locking.
- [x] SQLite/PostgreSQL forward migrations and integration tests.
- [ ] Manager Finance supplier and expense UI, including payment-history drill-down (frontend PR #47; CI verification pending).
- [ ] Later: receipt/invoice attachments, supplier credits, purchase-order matching, currency-aware AP aging, expense analytics and journal posting. These require their own data model, permissions, audit and accounting rules.
- **Not claimed yet:** profit/COGS, tax filings, formal accounts payable aging, or general-ledger statements. The current expense register is a source-record workflow only.


## Inventory delivery notes — updated 2026-12-30

The first two inventory foundations are implemented and merged:
1. [x] Ingredient and stock-location master data (backend PR #28; frontend PR #48).
2. [x] Supplier-specific purchase packs, canonical unit conversion and append-only purchase-price history (backend PR #30; frontend PR #50).
3. [x] Append-only stock receipts and inventory movements (receiving, transfers, waste, physical counts and controlled adjustments), with source references, actor, timestamps, idempotency and transactional quantity updates (backend PR #31; frontend PR #51; both merged with CI passing).
4. [x] Recipe/BOM definitions with ingredient quantities in canonical base units, yields and menu-item links (backend PR #33; frontend PR #53; versioned and append-only, both merged with CI passing).
5. [x] Theoretical usage from completed sales, actual stock-count variance and waste analysis (backend PR #35; frontend PR #55; recipe revisions snapshotted on new order lines, legacy unmapped sales explicit, waste/count variance by location; both merged with CI passing).
6. [x] Link each supplier receipt to its exact append-only supplier price record (backend PR #37; frontend PR #57; SQLite V14/PostgreSQL V20; optional source linkage, existing unpriced receipts remain valid; both merged with CI passing).
7. [x] Receipt price coverage reporting was implemented in the earlier stock-receipt increment; supplier purchase-price coverage and supplier-linked purchasing analysis belong to the optional Purchasing workspace, not the independent Inventory workflow.
8. [x] Inventory valuation and actual ingredient COGS are implemented using the selected moving weighted-average method, configurable base currency, evidence-backed opening valuation, and explicit unknown/partial-cost coverage. Contribution margin and profit remain deferred until sales currency and transaction-level discounts/refunds/tax/tips are complete.

The stock-movement ledger tracks quantities and preserves source evidence. Supplier price history/coverage is optional Purchasing functionality. Inventory valuation, recipe costing and actual ingredient COGS are implemented; no unsupported margin or net-profit metric is claimed.


## Costing policy decisions — 2026-12-30

- Selected costing method: moving weighted average (not FIFO).
- Initial inventory valuation base currency: EUR.
- Base currency is configurable for future changes, but a change must be a controlled, auditable revaluation. It must not rewrite source invoice currencies, historic exchange rates or prior-period valuation snapshots.
- Foreign-currency receipts must capture a Manager-entered exchange rate and the resulting base-currency cost at receipt time. No automatic FX lookup or inferred conversion.
- Valuation is implemented. Existing unpriced receipts and stock quantities remain explicitly unvalued until documented opening-cost or count-gain evidence is applied; never invent cost or profit.


## Inventory valuation — moving weighted average
- [x] Backend costing settings and append-only valuation ledger, with per-ingredient/per-location state.
- [x] Manager opening valuation for existing stock; preserve explicitly unvalued quantities where cost evidence is missing.
- [x] Receipt valuation with manual FX rate for foreign-currency supplier prices; no automatic/inferred FX.
- [x] Waste, transfer and count valuation; preserve transfer value and disclose unvalued count gains.
- [x] Manager UI for valuation state, opening valuation, receipt FX, and audit history.
- [x] Controlled effective-dated base-currency revaluation. EUR is initial, not permanent.
- Do not claim tax-adjusted landed costs, recipe cost, COGS, margin or profit until source records and workflows support them.


## Inventory valuation delivery update — 2026-12-30
- [x] Backend moving-weighted-average valuation foundation and opening valuation (backend PR #46).
- [x] Priced supplier receipt valuation with Manager-entered foreign-currency rate provenance (backend PR #47).
- [x] Waste, transfers and physical count valuation with no guessed cost for unvalued/out-of-sync balances (backend PR #48).
- [x] Manager Inventory valuation UI and audit/drill-down (frontend PR #67; CI passed).
- [x] Controlled, effective-dated base-currency revaluation (backend PR #50) and Manager UI (frontend PR #68). EUR is the initial base currency, not a permanent restriction. Preserve all historical source currencies, rates and valuation snapshots.
- No recipe cost, COGS, margin or profit is claimed by this increment.


## Base-currency control UI — delivered
- [x] Complete Manager form and audit-history integration (frontend PR #68; backend PR #50).
- The form requires a manual rate, effective rate date, source/evidence, reason and explicit confirmation. It is disabled when the loaded balance list contains unvalued on-hand stock or out-of-sync balances; the backend remains authoritative.
- Historical receipt events and supplier invoice records remain unchanged. No automatic FX lookup.


## Evidence-backed count-gain valuation UI
- [x] Add a Manager form for the additional unvalued quantity shown on OUT_OF_SYNC balances, with source currency/amount, foreign FX provenance, reference and reason (frontend PR #70; backend PR #56).
- Preserve the existing valued quantity and moving average; only the additional quantity receives the supplied evidence-backed value.


## Location-based recipe cost estimate UI
- [x] Add a Manager Inventory panel to select an active stock location and view the latest recipe version's current theoretical cost estimate (frontend PR #72; backend PR #59).
- [x] Display batch/per-menu-unit cost only when all ingredient valuations are synchronized; show line-level missing valuation status and coverage otherwise.
- [x] Keep estimate distinct from actual sale COGS, margin and profit; actual sale COGS is a separate immutable order-level record.


## Recipe ingredient source-location UI
- [x] Require a source stock location for every ingredient line in newly created recipe versions; show existing unassigned versions as legacy without changing them (frontend PR #74; backend PR #61).
- [x] Show each saved line's source location in recipe history and cost breakdown.


## Recipe-based COGS at order completion
- [x] Show actual ingredient COGS for fully costed completed orders.
- [x] Issue recipe-tracked items independently when another sold item has no recipe; mark the order PARTIALLY_COSTED.
- [x] On stock shortage, issue only available stock down to zero; never create negative stock. Where a synchronized positive valued balance provides a reliable pre-issue average, include an explicitly disclosed estimated shortage cost in PARTIALLY_COSTED order COGS (backend PR #69); otherwise leave the shortage unvalued.
- [x] Physically issue available unvalued stock while excluding its unknown cost from COGS and explaining the valuation gap.
- [x] Show costing coverage and partial COGS in completed orders and Finance reporting.
- [x] Keep historical orders NOT_ASSESSED rather than backfilling costs.
- Manager retry remains limited to eligible legacy PENDING records; partial issues are not replayed.
- Backend dependency: backend PR #63 and partial-costing follow-up.


## Actual COGS reporting UI
- [x] Show actual ingredient COGS by currency and business date in Finance; distinguish posted, partially costed, pending and historical not-assessed orders.
- [x] Include order-level COGS status/amount/currency and costing note in the filtered CSV export (frontend PR #86).
- Backend reporting dependency is merged; frontend implementation is merged in PR #86.


## Inventory-only completion and verification

- [x] Remove supplier and purchase-pack API calls from the Inventory workspace data-loading path.
- [x] Add a supplier-independent manual stock receipt form with optional documented total value in the current inventory base currency.
- [x] Keep supplier packs, supplier price history and supplier-linked receipts out of the Inventory UI; these are reserved for the optional Purchasing workspace.
- [x] Pass frontend and backend CI on the matching pull requests (backend PRs #67–#69; frontend PRs #82, #83, #85 and #86; all required CI passed).
- [ ] Complete the local Windows SQLite Inventory-only scenario before marking Inventory complete.
- [ ] After Purchasing is implemented, test (1) integrated Purchasing receipts into Inventory and (2) Purchasing workflows independently.


## Inventory planned development — implementation complete (2026-12-31)

All planned Inventory coding is implemented and merged. Only the local Windows SQLite end-to-end verification remains before the module is signed off.

- [x] Ingredient/location master data, stock ledger, manual supplier-independent receipts, transfers, waste, counts and adjustments.
- [x] Moving weighted-average valuation, opening valuation, receipt FX provenance, evidence-backed count-gain valuation, audit history and controlled base-currency revaluation.
- [x] Recipe/BOM versioning, canonical stock-unit conversion, source-location assignment, theoretical usage and location-based recipe cost estimates; recipe quantity conversions use exact decimal-string arithmetic and positive-decimal validation (frontend PRs #88 and #89).
- [x] Order-completion stock issue and actual ingredient COGS, including mixed recipe/no-recipe orders, insufficient-stock handling and estimated shortage COGS where a reliable positive valued average exists.
- [x] Finance COGS coverage, status, order drill-down and filtered CSV details (frontend PR #86).
- [x] Inventory operates independently of supplier and Purchasing APIs; manual receipts do not require a supplier.
- [x] Frontend and backend implementation PRs passed CI: backend #67–#69; frontend #82, #83, #85, #86, #88 and #89.
- [ ] Local Windows SQLite/browser verification and fresh/existing database migration checks.
- [ ] After optional Purchasing is implemented, test supplier-linked receipts flowing into Inventory and test Purchasing independently.
- Contribution margin/net profit is not an Inventory deliverable yet; it depends on shared sales currency and complete transaction-level discount/refund/tax/tip records.


## Purchasing module — next after Inventory
- [x] Reuse the existing Finance supplier directory.
- [x] First Purchase Orders increment drafted: Manager API and Finance UI for draft creation/editing, multi-line free-description orders, submission and reasoned cancellation. Backend PR #71 and frontend PR #94; final backend CI verification pending.
- [ ] Delivery receiving, including partial deliveries and outstanding quantities.
- [ ] Optional Inventory linkage for received lines, stock movements and moving weighted-average valuation.
- [ ] Supplier invoice matching, discrepancies, credits and AP aging.
- [ ] Searchable purchase history and supplier performance views.
- [ ] Test Purchasing independently without Inventory and then test Purchasing + Inventory together.


## Purchasing delivery receiving — frontend
- [x] Show received and outstanding quantities on each submitted purchase-order line.
- [x] Add partial/final delivery entry with reference, timestamp and notes.
- [x] Show receiving status and immutable receipt history.
- [x] Preserve request key for retry safety while the receipt form remains open.
- [x] Keep Purchasing UI independent from Inventory API calls.
- [ ] Merge only after matching backend PR #72 and frontend CI pass.


## Purchasing delivery receiving — merged (2026-12-31)

- [x] Record partial and final deliveries against submitted purchase-order lines.
- [x] Calculate received and outstanding quantities and derive NOT_RECEIVED / PARTIALLY_RECEIVED / RECEIVED status.
- [x] Retain immutable receipt history with timestamp, reference, notes and actor.
- [x] Protect retries with stable request keys and payload fingerprints; reject over-receiving.
- [x] Prevent cancellation after any delivery has been recorded; returns/credits remain a separate auditable workflow.
- Backend PR #72 merged as `8b23d83c697d79560410ec90c39b89311a484c03` (CI run #292 passed); frontend PR #95 merged as `c5198b2d7a207c0c7fffdaaebdd81b9b98e70a4b` (CI run #220 passed).
- [ ] Optional Inventory linkage: map received PO lines to ingredients/purchase packs and locations, create stock ledger receipt movements exactly once, and update moving weighted-average valuation without double-counting.
- [ ] Supplier invoice matching, discrepancies, credits and accounts-payable aging.
- [ ] Searchable purchase history and supplier performance views.
- [ ] Test Purchasing independently without Inventory and then test Purchasing + Inventory together.

## Dedicated Purchasing navigation — implementation in progress

- [ ] Add a Manager-only Purchasing tab separate from Finance and Inventory.
- [ ] Move the existing Purchase Orders and Delivery Receiving workspace into that tab without duplicating records or changing APIs.
- [ ] Keep Finance focused on financial reporting, cash closeouts and expense bookkeeping; keep Inventory usable without Purchasing.
- [ ] Pass frontend CI and verify the navigation locally in the Windows browser.


## Purchasing-to-Inventory receiving integration
- [x] Show optional supplier-pack and stock-location mapping on Purchasing order lines.
- [x] Manage supplier purchase packs within the dedicated Purchasing workspace, not Inventory.
- [x] Show per-delivery-line Inventory posting status and reconciliation note in receiving history.
- [x] Request documented FX evidence when the PO currency differs from Inventory base currency.
- [x] Add safe retry controls for pending, failed and unvalued receipt posting/valuation.
- [ ] Merge frontend PR #99 after backend PR #74 is merged and exact-head frontend CI passes.
- [ ] Verify on local Windows SQLite: mapped base-currency delivery, foreign-currency delivery with FX evidence, missing-FX unvalued delivery and safe retry after later stock movements.


## Supplier invoices
- [x] Add Supplier invoices to the dedicated Purchasing workspace.
- [x] Create and edit supplier invoice drafts against submitted purchase orders.
- [x] Enter invoice number/date/due date, explicit tax and invoice line quantities/prices.
- [x] Display server-calculated totals and three-way match statuses with line explanations.
- [x] Show recorded/current received quantities and cumulative invoiced quantities.
- [x] Keep invoice matching independent of Inventory.
- [ ] Pass exact-head frontend CI and merge PR #100 after backend PR #75 is merged.
- [ ] Locally test matched, pending receipt, price mismatch and cumulative over-billing scenarios.


## Supplier payments and accounts payable
- [ ] Add supplier payment recording and allocation to recorded invoices, including partial payments and multi-invoice settlement for one supplier/currency.
- [ ] Keep retries idempotent and reject allocations above outstanding balances.
- [ ] Display payment history, invoice paid/outstanding balances and AP aging buckets by currency.
- [ ] Keep supplier credit balances and invoices without due dates visible as separate categories.
- [ ] Pass frontend CI and merge after backend payment API PR #77 passes and merges.
- [ ] Locally test partial/final payment, multi-invoice allocation, retry safety, overpayment protection and AP aging on Windows SQLite.


## Supplier payments and accounts payable
- [x] Record supplier payments against recorded invoices, including partial payments and multi-invoice allocations for one supplier/currency.
- [x] Keep payment retries idempotent and reject allocations above outstanding balances.
- [x] Display payment history, invoice paid/outstanding balances and currency-separated AP aging.
- [x] Keep no-due-date invoices and supplier credit balances visible separately.
- [x] Pass frontend exact-head CI and merge frontend PR #102 (merge commit `be642f8`).
- [ ] Locally test partial/final payment, multi-invoice allocation, retry safety, overpayment protection and AP aging on Windows SQLite.

## Supplier purchase history and performance
- [ ] Add searchable supplier purchase history with delivery receipts, invoice, credit and payment detail.
- [ ] Show supplier delivery reliability, on-time rate, average lead time and invoice discrepancy metrics.
- [ ] Show spend and balances grouped by currency, without FX conversion.
- [ ] Pass frontend CI and merge after backend supplier history API passes and merges.
- [ ] Locally verify history filters and supplier performance views.


## Purchasing actual receipt-cost capture
- [x] Capture optional actual supplier unit cost per delivered line, separate from planned PO pricing.
- [x] Display recorded actual cost in delivery history and allow missing cost to be supplied during reconciliation retry.
- [ ] Verify with backend API and local browser on Windows SQLite; merge only after CI passes.

## Finance milestone: Discounts and refunds — implementation complete (2026-12-31)
- [x] Keep the existing sidebar unchanged. Discount actions remain in Orders; financial summaries remain in Finance.
- [x] Manager-authorized order-level and item-level fixed/percentage discounts, available before completion, with reasons and immutable audit history.
- [x] Partial/full refund records for completed paid orders, capped at the amount collected, with method, reason and audit history.
- [x] Refunds do not automatically restore Inventory stock or reverse ingredient COGS; physical returns remain separate auditable Inventory movements.
- [x] Finance summaries separate gross subtotal, discounts, net sales after discounts and refund activity.
- [x] Request UUIDs and persisted payload fingerprints make retries idempotent; changed-payload reuse is rejected.
- [x] Managers can reverse an original discount before completion using a linked compensating audit entry; original history remains immutable and each original can be reversed once.
- [x] Backend PRs #82–#84 and frontend PRs #108–#110 are merged; exact-head CI passed.
- [ ] Local Windows SQLite and browser end-to-end testing is intentionally deferred to the owner's later test session.

## Finance discount/refund retry protection — implementation complete
- The frontend reuses a request UUID for retries of an unchanged submission and creates a new key when the payload changes.
- The backend persists the UUID and normalized payload fingerprint; exact retries do not duplicate records and changed-payload reuse is rejected.
- Backend PR #83 and frontend PR #109 merged; CI passed. Local verification remains deferred.

## Auditable discount reversals — implementation complete
- Managers can reverse an original order/item discount before completion with a required reason.
- Reversal is a linked compensating audit row; the original discount is retained and can be reversed only once.
- Backend PR #84 and frontend PR #110 merged; exact-head and post-merge checks passed. Local verification remains deferred.

## Finance milestone update — Discounts and Refunds complete (2026-12-31)

This update supersedes earlier entries in this document that describe discount/refund retry protection or discount reversals as in progress or pending.

- [x] Manager-authorized order-level and item-level fixed/percentage discounts, reason capture, decimal-safe validation, and immutable audit history.
- [x] Append-only partial/full refunds for completed paid orders, capped at the amount actually collected; refunds do not automatically restore stock or reverse ingredient COGS.
- [x] Finance reporting separates gross subtotal, discounts, net sales after discounts, and refund activity.
- [x] Discount/refund retries are idempotent: the same request ID and payload do not duplicate a financial event; changed-payload reuse is rejected.
- [x] Auditable discount reversals are compensating records linked to the original discount. Original records remain intact; each discount can be reversed at most once and only before completion.
- [x] Backend PRs #82, #83, #84 and frontend PRs #108, #109, #110 are merged to main.
- [x] Post-merge backend CI passed on commit `db934692efe1bf8dae70c07afbf3073021b8c636`; frontend build and GitHub Pages deployment passed on commit `a8bfc883425819dd0e6991c495afb4baf8a7d066`.
- [ ] Local Windows SQLite and browser workflow verification is intentionally deferred to the owner's later test session. Do not mark local verification complete until the owner reports the results.

**Next Finance development milestone:** Tax and Tips. Keep tax configuration optional and distinguish not configured/not assessed from a genuine zero rate. Preserve explicit tax/tip amounts and currency; do not infer statutory rates or rewrite historical transactions.


## Tax and Tips — implementation in progress (2026-12-31)

- Add Manager-controlled optional café-wide tax configuration with a named rate, explicit 0% support, and inclusive/exclusive menu-price treatment. No statutory rate is assumed.
- Snapshot tax configuration on each new order. Later configuration changes must not rewrite existing orders.
- Recalculate order tax and payable total after discounts and auditable discount reversals, using decimal-safe arithmetic.
- Record tips separately during the existing paid order-completion interaction; tender amount must equal the payable order total plus the tip. Unpaid completions cannot record tips.
- Allocate partial refunds proportionally across sales, tax and tips, and report tax/tip refunds separately.
- Keep orders operational when tax is not configured; expose NOT CONFIGURED separately from an assessed 0% rate.
- Initial implementation supports one café-wide rate for all menu items. Multiple tax classes and per-item/category rates remain a future extension.
- Backend PR #86 contains the API, schema, order snapshots, tip recording, refund allocation and integration tests. Frontend branch adds the Manager Finance tax settings panel, tip capture and separate tax/tip reporting display.
- Automated CI and final review are pending. Local Windows SQLite/browser testing is intentionally deferred until the owner requests the local test checklist.


## Tax and Tips — initial implementation merged (2026-12-31)

- Backend PR #86 merged to `main` as `bd57916e0121289609e7d0f79861cf5d9c4b0214`; frontend PR #112 merged to `main` as `1cd947a5b4050ef6b1b8b143eb887d35421eca4f`.
- Exact-head pre-merge CI passed in both repositories. Frontend post-merge GitHub Pages build/deployment passed. Backend post-merge CI run #52979810884 was still in progress at the time of this update.
- Implemented optional Manager-controlled café-wide tax configuration, inclusive/exclusive price treatment, explicit 0% support, and immutable per-order tax snapshots.
- New orders use the tax configuration active at order creation; changing settings does not rewrite existing orders. Discounts and reversals recalculate the tax and payable total.
- Tips are recorded separately during paid order completion. Tender amount must equal order total plus tip; unpaid completion cannot record a tip.
- Partial refunds allocate their tax and tip components proportionally; Finance reports tax, tips, tax refunds and tip refunds separately.
- Tax remains unconfigured by default; no statutory rate is assumed. The first release applies one café-wide rate to all menu items. Multiple tax classes and per-item/category rates remain future enhancement work.
- Local Windows SQLite and browser verification is intentionally deferred. Do not mark those scenarios locally tested until the owner reports results.


## Finance milestone — Tax and Tips complete (2026-12-31)

- Backend PR #86 and frontend PR #112 implemented optional café-wide tax configuration, inclusive/exclusive pricing, per-order tax snapshots, paid-order tip capture and separate tax/tip refund reporting.
- Backend PR #87 and frontend PR #113 corrected tax-assessment reporting: an unconfigured tax rate is not treated as an assessed 0% rate or described as tax-excluded net sales.
- All four PRs are merged to main. Backend post-merge CI passed on `2f8041f3803009b5bd7fa3adf98083136faef023` (run 52981440238); frontend post-merge build/deployment passed on `e25b881fe3f65fc4d58fc28b830844d27925964a` (run 52981455989).
- Local Windows SQLite/browser verification remains deferred.

## Finance milestone — Profitability Reporting (in progress, 2026-12-31)

- Backend PR #88 and frontend PR #114 add aggregate ingredient contribution reporting inside the existing Finance workspace; no new sidebar item.
- Sales currency is captured immutably on new orders. PostgreSQL V40 and SQLite V34 backfill historical order currency from the audited base-currency change timeline and current settings.
- Report sales after discounts, tax and refunds, recorded ingredient COGS by its actual currency, and fully costed order coverage. Refunds are attributed to the original order currency and included by refund-recorded date.
- Ingredient contribution is calculated only when tax is assessed for all relevant sales/refunds, every completed order is fully costed, currency history is consistent, and sales and COGS currencies match. No FX is inferred.
- The metric is ingredient contribution, not net profit; operating expenses, labour, rent and overheads are not deducted.
- Per-item/per-category contribution is intentionally not claimed because current COGS is recorded at order level and cannot safely be allocated to individual menu lines.
- Automated CI is in progress. Local Windows SQLite/browser verification is intentionally deferred.


## Finance milestone — Profitability Reporting merged (2026-12-31)

- Backend PR #88 merged to `main` as `38fe0c39de8d70695d38bc03c0f9de88556f8303`; frontend PR #114 merged as `26fbd53510eec3c200db73e9da78fd1cd74db6dc`.
- Exact-head pre-merge CI passed: backend run 52983457314 and frontend run 52983010168. Frontend post-merge build and GitHub Pages deployment passed in run 52983824901. Backend post-merge CI passed in run 52983810792.
- New orders snapshot the base sales currency under the same settings-row lock used by base-currency changes. PostgreSQL V40 and SQLite V34 backfill existing order currency from the audited currency-change timeline and current base-currency settings.
- Finance now reports net sales after discounts and sales refunds, recorded ingredient COGS by currency, fully costed order coverage, and ingredient contribution by currency.
- Contribution is only calculated when tax/refund tax is assessed, COGS is fully posted, currency history is consistent, and sales currency equals COGS currency. No FX is inferred.
- This is ingredient contribution, not net profit; operating expenses, labour, rent and overheads are not deducted. Per-item/per-category contribution remains deferred because COGS is recorded at order level.
- Local Windows SQLite/browser verification remains deferred.

**Next Finance milestone:** Accounting and Financial Statements. Begin with a controlled general-ledger foundation; do not publish formal statements until opening balances, source mappings, balanced journals, reversals and period controls are reliable.


## Finance milestone — Expenses integration merged (2026-12-31)

- Add a date-range expense report to the existing Finance workspace; do not create a new sidebar item.
- Group expense bills by incurred date, currency and category. Report net, tax and gross amounts, bill counts, current paid-to-date and outstanding balances, and overdue balances.
- Report actual payments separately by payment-recorded date, currency and payment method. A payment made in the selected period is not confused with an expense incurred in that period.
- Keep all totals separated by currency. Do not infer FX rates or combine currencies.
- Keep expense records separate from ingredient contribution because categories may overlap with ingredient COGS. Do not calculate net profit or subtract expenses from COGS in this increment.
- Backend PR #89 merged to main as `a74ae3881a86f6f68d8d09c3d908bb687164416b`; exact-head CI run #52985263139 passed and post-merge backend CI run #52987017332 passed.
- Frontend PR #115 merged to main as `b41d13bf5aed74516f5a0d48dd6f18d248dd3edd`; exact-head CI run #52984897661 passed and post-merge GitHub Pages build/deployment run #52987116856 passed.
- Automated backend and frontend checks passed after merge. Local Windows SQLite/browser verification remains deferred by request.


## Accounting and Financial Statements — Stage A frontend workspace merged (2026-12-31)

- [x] Add a Manager-only Accounting Ledger panel inside the existing Finance workspace; no new sidebar item.
- [x] Add chart-of-accounts listing, creation and safe deactivation controls.
- [x] Add manual journal drafts with account selection, currency, debit/credit totals and a balanced-state guard.
- [x] Add journal history, Manager posting and linked reversal workflow; posted entries are presented as immutable.
- [x] Include loading, error and empty states, responsive layouts, and structure tests.
- [x] Frontend PR #118 merged to main as `8a2b377e58f59ea69cc571f4636e82a588f66a8c`; exact-head CI passed on `fb5408e4fc2d2e9c390914e1308ab26ae69a5a1e` (run 53005885318).
- [x] Post-merge frontend workflow and GitHub Pages build/deployment passed on main commit `f1e158ecab1a8149c75e0a0953c7ca98944ed873` (run 53006002871).
- [ ] Local Windows SQLite/browser verification remains deferred.



## Accounting — Stage B Manager controls merged (2026-12-31)

- [x] Add effective-dated source-account mapping configuration with required account types and immutable version history.
- [x] Add opening balance entry with explicit evidence, one batch per currency, balanced totals and an Equity offset when required.
- [x] Show current mappings, mapping version history and previously posted opening batches.
- [x] Use idempotent request IDs for mapping and opening-balance submissions; preserve retry identity until the form changes.
- [x] Frontend PR #119 merged as `d4aacf3b60acfe1e3eaee68f2a5769c922a527dc`; exact-head CI passed on `36b5f4e198797e999b1f5bf9eb9682c0abff0612` (run 53007914654) and post-merge frontend workflow passed (run 53007985531).
- [ ] Local Windows SQLite/browser verification remains deferred.



## Accounting — Stage C1 source posting monitor merged (2026-12-31)

- [x] Add Manager view of automatic sale/refund source posting outcomes, currencies, source references and linked journal IDs.
- [x] Show blocked reasons and append-only attempt history.
- [x] Add Manager retry controls for blocked events; posted/excluded events cannot be retried into duplicate journals.
- [x] Include loading, error, empty and responsive states.
- [x] Frontend PR #120 merged as `c9fc35975020710a3adddd197d57ae5ae3b02a58`; exact-head CI passed on `2f5171c151d4609dc83189dd14a23c38330069c7` (run 53009945203). Post-merge frontend workflow passed on main commit `1b6da6ed88afa969fb993e1d05e13d23614e6067` (run 53010044703).
- [ ] Local Windows SQLite/browser verification remains deferred.



## Accounting — Stage C2a inventory COGS monitor merged (2026-12-31)

- [x] Extend the existing Manager-only Finance source-posting monitor to label `INVENTORY_COGS` separately from order sales and refunds.
- [x] Explain that the accounting journal uses actual valued stock issues only; estimated shortage costs are excluded from Inventory asset postings.
- [x] Keep Purchasing receipts, supplier payments and expenses clearly identified as later source integrations.
- [x] Frontend PR #121 merged as `6006c8d386792aa13e2bcf04ab20c6d6559cbaa6`; exact-head CI passed (run 53011604587) and post-merge frontend workflow passed (run 53011869349).
- [x] Backend PR #95 merged as `2b628f8f02c7b6ecdef6af91831b6f685ea116c3`; exact-head CI passed (run 53011817900). Backend post-merge CI is pending.
- [ ] Local Windows SQLite/browser verification remains deferred.


## Accounting — Inventory valuation source posting merged (2027-01-01)

- [x] Connect valued Inventory receipt, waste and stock-count valuation events to the general ledger source-posting adapter.
- [x] Preserve the separate actual Inventory COGS posting path. Estimated shortage costs are not posted as Inventory Asset reductions; stock transfers do not create GL journals because they do not change total inventory value.
- [x] Support blocked-posting recovery after account mappings are configured, with retry idempotency and retained posting-attempt history.
- [x] Backend PR #100 merged as `2cb5a24834312071ffb241158ba171b2db4a990f`; exact-head backend CI passed on `297ed64ce09e176a35dd5ac99c89fec396f04509` (run 53111204849). Backend post-merge CI is running.
- [ ] Frontend accounting coverage note and documentation update are in review.
- [ ] Local Windows SQLite and browser verification remains deferred.


## Accounting visual reporting — next layer

- [x] Add an accounting activity overview with posted/draft journal counts and active-account count (frontend PR #129; CI pending at time of documentation).
- [x] Show monthly posted-journal debit activity, grouped by currency and limited to the loaded 90-day journal sample. Do not combine currencies or label journal activity as cash flow, account balances, or formal statements.
- [ ] Add source-posting health charts for blocked, posted and excluded events, with drill-down to attempts and reasons.
- [ ] After supplier invoice/payment, expense and cash-closeout postings are complete and reconciled, add trustworthy cash movement, payables, expense and financial statement visualizations.
- [ ] Formal Trial Balance, Profit & Loss, Balance Sheet and Cash Flow remain gated on complete source mappings, opening balances, reconciliation and period controls.


## Accounting source-posting visual reporting

- [x] Add status counts and proportional chart for the latest source-posting events, separating posted, blocked, excluded and other outcomes. Clearly label this as event counts rather than monetary value (frontend PR in review).
- [ ] Add monetary trend charts only after each source family is posted and reconciled; keep currencies separate and allow drill-down to journal/source evidence.


## Accounting source-posting visibility update (2027-01-01)

- [x] Label supplier invoice, supplier payment, expense bill and expense payment source events in the existing Accounting activity panel.
- [x] Update panel guidance to include supplier invoice recognition and expense bill/payment accounting coverage.
- [x] Reuse the existing status distribution, attempt history, journal reference and safe retry UI; no duplicate sidebar page is added.
- [x] Frontend PR #131 merged to `main` as `6f545a9da4ada97650ccef0037ed9564d4692228`; exact-head CI run #53128208284 and post-merge CI run #53128282833 passed.


## Accounting source-posting visibility — supplier credit notes (2027-01-01)

- [x] Add a clear "Supplier credit note" label to the existing Accounting source-posting activity panel.
- [x] Include supplier credit notes in the panel guidance; existing status, attempts, journal links and Manager retry remain shared.
- [ ] Exact-head frontend CI and merge pending.
- [ ] Local browser verification remains deferred.


## Accounting — Supplier Payable reconciliation UI (in progress, 2027-01-01)

- [x] Add a Manager Finance panel for as-of Supplier Payable reconciliation using the backend reconciliation API.
- [x] Show per-currency posted subledger, GL control-account balance, difference and reconciliation status.
- [x] Show supplier-level balances and missing/BLOCKED source postings separately.
- [x] Add responsive date and refresh controls; reuse the existing Finance workspace and navigation.
- [ ] Add reconciliation export and persisted reconciliation history after backend API/retention design is complete.
- [ ] Merge frontend only after exact-head CI passes and backend API PR #108 is accepted.
- [ ] Local Windows SQLite/browser verification remains deferred.


## Accounting — supplier payable reconciliation history UI (implementation in progress, 2027-01-01)

- [x] Add a saved-history list to the existing Supplier Payable reconciliation panel; no new sidebar item.
- [x] Let a Manager capture the currently loaded as-of reconciliation with the existing CSRF/session API flow.
- [x] Display capture date, timestamp and actor; open a saved snapshot and clearly label it as frozen historical evidence rather than a live recalculation.
- [x] Preserve the existing live reconciliation refresh/date selector and separate-currency display.
- [ ] Exact-head frontend CI, review and merge pending.
- [ ] CSV export of currency totals, supplier balances and pending postings remains outstanding.
- [ ] Local Windows SQLite/browser testing remains deferred.


## Accounting — supplier payable reconciliation CSV export (implementation in progress, 2027-01-01)

- [x] Export the currently displayed live reconciliation or selected frozen snapshot as CSV.
- [x] Include per-currency totals, supplier balances, pending posting evidence, as-of date and accounting-basis explanation.
- [x] Keep currencies in separate rows; do not calculate cross-currency totals or infer exchange rates.
- [ ] Exact-head frontend CI and review pending.
- [ ] Local Windows browser verification remains deferred.


## Accounting — Trial Balance presentation (frontend implementation in progress, 2027-01-01)

- Added a date-filtered Trial Balance panel to the existing Accounting Ledger workspace (no new sidebar item).
- Shows posted-ledger balances by account and currency, debit/credit totals, balance status and compact visual comparison bars. Currencies remain separate; the accounting-basis limitation is displayed alongside the report.
- Backend endpoint is being delivered separately; exact-head frontend CI and end-to-end API verification remain pending. Local Windows browser verification is deferred.


## Accounting — Trial Balance report and export (merged foundation; CSV follow-up in progress, 2027-01-01)

- [x] Backend PR #112 merged as `cbc1d82f012ff70243013704fc1ebdea39d6b34f`; exact-head CI passed.
- [x] Frontend PR #137 merged as `ba45b1d0c1fbac86dbafe4597e1ec594597f4b7c`; exact-head CI passed.
- [x] Add as-of-date Trial Balance over posted journals, excluding drafts and later-effective entries.
- [x] Keep currency balances separate, show account-level debit/credit balances and visual debit/credit comparison; do not infer FX or cross-currency totals.
- [x] Show posted journal count, balance status and explicit posted-ledger coverage limitations.
- [x] Add CSV export with account rows, per-currency totals, report date and accounting-basis note (frontend PR #138 merged; Pages deployment passed).
- [ ] Local Windows SQLite/browser verification remains deferred.

**Next accounting gate:** improve source-posting completeness and reconciliation evidence before implementing formal P&L, Balance Sheet or Cash Flow statements. A balanced Trial Balance alone does not prove all operational sources are accounted for.


## Finance — expense tax treatment UI (implementation in progress, 2027-01-01)

- [x] Add a tax-treatment selector to expense entry: NONE for zero tax, RECOVERABLE or NON_RECOVERABLE for tax-bearing bills.
- [x] Require a treatment when tax is greater than zero; do not preselect recoverability.
- [x] Explain that recoverability must follow the supplier document and applicable tax policy; show that recoverable tax needs a mapped input-tax asset.
- [x] Display the recorded treatment in the expense register and distinguish historical tax bills with no treatment.
- [x] Backend PR #115 merged; frontend PR #140 merged with exact-head CI and GitHub Pages deployment passed.
- [ ] Local browser verification remains deferred.


## Accounting — Trial Balance CSV and expense tax treatment completed (2027-01-01)

- [x] Trial Balance CSV export merged in frontend PR #138 as `1f182fb5fee7a2a8174df736c3232efb4e931c9c`; exact-head CI run #53144229216 passed and GitHub Pages deployment run #53144289475 passed.
- [x] Expense tax treatment UI merged in frontend PR #140 as `4f9bd3b09dbdd8346124289368b2da317823c01b`; exact-head CI run #53145079630 passed and GitHub Pages deployment run #53145235670 passed.
- [x] Tax-bearing bills require a manager-selected RECOVERABLE or NON_RECOVERABLE treatment; zero-tax bills use NONE. The UI does not infer legal tax treatment.
- [ ] Local browser verification remains deferred.


## Purchasing — supplier invoice tax treatment (implementation in progress, 2027-01-01)

- [x] Add a supplier invoice tax-treatment selector for NONE, RECOVERABLE and NON_RECOVERABLE.
- [x] Require an explicit selection when tax is greater than zero and show the treatment in the invoice register.
- [x] Explain that recoverable tax requires a mapped input-tax asset; non-recoverable tax remains blocked until inventory valuation and already-consumed stock can be allocated safely.
- [x] Show the original invoice tax treatment and warn when a credit note attempts to credit tax that was not recorded as recoverable.
- [ ] Merge after the paired backend tax-treatment API and accounting PR passes CI and merges.
- [ ] Local browser verification remains deferred.
