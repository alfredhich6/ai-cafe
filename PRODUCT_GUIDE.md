# AI Café Product Guide

This is the product-level source of truth for **what each part of AI Café is for, who uses it, how it works with the other parts, and what “finished” means**.

- Use [ROADMAP.md](ROADMAP.md) for delivery order and planned work.
- Use [STATUS.md](STATUS.md) for implementation progress and verification.
- Use the backend [API documentation](https://github.com/alfredhich6/backend/blob/main/API.md) and technical policies for API contracts and implementation rules.

This guide describes the intended product. It does not claim that every capability is already implemented. Check the Status and Roadmap documents before treating a workflow as available.

## 1. Product mission

AI Café is an integrated café operations and management system. It should help a café serve customers, coordinate staff, control stock, understand its finances, and make informed operating decisions from consistent records.

The product connects the full operating cycle:

**Menu and settings → customer/staff order → kitchen preparation → handoff/completion → payment record → stock consumption and cost → management reporting.**

A manager should not need to reconcile unrelated screens manually to understand what happened. Each module has a clear responsibility and shares reliable records with the others.

## 2. Users and workspaces

### Customers
Customers use the public café experience to:
- Browse the published menu and item availability.
- Build an order and choose takeaway or an available dine-in table when customer ordering is enabled.
- Submit an order and view its receipt/status in the same browser or device.
- See the café's public profile information.

Customers do not access staff or manager tools. If customer ordering is disabled, the public menu may remain visible, but order submission is unavailable; staff can continue entering orders.

### Staff
Staff use the protected staff workspace to:
- Review and manage incoming orders within their permissions.
- Move orders through the service lifecycle.
- Prepare and update kitchen tickets.
- Manage table service where authorized.
- Record payment information as part of order completion according to the configured workflow.

The staff experience should be quick and suitable for café workstations, tablets, and phones. A remembered/trusted café terminal may simplify access, but staff APIs must remain protected and the backend remains responsible for authentication and authorization.

### Managers
Managers use protected management tools to:
- Oversee live operations.
- Configure the café and customer-order availability.
- Manage staff accounts and permissions.
- Maintain menu, inventory, suppliers, recipes, and stock controls.
- Review financial and operational reports.
- Approve sensitive corrections and inspect audit history.

The backend must enforce permissions. Hiding a button in the frontend is never an authorization control.

## 3. Product modules and their goals

### 3.1 Overview

**Purpose:** Give the manager a reliable, at-a-glance view of how the café is operating right now.

It should answer:
- How busy is the café?
- How many orders are new, active, completed, or cancelled?
- What sales value has been recorded for the selected business period?
- Which tables/seats are occupied?
- Which recent orders or operational issues need attention?

It owns the dashboard presentation, not separate copies of order, payment, or table facts. Metrics must come from the authoritative records in those modules and clearly state their period, currency, and meaning.

**Complete when:** live operational indicators are accurate, refresh safely, link to the underlying work, and distinguish sales value from money actually collected.

### 3.2 Orders

**Purpose:** Manage each customer request from submission through preparation, handoff, cancellation, and completion.

It should:
- Accept customer orders when customer ordering is enabled.
- Allow staff to enter counter, takeaway, and dine-in orders.
- Validate menu items, prices, quantities, options, and table assignment on the server.
- Show order contents, customer/order details, timestamps, channel, table, and current status.
- Support permitted status transitions, cancellation rules, and order search/filtering.
- Keep an understandable customer receipt/status reference.

Orders own the operational order record and its lifecycle. They do not themselves represent a payment gateway or prove that cash was collected. Tender records are separate financial facts linked to the order.

**Complete when:** an order can be reliably submitted, found, prepared, completed or cancelled, and traced by staff and customer without losing its history.

### 3.3 Kitchen

**Purpose:** Help the preparation team see what must be made next and update progress with minimal friction.

It should:
- Present active tickets in a clear queue, grouped by preparation stage.
- Show item names, quantities, modifiers/instructions when supported, order/table context, and elapsed waiting time.
- Make the next permitted action obvious and fast.
- Keep the display current without disruptive refreshes.
- Reflect order changes and cancellations from the shared order record.

Kitchen is an operational view of Orders, not a second independent order database.

**Complete when:** kitchen staff can identify priorities, prepare each ticket, update its stage, and have those changes reflected consistently in Orders and customer status.

### 3.4 Tables

**Purpose:** Show and control the café's seating so staff can assign dine-in orders and understand table availability.

It should:
- Support a manager-defined, variable number of tables and seating capacities.
- Present a flexible visual floor plan that can represent different café layouts, including indoor and outdoor areas.
- Show available, occupied, and reserved states.
- Link active dine-in orders to the correct table.
- Prevent invalid assignments and release a table only when no active order still uses it.

The floor plan is a flexible operational representation, not a fixed drawing of one real building.

**Complete when:** managers can maintain the table list/layout and staff can assign, monitor, and release tables consistently with order activity.

### 3.5 Team

**Purpose:** Let managers control who can use the staff workspace and what they are allowed to do.

It should:
- List staff accounts and their active state/role.
- Support authorized account creation, role changes, activation, and deactivation.
- Enforce safeguards such as protecting the last active Manager and preventing unsafe self-demotion/deactivation.
- Make account and permission changes traceable.
- Provide a foundation for future staff profiles, shifts, attendance, and labor reporting.

Team administration is not payroll. Scheduling, time clocks, and payroll are separate capabilities that require their own reliable records.

**Complete when:** managers can administer staff safely, the server enforces every permission, and sensitive changes have an audit trail.

### 3.6 Settings

**Purpose:** Store the café-wide configuration that other modules rely on.

It should provide controlled settings for:
- Public café identity and contact details.
- Customer ordering availability.
- Business timezone and business-day cutoff.
- Currency and the safe process for changing financial/valuation currency.
- Tax, service charge, tips, opening hours, and other operating rules as their policies are defined.
- Future payment, receipt, and operational preferences.

Settings must distinguish simple profile edits from changes that require controlled migration, revaluation, or audit. A setting must not be presented as configurable until the backend supports its consequences.

**Complete when:** supported settings persist, are validated and permission-protected, and all dependent modules use the same effective configuration.

### 3.7 Menu management

**Purpose:** Maintain the products customers can order and staff can sell.

It should:
- Manage categories, menu items, descriptions, prices, and availability.
- Publish the appropriate menu to the customer experience.
- Provide stable menu-item identity for orders, recipes, sales analysis, and cost reporting.
- Preserve historical order snapshots so later menu edits do not rewrite what a customer previously ordered.

Menu management owns the sellable catalogue. Inventory owns ingredient stock and recipes; the menu item links to those records but does not replace them.

**Complete when:** managers can maintain the live catalogue and historical orders and reports remain explainable after menu changes.

### 3.8 Inventory

**Purpose:** Act as the café's digital storeroom and stock accountant: know what ingredients and supplies exist, where they are, what they cost, and how they are being consumed.

It should:
- Maintain ingredients, units, conversions, stock locations, suppliers, and purchase-pack definitions.
- Record purchases/receipts, transfers, waste, physical counts, and controlled adjustments.
- Keep an auditable stock movement history and current on-hand balances.
- Link menu items to versioned recipes/BOMs with ingredient quantities, yields, and source locations.
- Calculate theoretical ingredient usage from sold items and compare it with stock counts and recorded waste.
- Value stock using the approved costing method. The current initial policy is **moving weighted average per ingredient and stock location**, with EUR as the initial base currency and a controlled, audited currency-change process.
- Calculate recipe cost estimates only when all required ingredient valuations are complete and synchronized.
- Deduct recipe ingredients when an eligible order is completed, using its immutable recipe snapshot and assigned stock locations.
- Report actual ingredient COGS, costing coverage, missing/pending costing, stock value, and waste without inventing missing costs.

Inventory is not a supplier invoice/accounting ledger, a recipe editor for customer-facing menu text, or a full profit calculator. A stock receipt with no reliable price remains unvalued; the system must not guess. Actual COGS is ingredient issue cost and does not include labor, packaging, tax, discounts, or overhead unless those are separately modeled.

**Complete when:** stock quantities reconcile to an auditable movement ledger; costs are evidence-backed; recipes and sale issues are traceable; and missing/incomplete valuation is visible rather than hidden.

### 3.9 Finance and Business Intelligence

**Purpose:** Explain the café's financial performance and cash position using traceable source records, not just attractive sales charts.

It should bring together:
- Gross sales, discounts, refunds, net sales, tax, tips, tender collections, and unpaid balances as separate concepts.
- Daily sales summaries, closeouts, cash expectations/counts, external card-terminal reconciliation, and variances.
- Expenses, supplier bills, due amounts, and payment records.
- Inventory COGS, recipe costs, waste, and contribution margin when the data is complete.
- Future labor cost, prime cost, budgets, forecasts, alerts, and accounting exports.
- Drill-down from every important total to the source orders, payments, stock events, expenses, or adjustments.

Finance must never label an order total as cash received. Profit and margin must not be shown as complete when required costs or allocations are missing. Financial corrections should be append-only or controlled reversals with actor, timestamp, reason, and links to the original record.

No online payment gateway is part of the current product direction. Card payments are processed on the café's external terminal; AI Café records the tender information only. It must never store card numbers, CVVs, PINs, or bank credentials.

Statutory accounting, tax filing, payroll compliance, and official financial statements require jurisdiction-specific configuration and professional review. Management reports do not replace certified accounting or advice.

**Complete when:** managers can reconcile sales to tenders and adjustments, inspect costs and expenses, and trust each reported figure's formula, currency, time basis, completeness, and source.

## 4. How the modules work together

1. **Settings** defines shared café rules such as timezone, currency, and customer-order availability.
2. **Menu management** publishes the products that can be sold.
3. **Inventory** links ingredients and recipes to menu items and maintains stock/cost records.
4. **Customer or staff** creates an **Order** using the menu and, for dine-in, an available **Table**.
5. **Kitchen** prepares the order and updates its progress through the shared order lifecycle.
6. Staff completes the order and records whether payment was received and the tender details. Completion is not automatically proof of collection.
7. Eligible completion uses the order's saved recipe snapshot to post ingredient stock issues and actual COGS atomically. If costing prerequisites are incomplete, the order can still complete while costing is clearly marked pending/not assessed; no partial ingredient deduction or invented cost is allowed.
8. **Overview** and **Finance** read the underlying operational and financial records to show the café's performance.

## 5. Shared product rules

### Optional modules and progressive completeness

**A café must be able to operate successfully without enabling or maintaining every module.** Modules are complementary, not hard prerequisites for unrelated workflows. A café may use Orders, Menu, and Payments without using ingredient inventory, supplier purchasing, tax configuration, expense tracking, labor tracking, or other advanced finance features.

Apply these rules across the product:

- **Core sales must stand alone.** A missing or unused Inventory, Tax, Expenses, Labor, or Accounting module must not prevent valid menu sales, order submission, kitchen work, order completion, or recording a tender. Optional-module failures must not take down unrelated workflows.
- **Inventory must stand alone from Purchasing.** A café can create ingredients and locations, record opening stock and manual stock receipts, adjust/count/transfer stock, record waste, define recipes, and track evidence-backed valuation without registering suppliers, purchase packs, purchase orders, or supplier invoices. Purchasing is an optional extension that can create supplier-linked receipts into the same Inventory ledger; it must not be a prerequisite for stock tracking.
- **Never turn missing data into zero.** “Not configured”, “not tracked”, “not assessed”, “pending”, “partially covered”, “unavailable”, and a genuine numeric zero are different states. Preserve those distinctions in APIs, calculations, charts, exports, and UI.
- **Show the information that is genuinely available.** For every period, sales reports should still show valid sales/order information and recorded collections even when ingredient costs, taxes, expenses, or labor are not configured. Reports must disclose which components are absent.
- **Separate sales from collections.** Sales value is derived from valid sales records under the configured sales definition. Money collected is derived only from recorded tender events. An order total or completed order is not proof of payment.
- **Separate contribution from profit.** When ingredient costing is fully covered, show **ingredient contribution** as net sales less actual ingredient COGS, with its period, currency, and coverage. This is not net profit: it excludes any other unmodeled costs such as labor, rent, utilities, packaging, fees, and taxes as applicable. Do not call it “pure income”, “net profit”, or complete profit.
- **Handle incomplete ingredient tracking honestly.** If Inventory is not configured or the café does not track ingredients, show sales and collections normally and label ingredient COGS/contribution as “Not tracked” or “Not configured”. Do not record zero COGS or claim 100% margin. If Inventory is configured but only some sold items have complete recipe and valuation data, show the measured coverage and known posted COGS separately; do not present a partial amount as total COGS or complete contribution.
- **Treat tax as optional configuration, not a sales prerequisite.** If tax rules are not configured, allow normal sales and tender recording while labeling tax calculations/reports “Not configured” or “Not assessed”. Never silently assume a zero rate, invent a jurisdictional rate, or claim tax compliance. Once configured, apply the effective tax rules to the appropriate transactions and preserve the tax basis/rate used for historical records.
- **Apply the same approach to every optional financial dimension.** Discounts/refunds, tips, expenses, supplier bills, labor, budgets, and accounting may be introduced independently. Missing inputs must make only the dependent metric incomplete; they must not erase or block unrelated sales, order, or tender facts.
- **Make report completeness visible.** Every KPI, chart, table, and export must state its period and currency and expose relevant data coverage/completeness. Use explicit states such as Complete, Partial, Not configured, Not tracked, Pending, and Unavailable. A dashboard may show sales while showing cost/profit cards as incomplete.
- **Keep calculations auditable.** Document each metric's formula, source records, inclusion rules, and coverage denominator. Never combine currencies without a recorded conversion. Corrections and later configuration must not silently rewrite historical transactions.
- **Do not backfill by assumption.** Enabling a module later affects new records according to its effective date. Historical records may be enriched only through explicit, evidence-backed, auditable adjustments or migrations; never infer past ingredient usage, tax, tenders, or expenses.

Examples:
- A café with no ingredient tracking can still see sales trends and recorded cash/card-terminal collections. Ingredient COGS and ingredient contribution are marked not tracked.
- A café tracking recipes and stock for only 8 of 10 sold menu items can see the 8-item measured cost and an explicit 80% recipe/cost coverage, but cannot be shown a complete total margin.
- A café without tax configuration can continue taking orders; the tax report states that tax is not configured rather than treating tax as zero.
- A café that records sales but does not enter expenses can see sales and ingredient contribution where supported, while operating profit remains incomplete.


- **One source of truth:** orders, payments, tables, stock movements, recipes, expenses, and financial events must be persisted in their owning backend domains.
- **No invented data:** never fill missing records, costs, tax rates, exchange rates, staff hours, or financial totals with mock or guessed values.
- **Clear data quality:** show loading, empty, unavailable, stale, error, incomplete, estimated, and actual states where relevant.
- **Server-side authority:** the backend validates input, permissions, state transitions, and calculations. Frontend controls are not security.
- **Auditability:** sensitive operational and financial changes retain who, when, what, and why. Posted history is corrected through controlled compensating records, not silent edits.
- **Money and quantities:** use decimal-safe arithmetic and explicit units/currencies. Never combine currencies without an explicit, recorded conversion.
- **Historical integrity:** orders preserve the menu/recipe facts needed to explain the transaction at the time it occurred.
- **Responsive workflows:** customer pages work well on phones; staff workflows work on workstations, tablets, and phones; management screens support detailed review.
- **Accessible feedback:** controls have clear labels, keyboard/focus behavior, readable states, and consistent styling.
- **No gateway or card credentials:** payments are processed outside the app; the app records collection facts only.

## 6. What “complete” means for a module

A module is not complete merely because a page or button exists. It is complete only when:
1. Its purpose and ownership boundaries are clear.
2. Its real backend data contract is implemented and documented.
3. Its main workflow works from start to finish.
4. Validation, permissions, and concurrency/integrity rules are enforced by the backend.
5. Loading, empty, error, unavailable, and incomplete-data states are understandable.
6. Important actions and corrections are auditable.
7. Tests cover normal, invalid, duplicate/retry, and failure cases appropriate to the workflow.
8. The responsive UI is usable and visually consistent.
9. Relevant migrations, backup/recovery, and deployment implications are documented.
10. Local end-to-end verification is completed before calling the workflow production-ready.

## 7. Current implementation and next steps

This document intentionally does not duplicate a changing checklist. Use:
- [ROADMAP.md](ROADMAP.md) for planned capabilities, priorities, and sequencing.
- [STATUS.md](STATUS.md) for what is merged, what is in progress, and what has passed CI.
- The backend repository's technical documents for database migrations, API contracts, security, and detailed costing/accounting policies.

A merged change or passing CI does not by itself mean the workflow has been verified on a real café installation. Production readiness requires the relevant local end-to-end checks, backup/recovery, security configuration, and an explicitly approved deployment.
