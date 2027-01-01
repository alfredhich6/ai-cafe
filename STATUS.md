# Project Status

**Last updated:** 2026-12-30

## Current state
- React 19 + Vite frontend is published at https://alfredhich6.github.io/ai-cafe/.
- Backend PRs #1–#17 are merged. Frontend PRs #16–#39 are merged.
- The six core product areas are implemented: Overview, Orders, Kitchen, Tables, Team, and Settings.
- Overview is connected to the protected live dashboard API: UTC-day orders, completed order value, active queue, all-time status counts, table/seat occupancy, and recent orders; it refreshes every 30 seconds.
- Tables has a responsive visual floor plan, live table status/capacity, active dine-in order assignments, and 15-second visible-screen refresh.
- Team supports Manager staff account creation, role changes, activation/deactivation, searchable accounts, active/inactive and role filters, account summary counts, manual refresh, and stale-data feedback. Existing backend safeguards prevent self-deactivation, self-demotion, and removal or demotion of the last active Manager.
- Settings edits the persisted public café profile: display name, tagline, optional contact email, phone, and address. The public site reads and displays saved branding/contact details.
- Kitchen has a dedicated four-stage live ticket board (New, Accepted, Preparing, Ready), real item quantities, elapsed waiting time, one-action status transitions, and 15-second refresh.
- Staff order cards show dine-in table labels. Cancelled and completed orders release their table when no other active order uses it.
- Customer ordering can be enabled/disabled by a Manager. Staff and Managers can still submit counter orders.
- Customer order reference is retained in browser local storage and receipt status refreshes every 10 seconds. Tracking is browser/device-specific, not cross-device account history.
- Backend uses SQLite for the local desktop-oriented setup, with migrations and a default database location under ProgramData.
- API base URL is configured with `VITE_API_BASE_URL`; local frontend uses `http://localhost:8080/api/v1` when the backend runs on port 8080.

## Six-part product roadmap
1. **Overview** — live operations dashboard implemented.
2. **Orders** — customer submission through staff completion implemented; production end-to-end verification remains.
3. **Kitchen** — dedicated live ticket board implemented.
4. **Tables** — visual floor plan and dine-in order assignment implemented; production end-to-end verification remains.
5. **Team** — Manager staff administration and searchable directory implemented.
6. **Settings** — persisted café profile and Manager editor implemented; production migration/deployment and browser verification remain.

## Recently merged: payment bookkeeping (backend PR #17 and frontend PR #39)
- Backend persists payment status, method, paid amount, and timestamp.
- Staff/Managers can record full payment as CASH, CARD (external terminal), or OTHER against an order.
- Cancelled orders cannot be paid; duplicate payment attempts are rejected; anonymous users cannot record staff payments.
- Customer receipt responses include payment state.
- This is offline payment bookkeeping only. No gateway, card processing, card details, or bank integration exists.
- **Product direction update:** the roadmap now calls for integrating tender confirmation into the existing Complete order action/confirmation step rather than presenting payment as a separate order status or unrelated workflow. Completion must explicitly capture whether money was received; an unpaid completed order remains visibly outstanding. The current merged payment endpoint/UI is a foundation and should be aligned to this interaction in the first accounting increment.

## Next major programme: Accounting, financial control, and BI
The detailed scope and phased delivery plan are in `ROADMAP.md`. It includes:
- Payment/tender capture at order completion, partial and split tenders, cash drawer sessions, day close, and external card-terminal reconciliation (manual; no gateway).
- Sales summaries, discounts, refunds, tax/tips separation, unpaid balances, and exception reporting.
- Manager Finance workspace with date/filter controls, KPI cards, BI charts, drill-down tables, period comparisons, and CSV/XLSX/PDF export.
- Expenses, suppliers, accounts-payable aging, purchase records, inventory, recipes, food cost, waste, and contribution margin.
- Labor/time records or payroll summaries, labor cost, and prime cost.
- A later general-ledger foundation: chart of accounts, double-entry journals, reconciliations, trial balance, P&L, balance sheet, cash-flow statement, budgets, forecasts, and period close.
- Audit trails, role permissions, financial invariants, decimal-safe arithmetic, reversals instead of silent edits, and accountant review boundaries.

**Important data-readiness rule:** sales and tender reports can use order/payment data already captured. Food cost, labor cost, profit, inventory valuation, AP aging, and formal financial statements must not be presented as complete until their required source records and accounting workflows exist. Estimates must be labeled.

## Scope constraints
- Use only verified backend endpoints and actual response fields; do not fabricate orders, menu items, staff, tables, expenses, inventory, labor, or sales.
- Frontend visibility is not authorization; backend roles and active-account checks remain authoritative.
- Do not expose secrets or commit credentials.
- Routine work may be merged after required CI checks pass, as authorized by the owner.
- Do not make destructive production changes or weaken security controls.
- No fake accounting values or implied profit calculations from incomplete cost data.
- No online payment gateway or collection of card credentials.

## Verification
- Backend PR #17: payment persistence, protected payment recording, SQLite/PostgreSQL migrations, and integration tests (merged; CI passed).
- Frontend PR #39: staff payment bookkeeping controls and customer receipt payment state (merged; CI passed).
- Frontend PR #38: dine-in table labels on staff order cards (merged; CI passed).
- Backend PR #16: release tables on cancelled/completed orders when no other active order uses them (merged; CI passed).
- Frontend PR #36: public table selector distinguishes loading, API failure, and genuinely empty availability (merged; CI passed).
- Frontend PR #35 / Backend PR #15: customer ordering toggle, public available tables, and staff counter-order form (merged; CI passed).
- Earlier PRs implemented the six core workspaces, API/security foundations, and SQLite setup. See GitHub history for individual verification runs.

## Session handoff
Next implementation work should begin with the first Accounting/BI increment in ROADMAP.md: revise payment capture to occur as part of the existing Complete order interaction, then implement daily sales closeout and tender/cash reconciliation. Do not start a broad accounting ledger until the underlying transaction records and controls are in place. Verify local SQLite migrations and the complete customer-to-staff workflow before any production rollout.


## Payment-at-completion implementation (in progress)
- Work is underway on `feature/payment-at-order-completion` in both frontend and backend repositories; the `main-backup` branches preserve the pre-change main commits.
- The existing Complete order action is being changed to ask staff explicitly whether payment was received. Staff can record CASH, external CARD terminal, or OTHER together with the amount received, or complete the order as unpaid.
- The same completion confirmation is used by Orders and Kitchen. Completed-but-unpaid orders remain clearly marked as outstanding; completion alone is not treated as proof of collection.
- The initial increment records one full tender equal to the order total. Partial and split tenders are intentionally deferred to the append-only tender-ledger stage; no gateway or card credentials are involved.
- Backend contract and integration tests are being updated in parallel. Merge only after both repositories' required CI checks pass.


## Current session handoff — 2026-12-29

- Payment-at-completion is merged in backend PR #18 and frontend PR #41. The Orders and Kitchen completion flow asks whether payment was received; paid completion records one full tender (cash, external card terminal, or other), while unpaid completion remains visibly outstanding.
- CI for both payment-at-completion PR commits was verified successful.
- The previous "Payment-at-completion implementation (in progress)" text above is historical and superseded.
- Next cross-cutting work is trusted-terminal access for the staff workspace. The sign-in form remains until a secure backend terminal authorization contract is implemented and tested.
- Backend design decision: Manager-authorized terminal assigned to an existing active STAFF or MANAGER account, revocable by a Manager. No public staff APIs, no browser-stored bearer secret, and no removal of CSRF or live account/role checks.
- Backend design document merged in backend PR #19: `docs/STAFF_TERMINAL_TRUST.md`.
- No production deployment or server changes are authorized by this work.


## Current session handoff — 2026-12-29
- Backend trusted-terminal authorization is merged in backend PR #20 (merge commit `e0be9f9b27cac3997f6af68924c7c5af0f5b63bf`); latest backend CI run #117 passed.
- Frontend branch `feature/trusted-staff-terminal` now adds Manager workstation enrollment/assignment, a terminal list and revoke confirmation, and an explicit End staff session action. The existing protected workspace load already provides silent bootstrap when the valid HttpOnly terminal cookie is present; invalid/revoked/expired credentials return to sign-in.
- Frontend CI and browser-level flow verification remain before merge. No production deployment/server changes are authorized.
- Preserve both `main-backup` branches and the separate mixed indoor/outdoor Tables preview branch.


## Trusted staff terminal feature — merged 2026-12-29
- Backend PR #20 merged as `e0be9f9b27cac3997f6af68924c7c5af0f5b63bf`; backend CI run #117 passed.
- Frontend PR #43 merged as `ee882bed791ce42e2c5b818e56f09e1f29c51628`; frontend CI run #121 passed.
- Manager Team workspace now authorizes a workstation to an existing active STAFF or MANAGER account, lists authorized workstations, and revokes them with confirmation.
- After enrollment, the browser verifies the assigned identity and opens Orders. A valid HttpOnly terminal cookie silently reopens the staff workspace on later visits; invalid, expired, revoked or deactivated-account access falls back to sign-in.
- End staff session revokes the current terminal credential and ends any remaining Spring session. No terminal credential is stored in localStorage or exposed to JavaScript.
- Remaining task: test the full flow in a real browser against the locally running backend and SQLite database. GitHub Pages' existing push-to-main workflow was queued automatically by the merge; no manual production server deployment was performed.


## Current accounting milestone — daily sales closeout
- The next accounting roadmap item is daily sales and Manager closeout. Backend implementation is in progress on `feature/daily-sales-closeout`; it is not merged yet.
- Planned first increment: local-business-date summary using a named time zone, recorded tender totals, unpaid balance, one café-wide cash session, opening float, counted cash, external terminal batch total, variance reason and immutable closeout snapshot.
- Finance UI follows only after backend CI and API contract are verified. No expense, refund, tax, tip, inventory, labor, COGS or profit metrics will be shown without source records.


## Current frontend implementation — daily sales closeout
- Branch: `feature/daily-sales-closeout`.
- Adds a Manager-only Finance navigation item using the live role from `GET /staff/terminals/current`.
- Finance UI loads the daily summary and recent closeouts from the backend API, with editable business date and IANA time zone (defaulting to the browser's local zone).
- Displays only verified fields: completed sales/orders, recorded cash/card/other tenders, unpaid balance, expected cash, and closeout variances. It does not show profit, costs, refunds, tax, tips or expenses.
- Manager can open the café-wide daily cash session and close/lock it with counted cash, external terminal batch total, variance reason and notes.
- Late same-day activity warning is shown when a locked snapshot no longer matches current completed-order data.
- Still required: frontend CI and browser testing against the merged backend API. No production deployment.


## Daily sales and Manager closeout — merged 2026-12-29
- Backend PR #21 merged as `3263ee958939513309825b18335ffdd9bade0aec`; Backend CI run #125 passed.
- Backend accuracy correction PR #22 merged as `1d727bd7a97a3448c30ccd9a993036f2bd0e252d`; Backend CI run #128 passed. Before a cash session opens, opening and expected cash are returned as unknown, not zero.
- Frontend PR #44 merged as `85b693b0f7262ec8e356b459536b4a6d44d15d47`; Frontend CI run #125 passed.
- Manager Finance workspace supports daily sales, recorded tenders, unpaid balances, editable business date/time zone, opening float, cash count, external card batch, variance reason and locked closeout history.
- Late same-day activity after a closeout is flagged while the original snapshot remains locked.
- Remaining verification: real-browser testing against the locally running SQLite backend. No production deployment. Multi-till allocation and audited reopen/adjustment remain future work.



## Finance overview and BI framework — merged 2026-12-29
- Backend PR #23 merged as `f0eb63a9a75753e47e8a52d8d150ffc56995b0a9`; Backend CI run #133 passed on commit `2b8aab9f786c2bd409bbe20ee21a3a1ccd5334b8`.
- Frontend PR #45 merged as `249c9962a6e1523c378a0f07364f411d2e8ddc5a`; Frontend CI run #126 passed on commit `b7fba3dd08721297ff4383ee7347887c4aef8540`.
- Manager Finance overview includes 7/30/90-day presets, custom inclusive date ranges, equal-length prior-period comparisons, KPI cards, daily gross-sales and recorded-tender charts, searchable/filterable/sortable/paginated source-order details, and filtered CSV export.
- KPIs: gross completed sales, completed order count, average order value, collected tenders, cash collected and unpaid balance. Daily chart uses café-local business dates from the API.
- CSV exports all filtered rows, not just the current page, and includes business date, order reference, completion timestamp, order type, total, payment status/method, collected amount and unpaid balance plus report period, comparison period, time zone, generation timestamp and filters.
- Backend endpoint is Manager-only and read-only; date range max 366 days and completed-order detail max 5,000 rows. It rejects oversized reports rather than silently truncating.
- Data is limited to completed orders and recorded full tenders. No unsupported refunds, discounts, tax, tips, expenses, inventory, COGS, labor, margin or profit are calculated.
- Remaining verification: real-browser testing against the locally running SQLite backend. No production deployment. Follow-on BI needs source records for item/category/channel analysis and additional financial workflows.


## Sales and menu analytics — implementation in progress
- Backend branch: `feature/sales-menu-analytics`; frontend branch: `feature/sales-menu-analytics`.
- Adds order-time category snapshots to new order lines, preserving historical category attribution even if a Manager later renames or reassigns the menu item.
- Adds Manager-only sales analytics for category, menu item and order channel, using completed orders only.
- Existing order lines have no category snapshot and are explicitly grouped as unattributed historical sales.
- Finance UI adds category ranking, top-selling item ranking and channel sales breakdown for the selected reporting period.
- Discounts, refunds, tax, tips, item costs, COGS, margin and profit remain excluded because those source records are not yet captured.
- Integration and frontend structural tests added; CI verification pending.


## Sales and menu analytics — merged 2026-12-29
- Frontend PR #46 merged to `main` as `298917b63ee273d27260041102a3ae20e2a85b01`.
- Frontend PR CI run #128 (`52520383785`) passed on the exact merged source head `86a799bc6f637fb6ab6d7a75690eaae3eae4b579`.
- Finance now displays sales by historical menu category, top menu items and order-channel breakdown for the selected period, backed by the Manager-only backend analytics endpoint.
- The post-merge `main` push workflow is a separate verification and was still queued at the time of this update. Local browser verification remains a separate activity, not a development/merge prerequisite.


## Supplier and expense bookkeeping — implementation in review
- Backend PR #26 merged to `main` as `f12319f43c58883b199996f4385302aed0def572`; backend CI passed on the merged commit.
- Added Manager-only supplier directory, expense bill register and append-only payment entries. Bills retain supplier/invoice details, category, incurred/due dates, ISO currency, net/tax/gross totals, recurring classification and creator.
- Partial payments update the bill's paid/outstanding balance; overpayments, invalid bill arithmetic, invalid due dates and inactive suppliers are rejected. Optimistic locking protects concurrent payment allocation.
- SQLite V8 and PostgreSQL V14 are forward-only migrations; no existing café tables or records are reset.
- Frontend PR #47 adds supplier creation, bill entry, payment capture and payment-history drill-down to Manager Finance. Frontend CI is being rerun after correcting stale structural assertions.
- Recurring is descriptive only. Receipt uploads, supplier credits, purchase-order matching, AP aging and general-ledger posting are not included. Expense records are not yet incorporated into profit, COGS, tax reporting or formal accounts.
- No payment gateway or bank integration; no production deployment.


## Inventory & recipe costing — first increment in progress
- Backend PR #28 adds Manager-only ingredient master data and stock-location master data, with SQLite V9/PostgreSQL V15 forward migrations and integration tests.
- Frontend branch `feature/inventory-master-data` adds a Manager-only Inventory workspace for creating, listing and activating/deactivating ingredients and stock locations.
- Supported ingredient base units in this foundation: G, KG, ML, L and EACH. These are canonical base units; purchase-unit conversions are not yet implemented.
- This is setup data only. No stock quantities, stock movements, supplier purchase prices, inventory valuation, recipe BOM, COGS or profit are calculated.
- Frontend CI and backend PR CI are pending. No production deployment.


## Inventory purchase units and supplier price history — backend merged; frontend implementation in review
- Backend PR #30 merged to `main` as `3bb79d77c38430eec88be5fd91ac84002a6bc8e7`; backend CI run #155 passed after fixing integration-test cleanup order.
- Added Manager-only supplier-specific purchase packs linked to ingredients and suppliers, with validated conversion to canonical base units (G/KG, ML/L, EACH).
- Added append-only supplier price history with ISO currency, effective date, invoice reference, actor and timestamp. New prices do not overwrite historical entries.
- SQLite V10 and PostgreSQL V16 migrations preserve existing records. Recording a price does not create stock on hand, valuation, COGS or profit.
- Frontend PR for Inventory purchase pack creation and price history is being prepared; local browser verification remains separate. No production deployment.


## Current handoff — inventory stock movements (2026-12-30)

- Inventory master data and supplier purchase packs/price history are merged. Frontend PR #50 merged to `main` as `073f77dc9f692e599531ccae1e31a83e4079b1d0`; PR CI run #139 passed its API-client tests and Vite production build. The separate post-merge main workflow was still running when this entry was written.
- Current branch: `feature/inventory-stock-movements`; backend implementation is being developed in the matching backend branch.
- Inventory now loads live backend stock balances and the latest movement history. Manager forms record deliveries from existing supplier purchase packs, waste, transfers between locations and physical stock counts.
- Receipt, waste, transfer and count requests include a generated request UUID so safe retries do not duplicate stock changes. The UI displays canonical base-unit quantities, locations, reasons/references, timestamps and recording staff.
- Transfer operations are represented by paired source/destination ledger rows. Physical counts show the counted quantity and the signed variance adjustment.
- Purchase price history remains separate from stock movements. No inventory valuation, recipe costing, COGS, margin or profit is shown.
- Frontend CI and backend integration CI are pending. Local browser verification remains separate from code review/merge. No production deployment.


## Inventory stock receiving and movements — merged 2026-12-30

- Backend PR #31 merged as `e33ebad444b2fdb7be5cbd5adf8ae482d912bf52`; backend PR CI run #158 passed.
- Frontend PR #51 merged to `main` as `db577075a30e562dc70139b6f6d5495e9ee36373`; frontend PR CI run #140 passed API-client tests and the Vite production build.
- Manager Inventory now displays on-hand balances by ingredient and location, supports receipts from supplier purchase packs, waste recording, location transfers and physical stock counts, and shows the latest movement history.
- Stock quantities use canonical base units. Transfers create paired ledger entries; physical counts store the actual count and signed variance. Request UUIDs protect against duplicate submissions on retry.
- Purchase price history is not treated as inventory value. No inventory valuation, recipe costing, COGS, margin or profit is calculated.
- Existing GitHub Pages build/deploy workflow for the preceding PR #50 completed successfully. No separate production server or backend deployment was performed.
- Remaining: real-browser verification against the local SQLite backend. This is separate from CI/merge and no production server changes are authorized.


## Recipe and bill-of-materials management — merged 2026-12-30

- Backend PR #33 merged as `2d46dcf098bb80c9d59cfe3d563b86ddc93a4187`; backend PR CI run #162 passed.
- Frontend PR #53 merged as `f581808e026fc4e98f41704c2cf0137f8426aaf6`; frontend PR CI run #142 passed API-client tests and the Vite production build.
- Manager Inventory loads menu items and saved recipe versions. Managers can create a menu-item recipe with batch yield, preparation notes and ingredient quantities in each ingredient's canonical base unit.
- Saving a revision preserves previous versions and their lines. Decimal quantity text is sent without converting through JavaScript floating-point arithmetic.
- Recipe definition only: no stock deduction, theoretical usage, purchase-price allocation, food cost/COGS/margin/profit or production batches.
- Local browser testing against SQLite remains separate from CI/merge. No production backend deployment.


## Inventory theoretical usage and variance analysis — merged 2026-12-30

- Backend PR #35 merged as `6b4c039de8037719aa0af7ca5f7b566892e24f0b`; backend PR CI run #167 passed.
- Frontend PR #55 merged as `48b8bc6e4e71090dbb1d06a3c3fbf6250d3576c7`; frontend PR CI run #146 passed API-client tests and the Vite production build.
- New order lines retain the recipe revision that existed when the order was placed. Older orders and items without a recipe remain visibly unmapped; history is not backfilled.
- Manager Inventory displays a 30-business-day report using the browser's IANA time zone: theoretical ingredient usage from completed sales, recorded waste, signed stock-count adjustments by location, and unmapped menu units.
- Waste and count adjustments are shown separately from theoretical usage. No stock is deducted and no purchase costs, valuation, food cost, COGS, margin or profit are calculated.
- Local browser verification against SQLite remains separate from CI/merge. No production backend deployment.


## Receipt-to-supplier-price linkage — merged 2026-12-30

- Backend PR #37 merged as `40beec65c30bc5cd6a074b890c1a3ea1e9803c18`; backend PR CI run #174 passed.
- Frontend PR #57 merged as `bd928165c7cde21d8d79cc900f7de918b9bea43a`; frontend PR CI run #157 passed API-client tests and the Vite production build.
- Manager Inventory's Receive delivery form can attach the exact supplier price-history record used for a delivery. The movement history shows its currency, price per pack, effective date and invoice reference.
- Price linkage is optional. Existing receipts remain unpriced; no historical price is inferred.
- This preserves cost provenance only. No cost is allocated to stock and no inventory valuation, costing method, recipe cost, COGS, margin or profit is calculated.
- No production backend deployment.


## Inventory receipt price coverage — merged 2026-12-30

- Backend PR #40 merged as `8594bb993ba2b85614a0e23f834538660f2ed9fe`; backend CI run #186 passed.
- Frontend PR #61 merged to `main` as `117ea77509ee4b8fe88cb5eaa7d0b7cfc63bb00f`; frontend CI run #164 passed on exact PR head `3204affb93260abc4f49957cc90b50d9e6b9624d`.
- Manager Inventory displays last-30-business-day priced/unpriced delivery counts and quantity coverage by ingredient and stock location, plus observed weighted purchase price per base unit separately by currency.
- Overall coverage is delivery-count based; quantity coverage is only compared within the same ingredient/location and canonical unit. No incompatible units or currencies are aggregated.
- Historical unpriced receipts remain visibly unpriced; no source price is inferred or backfilled.
- This is a readiness/purchase-price report only, not current-stock valuation, FIFO/weighted-average inventory cost, recipe costing, COGS, margin or profit. No production deployment.


## Staff workspace white-screen fix — merged 2026-12-30

- Frontend PR #64 merged to `main` as `8ab72b8e056e3bfcbe4b018c8dcd63ecfaaa7d1f`.
- Root cause: the `StaffLogin` fallback contained the Inventory purchase-pack form, referencing state and handlers outside its scope and nesting a form. When protected staff requests returned 401, React crashed while rendering the sign-in fallback.
- The purchase-pack and supplier price-history UI is now correctly located inside `InventoryManagement`; the sign-in screen contains only the login form.
- Regression test verifies the login fallback has no Inventory-only references or nested forms. Frontend CI run #166 passed API-client/structure tests and the Vite production build.
- Authentication behavior is unchanged: unauthenticated 401 responses remain expected, staff endpoints stay protected, and trusted-terminal enrollment is still Manager-authorized. No production backend deployment.
- Local browser verification remains outstanding.


## Moving weighted average costing — next implementation programme (2026-12-30)
- Selected costing method: moving weighted average per ingredient and per stock location.
- Initial valuation base currency: EUR; future changes must use a controlled, effective-dated and audited revaluation, not a simple setting edit.
- Foreign-currency receipts require a Manager-entered exchange rate. Existing stock without reliable cost evidence remains unvalued until a Manager records an opening valuation.
- Waste/issues use the source location's average; transfers carry source value into the destination; physical count gains without cost evidence remain unvalued.
- Backend policy document `docs/INVENTORY_MOVING_WEIGHTED_AVERAGE.md` is merged in backend PR #43; frontend policy/roadmap update is merged in frontend PR #65. Valuation backend/UI are not yet implemented. No historical purchase prices or movements are being rewritten.


## Inventory moving-weighted-average valuation UI — merged (2026-12-30)
- Backend PR #48 merged as `cd2cf4cc08104c5eace8e1d3d97b552793d133e1`; exact-head CI run #52719362816 passed before merge. Waste, transfers and physical count adjustments now update moving-average valuation when the source balances are synchronized and cost-supported. Transfers preserve value between locations; unvalued/out-of-sync stock is not assigned guessed cost.
- Frontend branch `feature/inventory-valuation-ui` adds Manager Inventory valuation settings and balance reads, valued/unvalued/out-of-sync status, current inventory value and average unit cost only for synchronized balances, a controlled opening valuation form for unvalued stock, and per-ingredient/location append-only event history including manual receipt FX details.
- Opening valuation sends the confirmed quantity and total value as decimal strings, uses a request UUID, obtains CSRF, and relies on the backend's exact live-quantity check. Existing stock movements and supplier-price records are not rewritten.
- This UI does not claim recipe costing, COGS, margin or profit. Controlled base-currency change/revaluation remains a separate backend increment; EUR remains the current base currency.
- Frontend PR #67 merged; exact-head CI run #52720679217 passed. The post-merge frontend workflow also passed. Local browser verification against the Windows SQLite backend remains outstanding. No production database migration or deployment.


## Manager base-currency controls — merged (2026-12-30)
- Frontend PR #68 merged; exact-head CI run #52723843179 passed. The merged UI adds a Manager form to the Inventory valuation panel for changing the base currency using the manually verified new-currency-per-old-currency rate, rate date, source note, reason and explicit confirmation.
- It displays the audited currency-change history and labels the per-balance `BASE_CURRENCY_REVALUATION` events. The UI warns that unvalued/out-of-sync stock blocks conversion and that historical supplier records are unchanged.
- Backend PR #50 is merged with the audited conversion API and event history. Local browser verification against the Windows SQLite backend remains outstanding. No production deployment.


## Manager evidence form for additional counted stock — merged (2026-12-30)
- Frontend branch `feature/inventory-count-gain-evidence-ui` adds an evidence form to the Inventory valuation detail panel when an out-of-sync balance has a positive additional unvalued quantity.
- The form shows the known valued quantity and the additional unvalued quantity. It captures source currency/amount, reason and reference; foreign-currency evidence additionally requires a manually supplied rate, date and source note.
- The form submits the live on-hand quantity and expected base currency, and the backend validates both under the stock/settings locks. The UI explains that existing valued stock and its moving average are not repriced.
- Backend PR #56 merged; frontend PR #70 merged with exact-head CI run #52726644433 passing. Local browser verification against the Windows SQLite backend remains outstanding. No production deployment.


## Manager recipe cost estimate view — merged (2026-12-30)
- Branch `feature/recipe-cost-estimates-manager-ui` adds a Manager Inventory panel for current theoretical recipe cost by selected active stock location.
- The panel displays estimated batch and per-menu-unit cost only for fully valued, synchronized recipe lines. Incomplete recipes show line-level valuation status and coverage, without a fabricated total; menu items without recipes are identified separately.
- The detail breakdown shows recipe quantities, current on-hand quantities, current moving-average unit cost and line cost. The UI clearly distinguishes estimates from actual sale COGS, margin or profit.
- Backend PR #59 merged as `204b704f981a1a62067d43bc343c9a40f696851a`; frontend PR #72 merged as `ed1c16166bc2cb23b1f5475dfe4fe56c3a980d87`. Exact-head CI runs #52728315841 (backend) and #52728429263 (frontend) passed. Local browser verification against the Windows SQLite backend remains outstanding. No production deployment.


## Recipe ingredient source-location UI — merged (2026-12-30)
- Branch `feature/recipe-source-location-ui-clean` adds a required active source-location selector to each ingredient line when creating a new recipe version.
- Saved recipe history displays the assigned source location; older recipe versions are labeled as legacy/unassigned and are not modified.
- Recipe cost estimates identify the source location for each ingredient. The selected fallback location is used only for legacy lines without a saved location.
- Backend PR #61 merged as `e37469f82f3babff0405da7b8d3150d4f7cfdf35`; frontend PR #74 merged as `0b5c5efb6e5d9da597c13f0c0e76a8f6c694e706`. Exact-head CI runs #52729656150 (backend) and #52730156692 (frontend) passed. Local browser verification against the Windows SQLite backend remains outstanding. No production deployment.


## Completed-order ingredient COGS display — merged (2026-12-30)
- Frontend PR #76 merged as `822284368046c25bae3af118ee880e3a6cff1171`; exact-head CI run #52733311623 passed. The frontend displays recipe-based ingredient COGS on completed staff order cards when the backend returns `POSTED`.
- Completed orders with missing recipe/location, insufficient stock, or unsynchronized valuation display `PENDING` and the backend reason; no cost is displayed when unavailable. Historical orders remain `NOT_ASSESSED`. A Manager can retry only recoverable stock/valuation blockers after correcting them.
- Backend PR #63 merged as `bc1d99bcd6b94e65b73ee9153f10794bf923afd7`; frontend PR #76 merged as `822284368046c25bae3af118ee880e3a6cff1171`. Post-merge CI is running. Local browser verification against the Windows SQLite backend remains outstanding. No production deployment.


## Actual ingredient COGS Finance UI — merged (2026-12-30)
- Frontend PR #78 merged to `main` as `29a40d72db69a353f0c41d5d9cd2d48393a0eb1a`.
- Finance displays actual ingredient COGS totals grouped by currency, daily date/currency breakdown, posted/pending/not-assessed coverage, and order-level costing status.
- CSV export includes costing status, COGS amount/currency and pending reason. It never combines currencies.
- Backend dependency PR #65 is merged as `8259230645a23707ee691cf543a72cd06a04c7d9`. CI passed for the merged frontend/backend changes. Local browser verification against the Windows SQLite backend remains outstanding; no production deployment.

## Inventory and Purchasing completion pass — in progress (2026-12-30)
- The agreed Inventory scope is implemented across the backend and Manager UI: ingredient and location master data; supplier purchase packs and append-only price history; stock receiving with optional exact price-record linkage; transfers, waste and physical counts; append-only movement and valuation ledgers; moving weighted average per ingredient/location; EUR initial base currency with audited manual currency revaluation; versioned recipes with source locations; theoretical usage and recipe-cost estimates; completed-order stock issues and actual ingredient COGS; Finance reporting.
- Current code review found stale guidance that incorrectly said recipe cost/COGS were not calculated, frontend request payloads converting precise decimal quantity/price strings through JavaScript `Number`, and no Manager UI for the manual FX details required to value foreign-currency receipts. The completion branch corrects the guidance, preserves decimal strings for pack quantities/prices and stock operations, and adds required manual exchange-rate/date/source fields when a linked supplier price is in a currency different from the current valuation base. Numeric validation remains; the backend continues to enforce BigDecimal precision and business rules.
- Frontend hardening merged to `main` in PR #80 as `4519505b8781058d4b5e0608d3b7c19c9a1fe7fa`; Frontend CI run #194 passed on exact head `a319ff9f6ecfc98a4bfa03ddc4c1ce3ee9eb75be`. Local Windows SQLite/browser verification remains outstanding.
- Purchasing currently records supplier pack definitions, supplier price history and received deliveries. A formal purchase-order approval lifecycle and invoice-to-receipt matching are not currently implemented in the agreed Inventory product scope; do not imply they exist.
- Completion still requires a real Windows SQLite end-to-end pass: supplier/pack setup; priced and unpriced receipts; manual foreign-currency rate; opening valuation; weighted-average recalculation; waste; value-conserving transfers; count shortages/gains and evidence; recipe estimates; completed-order stock issue; pending-cost retry; COGS Finance drill-down and CSV export. Verify that migrations apply to a fresh database and an existing database without destructive changes.
- No production database migration, deployment or separate Tables preview-branch change.


## Cross-module optionality and progressive completeness — product requirement recorded (2026-12-30)

- Product decision: cafés must be able to use core sales, orders, kitchen, and tender workflows without enabling every optional module. Inventory/ingredient tracking, tax setup, expenses, labor, discounts/refunds, tips, and advanced accounting must not become hidden prerequisites for unrelated operations.
- Sales and recorded collections remain available when ingredient inventory or tax is not configured. Dependent cost/tax/profit metrics instead show explicit completeness states; missing data is never represented as numeric zero.
- The intended cost metric is **ingredient contribution = net sales − actual ingredient COGS**, only when the relevant cost coverage is complete. It must not be labeled net profit or “pure income”; other costs may still be missing.
- Partial recipe/valuation coverage must expose its denominator and known posted costs without presenting them as complete COGS or margin. Tax not configured means “Not configured/Not assessed”, not a zero tax rate.
- Later module activation must not silently rewrite historical records. Any historical enrichment requires evidence-backed, auditable action.
- This is a product/architecture requirement now documented in PRODUCT_GUIDE.md and ROADMAP.md. It is **not a claim that all existing APIs, dashboards, or reports already implement these states**. Implementation and regression tests must be checked as part of the Inventory completion pass and subsequent financial milestones.


## Optional inventory module — clear order costing status (2026-12-30)
- Completed order cards now display the backend's explanatory note when ingredient costing is `NOT_ASSESSED`, including when the café does not track inventory ingredients. Older records without a note retain a neutral historical fallback.
- Added a frontend structure regression test for the explanation. This keeps sales/order completion usable without requiring inventory setup and avoids presenting an unconfigured costing module as a failure.
- Frontend PR #81 merged to `main` as `0f19385a3011d960ce1b0bd3f4153f6e405e8c53`; exact-head CI run #52744359163 passed API-client/structure tests and the Vite production build. No database or separate Tables preview-branch changes.


## Inventory independence from Purchasing — implementation in progress (2026-12-30)

- Inventory workspace now loads ingredients, locations, stock balances/movements, recipes, usage analysis and valuation without requesting supplier or purchase-pack data.
- Replaced the supplier-pack-dependent receipt form with **Receive stock manually**. Staff can record an ingredient, location, base-unit quantity, reason and optional documented total value in the current inventory base currency.
- Removed supplier purchase-pack management and supplier price-coverage reporting from Inventory; these belong to the future optional Purchasing workspace.
- Unknown receipt cost is left unvalued; the UI does not invent a cost. Supplier-linked receipt APIs remain available for the later Purchasing integration.
- Frontend structure regression tests now assert Inventory does not require supplier or purchase-pack endpoints.
- Frontend PR is in progress. Do not mark Inventory complete until frontend/backend CI passes and the user completes local Windows SQLite testing. Future test sequence: Inventory alone now; after Purchasing exists, combined Inventory+Purchasing and Purchasing-only tests.


## Partial recipe costing and stock-shortage handling — implementation in progress

- Backend now issues each recipe-tracked ingredient independently, even when another sold menu item has no recipe snapshot.
- If available stock is below the recipe requirement, the sale issue consumes only the available quantity and leaves the ledger balance at zero; it never creates negative stock or records a cost for the shortage.
- Physical stock is still issued when its valuation is unvalued or out of sync; only the supported valued quantity contributes to COGS. The order is marked `PARTIALLY_COSTED` with an explanation.
- Fully recipe-covered, fully available and fully valued orders remain `POSTED`. Orders with no recipe tracking remain `NOT_ASSESSED`.
- Finance reporting distinguishes fully posted, partially costed, pending and not-assessed orders; currency totals include only recorded valued COGS.
- Backend PR #68 merged as `9db42ceef0fd64b596e2777f35eb65434b30aa0b`; Backend CI run #52764259054 passed.
- Frontend PR #86 merged as `f1260a86ac69af98ce751589e98adbbf7f35f91d`; Frontend CI run #52764174217 passed API-client/structure tests and the Vite production build.
- Local Windows SQLite verification remains required before considering this behavior complete.


## Inventory implementation handoff — 2026-12-31

The planned Inventory coding scope is implemented and merged across frontend and backend. Remaining work is local Windows SQLite/browser verification; no new Inventory feature is being held for that test pass.

- Frontend PR #82 removes supplier and purchase-pack dependencies from Inventory and adds supplier-independent manual receipts; CI passed.
- Frontend PR #83 fixes Inventory valuation detail navigation; CI passed.
- Frontend PR #85 clarifies recipe yield and ingredient quantity units, with gram/millilitre entry converted to canonical stock units; CI passed.
- Frontend PR #86 displays PARTIALLY_COSTED status, costing notes and COGS in order/Finance reporting, including CSV support; CI passed.
- Backend PR #67 provides supplier-independent manual receipts; backend PR #68 supports item-level partial recipe costing; backend PR #69 estimates shortage COGS at the pre-issue moving average without inventing stock movements or asset value. All are merged with CI passed.
- Existing merged work also covers ingredient/location master data, transfers, waste, counts/adjustments, moving weighted-average valuation, audit history, recipe source locations, theoretical usage/cost estimates and actual COGS reporting.
- Local Windows SQLite verification is pending. Do not mark Inventory user-verified until the user completes the agreed scenarios.
- Purchasing remains optional and is tested separately after that module exists.


- Frontend PR #88 merged to `main` as `372f0da2480a3b7fbcb824a1a4bcaf840cc70daa`; exact decimal-string recipe conversion replaces JavaScript floating-point g→kg and ml→L arithmetic. Frontend CI run #52920731962 passed API-client/structure tests and the Vite production build.
- Frontend PR #89 merged to `main` as `cef92af0af0b9de359d6c8403b5be28cbb562c18`; recipe ingredient quantities are validated as positive decimal strings before submission, rejecting zero, negative, malformed and exponent notation. Frontend CI run #52920955863 passed API-client/structure tests and the Vite production build.


## Purchasing — first frontend increment in progress
- Branch: feature/purchasing-purchase-orders; matching backend work is backend PR #71.
- Manager Finance now loads the Purchasing orders API and includes a Purchase Orders workspace alongside supplier/expense bookkeeping.
- UI supports supplier selection, free-description line entry, quantities/units/unit prices, draft create/edit, submit, and reasoned cancellation.
- Purchase order lines do not require Inventory APIs, ingredients, or purchase packs. Inventory continues to load and operate independently.
- Frontend CI passed on the initial PR head; backend CI is being corrected after a Java test-source compilation issue. Do not merge either PR until backend CI passes.
- Receiving, partial receiving, invoice matching and stock-ledger integration are subsequent increments.


## Purchasing delivery receiving — frontend increment in progress
- Branch: `feature/purchasing-delivery-receiving`; PR #95.
- Displays received and outstanding quantities for each submitted order line and derived receiving status.
- Adds partial/final delivery entry with received timestamp, delivery note/reference, notes and per-line delivered quantities.
- Adds immutable receiving-history view.
- Keeps the request key stable during an in-form retry so an interrupted request can be safely retried without duplicating a receipt.
- No Inventory endpoints are called; receipt-to-stock mapping remains a later optional increment.
- Frontend CI run #219 passed. Backend PR #72 must pass before this UI is merged.


## Purchasing delivery receiving — merged (2026-12-31)

- Backend PR #72 merged to `main` as `8b23d83c697d79560410ec90c39b89311a484c03`; backend CI run #292 passed.
- Frontend PR #95 merged to `main` as `c5198b2d7a207c0c7fffdaaebdd81b9b98e70a4b`; frontend CI run #220 passed.
- Submitted purchase orders now show received/outstanding quantities and derived receiving status. Managers can record partial/final delivery quantities, timestamp, delivery reference and notes, then inspect immutable receipt history.
- Receipt request keys and payload fingerprints make retries safe; over-receiving is rejected. Orders with any recorded delivery cannot be cancelled; returns/credits require a separate auditable workflow.
- Receiving intentionally does not yet create Inventory stock movements or update moving weighted-average valuation. Inventory mapping/stock integration remains a separate optional increment.

## Dedicated Purchasing workspace — implementation in progress

- Branch: `feature/purchasing-workspace-navigation`.
- Move Purchase Orders out of Finance into a dedicated Manager-only Purchasing navigation tab.
- The Purchasing tab loads the existing supplier directory and purchase-order/receiving records; no duplicate supplier data is created.
- Finance retains sales reporting, closeouts and expense bookkeeping. Inventory remains independent.
- Existing purchase orders and delivery-receiving workflows are reused; this is a navigation relocation, not a second purchasing system.
- CI and merge are pending. Local browser verification remains required.


## Purchasing-to-Inventory receiving integration — frontend in progress
- Frontend branch: `feature/purchasing-post-receipts-to-inventory` (PR #99).
- Purchasing order lines display their selected Inventory ingredient, supplier pack and stock location.
- Delivery history shows per-line Inventory posting status, posted base quantity, valuation amount/currency and reconciliation notes.
- The delivery form reads the configured Inventory base currency and requests documented rate/date/source for foreign-currency valuation.
- Managers can retry pending, failed or unvalued receipt posting/valuation without creating duplicate physical stock movements.
- Frontend CI run #52946576327 passed API client tests and production build. Backend PR #74 must pass exact-head CI and merge before this UI is merged.


## Supplier invoices — frontend implementation in progress
- Frontend PR #100 adds Supplier invoices inside Staff Workspace → Purchasing.
- Managers can create/edit invoice drafts against submitted purchase orders, enter supplier invoice number/date/due date, explicit tax amount and actual invoice line quantities/prices.
- Supplier and currency are inherited from the selected PO; tax is never estimated and no FX conversion is inferred.
- Invoice cards show server-calculated subtotal/total, per-line match status, invoiced/received quantities and discrepancy notes.
- Pending-receipt matches refresh when subsequent delivery records change.
- Frontend CI is being rerun after fixing structural assertions; backend PR #75 passed backend CI before documentation updates.


## Supplier payments and accounts payable — implemented; local verification pending
- Add a Manager-facing supplier payment form to the dedicated Purchasing workspace.
- Allow partial payment and allocation across multiple recorded invoices belonging to one supplier and one currency.
- Keep a payment request key stable across retries; show immutable payment history and allocations.
- Show invoice paid/outstanding balances and currency-separated accounts-payable aging, including invoices without due dates and supplier credit balances.
- Backend PR #77 is the required API dependency. No payment gateway or FX conversion is used.
- Frontend PR #102 passed exact-head CI and merged. Verify the workflow locally on Windows SQLite after backend PR #77 and frontend PR #102 are pulled.


## Supplier purchase history and performance — frontend implementation in progress
- Add searchable purchase history to Staff Workspace → Purchasing using the existing supplier directory.
- Show purchase-order lines, delivery receipt history, supplier invoices, credits and paid/outstanding balances together.
- Add supplier performance summaries for on-time deliveries, average lead time, invoice matching and currency-separated spend.
- Backend PR dependency is being developed in parallel; frontend CI and merge are pending.


## Purchasing actual receipt-cost capture — in review (2026-12-31)
- The delivery form now accepts an optional actual supplier unit cost for each received line, distinct from the Purchase Order's planned unit price.
- Delivery history displays the recorded actual unit cost. If cost is unknown, the physical receipt can still be recorded and Inventory remains unvalued; the retry panel can later capture the actual cost and documented FX evidence.
- Backend contract changes and both database migration tracks are on the matching backend feature branch. Frontend CI and local browser verification are pending.


## Finance — Discounts and refunds (implemented and merged)
- Manager-only order-level and item-level fixed/percentage discounts are available before completion, with required reasons and immutable audit history.
- Partial/full refunds are recorded for completed paid orders and cannot exceed the amount collected. Refunds do not automatically restore Inventory or reverse ingredient COGS.
- Finance reporting separates gross subtotal, discounts, net sales after discounts and refund activity.
- Backend PR #82 and frontend PR #108 merged; exact-head CI passed.

## Finance discount/refund retry protection (implemented and merged)
- Request UUIDs and persisted payload fingerprints make identical retries idempotent; changed-payload reuse is rejected.
- Backend PR #83 and frontend PR #109 merged; exact-head CI passed. Local Windows SQLite/browser verification remains deferred.

## Auditable discount reversals (implemented and merged)
- Managers can reverse an original order/item discount before completion with a required reason. The original remains immutable and a linked compensating audit entry records the reversal.
- Each original discount can be reversed once; reversal requests are idempotent.
- Backend PR #84 and frontend PR #110 merged; exact-head and post-merge workflows passed.
- Local Windows SQLite and browser end-to-end testing is intentionally deferred until the owner requests the local test phase.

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


## Accounting ledger workspace — frontend merged (2026-12-31)

- Backend Stage A ledger foundation is merged (backend PR #91, merge commit `670f05b11a5efe6de135c0a93eccfd204b9c5020`).
- Frontend branch adds the Manager-only ledger panel inside the existing Finance workspace, with chart-of-accounts management, manual balanced journals, posting, journal history and linked reversals.
- The UI uses the documented Manager-only accounting endpoints and keeps local test status outstanding.
- Frontend PR #118 merged to main as `8a2b377e58f59ea69cc571f4636e82a588f66a8c`; exact-head CI passed on `fb5408e4fc2d2e9c390914e1308ab26ae69a5a1e` (run 53005885318).
- Post-merge frontend workflow and GitHub Pages build/deployment passed on main commit `f1e158ecab1a8149c75e0a0953c7ca98944ed873` (run 53006002871). No browser/SQLite local testing is claimed.



## Accounting — Stage B frontend controls merged (2026-12-31)

- Backend Stage B opening balances and effective-dated account mappings are implemented in backend PR #93 and merged to main as `4f78694c8b21d4fae2eb14c237d7798693a8b79c`; exact-head CI passed before merge. Post-merge CI is pending.
- Frontend branch adds Manager forms for mapping versions and opening balance batches, plus current mapping/history and opening batch views.
- Opening balance UI requires evidence, explicit account balances, and an Equity offset if debits and credits differ. It warns when a currency already has an opening batch.
- Local Windows SQLite/browser testing remains deferred; frontend PR and CI are pending.



## Accounting — Stage C1 source posting monitor merged (2026-12-31)

- Added Manager source posting activity UI for the backend sales/tender/refund posting ledger.
- Displays POSTED/BLOCKED/EXCLUDED states, reasons, source references, linked journal IDs and append-only attempt history; Manager can retry blocked events.
- Backend PR #94 and frontend PR #120 are merged. Exact-head CI passed in both repositories; backend post-merge CI passed (run 53009924235) and frontend post-merge workflow passed (run 53010044703).
- Local Windows SQLite/browser verification remains deferred.



## Accounting — Stage C2a inventory COGS monitor merged (2026-12-31)

- [x] Extend the existing Manager-only Finance source-posting monitor to label `INVENTORY_COGS` separately from order sales and refunds.
- [x] Explain that the accounting journal uses actual valued stock issues only; estimated shortage costs are excluded from Inventory asset postings.
- [x] Keep Purchasing receipts, supplier payments and expenses clearly identified as later source integrations.
- [x] Frontend PR #121 merged as `6006c8d386792aa13e2bcf04ab20c6d6559cbaa6`; exact-head CI passed (run 53011604587) and post-merge frontend workflow passed (run 53011869349).
- [x] Backend PR #95 merged as `2b628f8f02c7b6ecdef6af91831b6f685ea116c3`; exact-head CI passed (run 53011817900). Backend post-merge CI is pending.
- [ ] Local Windows SQLite/browser verification remains deferred.


## Accounting — Inventory valuation posting (2027-01-01)

- Backend PR #100 is merged to `main` as `2cb5a24834312071ffb241158ba171b2db4a990f`; exact-head CI passed on commit `297ed64ce09e176a35dd5ac99c89fec396f04509` (run 53111204849). Post-merge backend CI is running.
- Valued receipts, waste and stock-count adjustments are offered to the accounting ledger; blocked events can be retried after mappings are configured.
- Actual Inventory COGS remains a separate posting path. Estimated shortage costs are excluded from Inventory Asset reductions, and transfers do not post GL journals.
- Frontend source-posting labels already support `INVENTORY_ADJUSTMENT`; the Accounting Ledger coverage note is being corrected to reflect the expanded scope.
- Local Windows SQLite/browser verification remains deferred by request.


## Accounting visual insights — in review (2027-01-01)

- Frontend PR #129 adds an accounting activity overview with posted/draft journal counts, active-account count, and monthly posted-journal debit charts separated by currency.
- Charts are explicitly limited to the loaded 90-day journal sample. They are not account balances, cash flow, or formal financial statements; draft journals are excluded and currencies are never combined.
- Exact-head frontend CI is pending. Local Windows/browser verification remains deferred.


## Accounting source-posting health visuals — in review (2027-01-01)

- Added a status summary for the latest source-posting events: posted, blocked, excluded and other, with a proportional status bar.
- The visualization is explicitly event-count based, not monetary value, and identifies that it summarizes only the latest rows returned by the API.
- Added a supplier-payment source label and updated source coverage copy. Frontend CI pending; local browser verification deferred.


## Accounting source-posting visibility update (2027-01-01)

- Updated the existing Accounting source-posting panel to name supplier invoices and expense bills/payments explicitly.
- The existing health summary, attempt history, journal links and Manager retry controls continue to serve all source event types; this is a focused label/help-text update, not a new Accounting page.
- Frontend PR #131 merged to `main` as `6f545a9da4ada97650ccef0037ed9564d4692228`; exact-head CI run #53128208284 and post-merge CI run #53128282833 passed. Local browser verification remains deferred.


## Accounting source-posting UI — supplier credit notes (2027-01-01)

- The existing Accounting activity panel now identifies supplier credit note source events by name.
- No new sidebar page or workflow was introduced; existing posting status, attempt history, journal references and Manager retry controls are reused.
- Frontend PR/CI pending. Local browser verification remains deferred.


## Accounting update — Supplier Payable reconciliation UI (implementation in progress, 2027-01-01)

- Added `AccountingPayableReconciliation` to the existing Manager Accounting Ledger panel; no new sidebar section is introduced.
- The panel calls the as-of backend endpoint and displays each currency separately, with posted supplier subledger, posted GL control balance, difference and status.
- Supplier-level balances and missing/BLOCKED source events are visible in separate tables. Pending events are explicitly excluded from posted subledger totals.
- Added responsive layout styling and an as-of date selector with manual refresh.
- Frontend PR pending. It depends on backend PR #108's endpoint contract. Export, persisted reconciliation history and local Windows SQLite/browser verification remain outstanding.


## Accounting update — supplier payable reconciliation history UI (implementation in progress, 2027-01-01)

- Added saved reconciliation history to the existing Accounting Ledger → Supplier Payable reconciliation panel; no new sidebar navigation item.
- Managers can save the currently loaded as-of result and browse the latest 100 stored snapshots. Each row shows the as-of date, capture time and authenticated actor.
- Selecting a history row loads the stored snapshot detail and labels it as a frozen historical result. It does not present the old result as a live recalculation.
- Existing live as-of date selection, refresh, supplier balances and pending-posting evidence remain available.
- Backend snapshot endpoints are being delivered in backend PR #109. Exact-head frontend CI, review and merge pending; CSV export and local Windows SQLite/browser testing remain outstanding.


## Accounting update — supplier payable reconciliation CSV export (implementation in progress, 2027-01-01)

- Added CSV export to the existing Supplier Payable reconciliation panel. It exports the currently displayed live result or selected frozen snapshot.
- CSV includes per-currency subledger/GL/difference rows, supplier-level balances, pending source-posting details, as-of date, snapshot capture metadata when applicable, and accounting-basis explanation.
- All currency values remain separate; no FX conversion or cross-currency aggregation is introduced.
- Exact-head frontend CI and review pending. Local Windows browser verification remains deferred.


## Accounting — Trial Balance presentation (frontend implementation in progress, 2027-01-01)

- Added a date-filtered Trial Balance panel to the existing Accounting Ledger workspace (no new sidebar item).
- Shows posted-ledger balances by account and currency, debit/credit totals, balance status and compact visual comparison bars. Currencies remain separate; the accounting-basis limitation is displayed alongside the report.
- Backend endpoint is being delivered separately; exact-head frontend CI and end-to-end API verification remain pending. Local Windows browser verification is deferred.



## Accounting — controlled Trial Balance merged (2027-01-01)

- Backend PR #112 merged to `main` as `cbc1d82f012ff70243013704fc1ebdea39d6b34f`; exact-head CI run #53143535747 passed and post-merge CI run #53144096964 is running.
- Frontend PR #137 merged to `main` as `ba45b1d0c1fbac86dbafe4597e1ec594597f4b7c`; exact-head frontend CI run #53143436645 passed and GitHub Pages deployment run #53144112166 is running.
- The existing Accounting Ledger now includes an as-of-date Trial Balance, per-currency account balances, debit/credit totals, visual comparison bars and report-basis limitations.
- Draft and future-effective journals are excluded; currencies remain separate without assumed FX conversion.
- Trial Balance CSV export is merged in frontend PR #138; exact-head CI and GitHub Pages deployment passed. Local Windows SQLite/browser verification remains deferred.


## Finance — expense tax treatment UI (implementation branch, 2027-01-01)

- Expense bill entry now requires an explicit RECOVERABLE or NON_RECOVERABLE choice when tax is greater than zero. Zero-tax bills use NONE.
- The form explains that tax recoverability is a manager-recorded classification based on the supplier document and applicable policy; the app does not determine legal treatment.
- Expense register shows the stored tax treatment and labels legacy tax-bearing records without a treatment.
- Backend PR #115 and frontend PR #140 are merged. Frontend exact-head CI run #53145079630 and GitHub Pages deployment run #53145235670 passed. Local browser verification remains deferred.



## Accounting — Trial Balance CSV and expense tax treatment UI merged (2027-01-01)

- Trial Balance CSV export merged in PR #138 as `1f182fb5fee7a2a8174df736c3232efb4e931c9c`; exact-head CI #53144229216 and Pages deployment #53144289475 passed.
- Expense tax treatment selector merged in PR #140 as `4f9bd3b09dbdd8346124289368b2da317823c01b`; exact-head CI #53145079630 and Pages deployment #53145235670 passed.
- Tax-bearing expense entry requires explicit recoverable/non-recoverable classification; zero-tax bills use NONE. No tax rate or recoverability is inferred.
- Local Windows SQLite/browser verification remains deferred.


## Purchasing — supplier invoice tax treatment (implementation branch, 2027-01-01)

- Supplier invoice entry now sends an explicit NONE/RECOVERABLE/NON_RECOVERABLE tax treatment when tax is present; the register displays the treatment.
- Credit-note entry displays the original invoice treatment and warns when a tax credit cannot be posted against a non-recoverable or unspecified treatment.
- Depends on backend PR for the matching API and accounting behavior. Frontend CI and merge pending; local browser verification remains deferred.
