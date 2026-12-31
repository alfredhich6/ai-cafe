import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const app = await readFile(new URL('./App.jsx', import.meta.url), 'utf8');
const styles = await readFile(new URL('./styles.css', import.meta.url), 'utf8');
const valuation = await readFile(new URL('./InventoryValuation.jsx', import.meta.url), 'utf8');
const recipeCostEstimates = await readFile(new URL('./InventoryRecipeCostEstimates.jsx', import.meta.url), 'utf8');
const purchasing = await readFile(new URL('./PurchasingManagement.jsx', import.meta.url), 'utf8');
const supplierInvoices = await readFile(new URL('./SupplierInvoiceManagement.jsx', import.meta.url), 'utf8');
const supplierCreditNotes = await readFile(new URL('./SupplierCreditNoteManagement.jsx', import.meta.url), 'utf8');
const supplierPayments = await readFile(new URL('./SupplierPaymentManagement.jsx', import.meta.url), 'utf8');
const supplierHistory = await readFile(new URL('./SupplierHistoryPerformance.jsx', import.meta.url), 'utf8');
const taxSettingsPanel = await readFile(new URL('./TaxSettingsPanel.jsx', import.meta.url), 'utf8');
const accountingLedger = await readFile(new URL('./AccountingLedger.jsx', import.meta.url), 'utf8');
const accountingSourcePostings = await readFile(new URL('./AccountingSourcePostings.jsx', import.meta.url), 'utf8');
const inventoryUnits = await readFile(new URL('./inventory-units.js', import.meta.url), 'utf8');

test('provides skip links to the public and staff main landmarks', () => {
  assert.match(app, /href="#main-content">Skip to content/);
  assert.match(app, /href="#workspace-main">Skip to workspace/);
  assert.match(app, /id="main-content" tabIndex=\{-1\}/);
  assert.match(app, /id="workspace-main" tabIndex=\{-1\}/);
});

test('separates customer and staff landmarks with labelled navigation', () => {
  assert.equal((app.match(/<main\b/g) ?? []).length, 2);
  assert.match(app, /aria-label="Main navigation"/);
  assert.match(app, /aria-label="Staff workspace navigation"/);
});

test('keeps public section headings connected to their landmarks', () => {
  assert.match(app, /id="home" aria-labelledby="hero-title"/);
  assert.match(app, /id="hero-title"/);
  assert.match(app, /id="menu" aria-labelledby="menu-title"/);
  assert.match(app, /id="menu-title"/);
  assert.match(app, /id="about" aria-labelledby="about-title"/);
  assert.match(app, /id="about-title"/);
});

test('provides staff navigation for the café operational areas', () => {
  for (const section of ['overview', 'orders', 'kitchen', 'menu', 'tables', 'team', 'settings']) {
    assert.match(app, new RegExp(`'${section}'`));
  }
  assert.match(app, /aria-current=\{section === id \? 'page' : undefined\}/);
});

test('loads public menu data from the documented API endpoints', () => {
  assert.match(app, /apiRequest\('\/menu\/categories'/);
  assert.match(app, /apiRequest\('\/menu\/items'/);
  assert.match(app, /categoryId === category\.id/);
  assert.match(app, /There are no published menu items yet/);
});

test('connects staff order, kitchen, menu, team, and service views to documented endpoints', () => {
  assert.match(app, /apiRequest\('\/staff\/orders'/);
  assert.match(app, /apiRequest\('\/staff\/menu\/categories'/);
  assert.match(app, /apiRequest\('\/staff\/menu\/items'/);
  assert.match(app, /apiRequest\('\/staff\/users'/);
  assert.match(app, /apiRequest\('\/system\/profile'/);
  assert.match(app, /apiRequest\('\/staff\/settings'/);
  assert.match(app, /apiRequest\('\/staff\/dashboard'/);
});

test('uses session credentials and server-issued CSRF tokens for staff writes', () => {
  assert.match(app, /apiRequest\('\/security\/csrf', \{ credentials: 'include' \}\)/);
  assert.match(app, /\[csrf\.headerName\]: csrf\.token/);
  assert.match(app, /credentials: 'include'/);
  assert.match(app, /JSON\.stringify\(\{ status \}\)/);
});

test('requires a protected staff endpoint before showing overview, settings, or tables', () => {
  assert.match(app, /section === 'overview'\) load = apiRequest\('\/staff\/dashboard', options\)/);
  assert.match(app, /section === 'settings'\) load = Promise\.all\(/);
  assert.match(app, /apiRequest\('\/staff\/settings', options\)/);
  assert.match(app, /apiRequest\('\/staff\/settings', \{/);
  assert.match(app, /method: 'PUT', credentials: 'include'/);
  assert.match(app, /function CafeSettings\(/);
  assert.match(app, /PUBLIC CAFÉ PROFILE/);
  assert.match(app, /These details appear on the customer-facing café site/);
  assert.match(app, /section === 'tables'\) load = Promise\.all\(\[apiRequest\('\/staff\/tables', options\), apiRequest\('\/staff\/orders', options\)\]\)/);
  assert.match(app, /if \(!configured\) \{/);
});

test('connects floor management to the protected table service API', () => {
  assert.match(app, /apiRequest\('\/staff\/tables', options\)/);
  assert.match(app, /apiRequest\('\/staff\/orders', options\)/);
  assert.match(app, /apiRequest\('\/staff\/tables', \{/);
  assert.match(app, /'\/staff\/tables\/' \+ encodeURIComponent\(id\) \+ '\/status'/);
  assert.match(app, /function TableManagement\(\{ tables, orders, onCreate, onStatus, onAssign, busyId \}\)/);
  assert.match(app, /floor-plan-stage/);
  assert.match(app, /floor-plan-tables/);
  assert.match(app, /Dine-in service queue/);
  assert.match(app, /unassignedOrders/);
  assert.match(app, /onAssign\(order\.id, event\.target\.value\)/);
  assert.match(app, /apiRequest\('\/staff\/orders\/' \+ encodeURIComponent\(orderId\) \+ '\/table'/);
  assert.match(app, /JSON\.stringify\(\{ tableId \}\)/);
  assert.match(app, /AVAILABLE/);
  assert.match(app, /OCCUPIED/);
  assert.match(app, /RESERVED/);
  assert.doesNotMatch(app, /Table workflow is not available yet/);
});

test('table service refreshes its floor plan and assigned orders while visible', () => {
  assert.match(app, /if \(section !== 'tables'\) return undefined/);
  assert.match(app, /document\.visibilityState === 'visible'/);
  assert.match(app, /Updates every 15 seconds while this screen is open/);
});

test('table floor plan is responsive and communicates table service states', () => {
  assert.match(styles, /\.floor-plan-stage/);
  assert.match(styles, /\.floor-table-occupied/);
  assert.match(styles, /\.floor-table-reserved/);
  assert.match(styles, /@media\(max-width:620px\)\{\.table-summary/);
});

test('retains visible keyboard focus and reduced-motion support', () => {
  assert.match(styles, /:focus-visible\s*\{/);
  assert.match(styles, /\.skip-link:focus\s*\{/);
  assert.match(styles, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
});

test('defines narrow-screen layouts for public and staff interfaces', () => {
  assert.match(styles, /body\s*\{[^}]*min-width:\s*320px/);
  assert.match(styles, /@media\s*\(max-width:\s*720px\)/);
  assert.match(styles, /@media\s*\(max-width:\s*620px\)/);
  assert.match(styles, /@media\s*\(max-width:\s*380px\)/);
});


test('customer checkout submits only menu item identifiers and quantities', () => {
  assert.match(app, /apiRequest\('\/security\/csrf', \{ credentials: 'include' \}\)/);
  assert.match(app, /apiRequest\('\/orders'/);
  assert.match(app, /items: cart\.map\(line => \(\{ menuItemId: line\.menuItemId, quantity: line\.quantity \}\)\)/);
  assert.match(app, /orderType,/);
});

test('customer receipt can refresh status from the public receipt endpoint', () => {
  assert.match(app, /apiRequest\('\/orders\/' \+ encodeURIComponent\(receipt\.id\)\)/);
  assert.match(app, /Refresh order status/);
  assert.match(app, /Order reference/);
});


test('Manager menu controls use documented create, update, and availability endpoints', () => {
  assert.match(app, /apiRequest\('\/staff\/menu\/categories'/);
  assert.match(app, /apiRequest\('\/staff\/menu\/items'/);
  assert.match(app, /save\('\/staff\/menu\/categories', 'POST'/);
  assert.match(app, /save\('\/staff\/menu\/categories\/' \+ encodeURIComponent\(editingCategory\.id\), 'PUT'/);
  assert.match(app, /save\('\/staff\/menu\/items', 'POST'/);
  assert.match(app, /save\('\/staff\/menu\/items\/' \+ encodeURIComponent\(editingItem\.id\), 'PUT'/);
  assert.match(app, /'\/staff\/menu\/items\/' \+ encodeURIComponent\(item\.id\) \+ '\/availability'/);
  assert.match(app, /\[csrf\.headerName\]: csrf\.token/);
});


test('supports the one-time Manager setup flow using the documented backend contract', () => {
  assert.match(app, /apiRequest\('\/setup\/status'/);
  assert.match(app, /apiRequest\('\/setup\/manager'/);
  assert.match(app, /JSON\.stringify\(\{ username, password \}\)/);
  assert.match(app, /minLength=\{12\}/);
  assert.match(app, /loopback connection/);
  assert.match(app, /setupRequired/);
});

test('explains Manager password requirements and uses a non-loading disabled cursor', () => {
  assert.match(app, /Use a password between 12 and 72 characters/);
  assert.match(app, /Password needs/);
  assert.match(styles, /\.action-button:disabled,.quiet-button:disabled\{opacity:\.55;cursor:not-allowed\}/);
});


test('Manager Team screen creates accounts and updates role and active state', () => {
  assert.match(app, /save\('\/staff\/users', 'POST'/);
  assert.match(app, /'\/staff\/users\/' \+ encodeURIComponent\(user\.id\) \+ '\/active'/);
  assert.match(app, /'\/staff\/users\/' \+ encodeURIComponent\(user\.id\) \+ '\/role'/);
  assert.match(app, /\[csrf\.headerName\]: csrf\.token/);
  assert.match(app, /self-deactivation, self-demotion/);
});

test('normalizes invalid staff deep links to the overview route', () => {
  assert.ok(app.includes('const sectionIds = new Set(sections.map(([id]) => id));'));
  assert.ok(app.includes("return sectionIds.has(requested) ? requested : 'overview';"));
  assert.ok(app.includes('useState(sectionFromHash)'));
  assert.ok(app.includes('setSection(sectionFromHash())'));
});

test('keeps menu management safe before menu data is available', () => {
  assert.match(app, /function MenuManagement\(\{ data, onRefresh \}\) \{/);
  assert.match(app, /Array\.isArray\(data\?\.categories\) \? data\.categories : \[\]/);
  assert.match(app, /Array\.isArray\(data\?\.items\) \? data\.items : \[\]/);
  assert.match(app, /useState\(\{ loading: true, data: null, error: null \}\)/);
  assert.match(app, /categories: Array\.isArray\(categories\) \? categories : \[\]/);
  assert.match(app, /items: Array\.isArray\(items\) \? items : \[\]/);
});

test('renders a live operational overview with real order and table metrics', async () => {
  const dashboard = await readFile(new URL('./Dashboard.jsx', import.meta.url), 'utf8');
  assert.match(dashboard, /Completed order value today/);
  assert.match(dashboard, /Seat occupancy/);
  assert.match(dashboard, /Recent orders/);
  assert.match(dashboard, /Auto-refreshes every 30 seconds/);
  assert.match(app, /setInterval\(\(\) => setRefresh/);
});


test('explains why ingredient costing is not assessed when inventory tracking is not configured', () => {
  assert.match(app, /<strong>Ingredient costing not assessed<\/strong><span>\{order\.inventoryCostingNote \|\| 'Historical order or no costing result is available\.'\}<\/span>/);
});

test('Orders retain searchable management and capture payment inside Complete order', () => {
  assert.match(app, /function OrderList\(\{ orders, tables = \[\], onStatus, onComplete, onRetryCosting, canManageCosting = false, busyId/);
  assert.match(app, /Table \$\{tables\.find\(table => table\.id === order\.tableId\)\?\.label/);
  assert.match(app, /Table not assigned/);
  assert.match(app, /apiRequest\('\/staff\/tables'/);
  assert.match(app, /<OrderList orders=\{orders\} tables=\{orderTables\} onStatus=\{updateOrder\} onComplete=\{openOrderCompletion\}/);
  assert.doesNotMatch(app, /recordOrderPayment|\/staff\/orders\/\$\{encodeURIComponent\(id\)\}\/payment/);
  assert.match(app, /paymentStatus === 'PAID'/);
  assert.match(app, /External card terminal/);
  assert.match(app, /Payment is confirmed when the order is completed/);
  assert.match(app, /Outstanding balance/);
  assert.match(app, /Has the café received the payment/);
  assert.match(app, /Total collected \(order \+ tip\)/);
  assert.match(app, /Tip amount/);
  assert.match(app, /One full tender is recorded for the order total plus tip/);
  assert.match(app, /JSON\.stringify\(\{ status, \.\.\.\(payment \? \{ payment \} : \{\}\) \}\)/);
  assert.match(app, /Search orders/);
  assert.match(app, /Status<select value=\{filter\}/);
  assert.match(app, /orders-summary/);
  assert.match(app, /No orders match these filters/);
  assert.match(app, /Updated \$\{/);
  assert.match(app, /function KitchenDisplay\(\{ orders, onStatus, onComplete, busyId/);
  assert.match(app, /<KitchenDisplay orders=\{orders\} onStatus=\{updateOrder\} onComplete=\{openOrderCompletion\}/);
  for (const stage of ['RECEIVED', 'ACCEPTED', 'PREPARING', 'READY']) assert.ok(app.includes(`status: '${stage}'`));
  assert.match(app, /kitchen-ticket-items/);
  assert.match(app, /kitchen-ticket-time/);
  assert.match(app, /Complete order/);
  assert.match(app, /15 \* 60000/);
  assert.match(app, /Could not refresh tickets/);
});

test('Kitchen polls the live queue every 15 seconds only while the screen is visible', () => {
  assert.match(app, /if \(section !== 'kitchen'\) return undefined/);
  assert.match(app, /document\.visibilityState === 'visible'/);
  assert.match(app, /\}, 15000\)/);
  assert.match(app, /section === 'kitchen' \? <KitchenDisplay/);
});


test('Team workspace supports searchable role and active-state account filters', () => {
  assert.match(app, /function TeamManagement\(\{ users, terminals = \[\], onRefresh, onTerminalEnrolled, loading = false, refreshError = null \}\)/);
  assert.match(app, /const visibleUsers = useMemo/);
  assert.match(app, /Search team/);
  assert.match(app, /Everyone \(/);
  assert.match(app, /Active \(/);
  assert.match(app, /Inactive \(/);
  assert.match(app, /Managers \(/);
  assert.match(app, /Staff \(/);
  assert.match(app, /No matching accounts/);
  assert.match(app, /Could not refresh the team list/);
  assert.match(app, /loading=\{state\.loading\} refreshError=\{state\.refreshError\}/);
});

test('Team account creation validates credentials and retains protected role and activation actions', () => {
  assert.match(app, /pattern="\[A-Za-z0-9\._-\]\{3,32\}"/);
  assert.match(app, /minLength=\{12\} maxLength=\{72\}/);
  assert.match(app, /save\('\/staff\/users', 'POST'/);
  assert.match(app, /'\/staff\/users\/' \+ encodeURIComponent\(user\.id\) \+ '\/active'/);
  assert.match(app, /'\/staff\/users\/' \+ encodeURIComponent\(user\.id\) \+ '\/role'/);
  assert.match(styles, /\.team-account-summary/);
  assert.match(styles, /\.team-toolbar/);
});


test('supports Manager-authorized trusted workstations and silent terminal access', () => {
  assert.ok(app.includes("section === 'team') load = Promise.all(["));
  assert.ok(app.includes("apiRequest('/staff/terminals', options)"));
  assert.ok(app.includes('function TrustedTerminalManagement'));
  assert.ok(app.includes("apiRequest('/staff/terminals', {"));
  assert.ok(app.includes("apiRequest('/staff/terminals/current'"));
  assert.ok(app.includes("apiRequest('/staff/terminals/' + encodeURIComponent(terminalId)"));
  assert.ok(app.includes("apiRequest('/staff/terminals/logout'"));
  assert.ok(app.includes("apiRootRequest('/logout'"));
  assert.ok(app.includes('HttpOnly cookie'));
  assert.ok(app.includes('End staff session'));
  assert.ok(app.includes('onTerminalEnrolled={handleTerminalEnrolled}'));
  assert.ok(!app.toLowerCase().includes("localstorage.setitem('aicafe-terminal'"));
});


test('Manager Finance workspace reconciles only recorded sales and tenders', () => {
  assert.ok(app.includes("['finance', 'Finance', '¤']"));
  assert.ok(app.includes('function FinanceWorkspace'));
  assert.ok(app.includes("apiRequest('/staff/terminals/current', options)"));
  assert.ok(app.includes("staffIdentity?.role === 'MANAGER'"));
  assert.ok(app.includes("apiRequest('/staff/finance/daily-summary?'"));
  assert.ok(app.includes("apiRequest('/staff/finance/closeouts', options)"));
  assert.ok(app.includes("send('/staff/finance/closeouts/open'"));
  assert.ok(app.includes("'/staff/finance/closeouts/' + encodeURIComponent(summary.closeoutId) + '/close'"));
  assert.ok(app.includes('activityAfterCloseout'));
  assert.ok(app.includes('onTimeZoneChange={setFinanceTimeZone}'));
  assert.ok(app.includes('Business time zone (IANA)'));
  assert.ok(app.includes('onBlur={() => { const next = timeZoneDraft.trim();'));
  assert.ok(app.includes('External card-terminal batch total'));
  assert.ok(app.includes('Unpaid balance'));
  assert.ok(app.toLowerCase().includes('one café-wide cash session'));
  assert.match(styles, /\.finance-metric-grid/);
  assert.match(styles, /\.finance-closeout-form/);
});


test('Finance BI loads comparable date ranges and exports the same filtered source rows', () => {
  assert.ok(app.includes("apiRequest('/staff/finance/overview?' + currentQuery.toString(), options)"));
  assert.ok(app.includes("apiRequest('/staff/finance/overview?' + comparisonQuery.toString(), options)"));
  assert.ok(app.includes('comparisonFrom, comparisonTo'));
  assert.ok(app.includes('Net sales after discounts'));
  assert.ok(app.includes('Average order value'));
  assert.ok(app.includes('Daily sales trend'));
  assert.ok(app.includes('Tender mix'));
  assert.ok(app.includes('Completed order detail'));
  assert.ok(app.includes('Export filtered CSV'));
  assert.ok(app.includes('function exportCsv()'));
  assert.ok(app.includes('const filteredRows = orderRows.filter'));
  assert.ok(app.includes('const visibleRows = filteredRows.slice'));
  assert.ok(app.includes('selectedDay'));
  assert.ok(app.includes('selectedTender'));
  assert.ok(app.includes('Business date'));
  assert.match(styles, /\.finance-bi-kpis/);
  assert.match(styles, /\.finance-bi-chart-grid/);
  assert.match(styles, /\.finance-order-table/);
});


test('Finance BI loads comparable date ranges and exports the same filtered source rows', () => {
  assert.ok(app.includes("apiRequest('/staff/finance/overview?' + currentQuery.toString(), options)"));
  assert.ok(app.includes("apiRequest('/staff/finance/overview?' + comparisonQuery.toString(), options)"));
  assert.ok(app.includes('comparisonFrom, comparisonTo'));
  assert.ok(app.includes('Net sales after discounts'));
  assert.ok(app.includes('Average order value'));
  assert.ok(app.includes('Daily sales trend'));
  assert.ok(app.includes('Tender mix'));
  assert.ok(app.includes('Completed order detail'));
  assert.ok(app.includes('Export filtered CSV'));
  assert.ok(app.includes('function exportCsv()'));
  assert.ok(app.includes('const filteredRows = orderRows.filter'));
  assert.ok(app.includes('const visibleRows = filteredRows.slice'));
  assert.ok(app.includes('row.businessDate === selectedDay'));
  assert.ok(app.includes('selectedTender'));
  assert.ok(app.includes('comparison:'));
  assert.match(styles, /\.finance-bi-kpis/);
  assert.match(styles, /\.finance-bi-chart-grid/);
  assert.match(styles, /\.finance-order-table/);
});


test('Finance sales intelligence uses historical category, item and channel analytics', () => {
  assert.ok(app.includes("apiRequest('/staff/finance/sales-analysis?' + currentQuery.toString(), options)"));
  assert.ok(app.includes('salesAnalysis, summary, closeouts'));
  assert.ok(app.includes('Sales and menu intelligence'));
  assert.ok(app.includes('Sales by menu category'));
  assert.ok(app.includes('Top menu items'));
  assert.ok(app.includes('Sales by order channel'));
  assert.ok(app.includes('Unattributed (legacy orders)'));
  assert.ok(app.includes('quantitySold'));
  assert.match(styles, /\.finance-sales-grid/);
  assert.match(styles, /\.finance-ranked-track/);
});


test('Manager Finance loads and records supplier bills and append-only expense payments', () => {
  assert.ok(app.includes("apiRequest('/staff/finance/suppliers', options)"));
  assert.ok(app.includes("apiRequest('/staff/finance/expenses', options)"));
  assert.ok(app.includes('function ExpenseBookkeeping'));
  assert.ok(app.includes("submit('/staff/finance/suppliers'"));
  assert.ok(app.includes("submit('/staff/finance/expenses'"));
  assert.ok(app.includes("'/staff/finance/expenses/' + encodeURIComponent(expense.id) + '/payments'"));
  assert.ok(app.includes('Gross amount must equal net amount plus tax.'));
  assert.ok(app.includes('Outstanding'));
  assert.ok(app.includes('Payments are recorded as separate entries'));
  assert.ok(app.includes('Recurring is a classification only'));
  assert.ok(app.includes('Expense reporting is separate from ingredient contribution; no net-profit figure is calculated.'));
  assert.match(styles, /\.expense-entry-grid/);
  assert.match(styles, /\.expense-payment-form/);
  assert.match(styles, /\.expense-table/);
});


test('Manager Inventory works independently without Purchasing or supplier records', () => {
  assert.ok(app.includes("['inventory', 'Inventory', '▣']"));
  assert.ok(app.includes("!['finance', 'inventory', 'purchasing'].includes(id) || staffIdentity?.role === 'MANAGER'"));
  assert.ok(app.includes("apiRequest('/staff/inventory/ingredients', options)"));
  assert.ok(app.includes("apiRequest('/staff/inventory/locations', options)"));
  assert.ok(app.includes("apiRequest('/staff/inventory/balances', options)"));
  assert.ok(app.includes("apiRequest('/staff/inventory/movements', options)"));
  assert.ok(app.includes("apiRequest('/staff/menu/items', options)"));
  assert.ok(app.includes("apiRequest('/staff/inventory/recipes', options)"));
  assert.ok(app.includes("apiRequest('/staff/inventory/usage-analysis?'"));
  assert.ok(!app.includes("apiRequest('/staff/finance/suppliers', options), apiRequest('/staff/inventory/purchase-packs', options)"));
  assert.ok(!app.includes("apiRequest('/staff/inventory/purchase-packs/' + encodeURIComponent(pack.id) + '/prices'"));
  assert.ok(!app.includes('Supplier purchase packs'));
  assert.ok(!app.includes('Supplier price coverage'));
  assert.ok(app.includes('function InventoryManagement'));
  assert.ok(app.includes("save('/staff/inventory/ingredients', 'POST'"));
  assert.ok(app.includes("save('/staff/inventory/locations', 'POST'"));
  assert.ok(app.includes("'/staff/inventory/ingredients/' + encodeURIComponent(item.id) + '/active'"));
  assert.ok(app.includes("'/staff/inventory/locations/' + encodeURIComponent(item.id) + '/active'"));
  assert.ok(app.includes("save('/staff/inventory/manual-receipts', 'POST'"));
  assert.ok(app.includes('Receive stock manually'));
  assert.ok(app.includes('No supplier, purchase pack or purchase order is required.'));
  assert.ok(app.includes('totalValue: totalValue === null ? null : receiptForm.totalValue'));
  assert.ok(app.includes('Cost remains unvalued until reliable cost evidence is entered.'));
  assert.ok(app.includes("save('/staff/inventory/waste', 'POST'"));
  assert.ok(app.includes("save('/staff/inventory/transfers', 'POST'"));
  assert.ok(app.includes("save('/staff/inventory/counts', 'POST'"));
  assert.ok(app.includes('quantityBase: wasteForm.quantityBase'));
  assert.ok(app.includes('quantityBase: transferForm.quantityBase'));
  assert.ok(app.includes('countedQuantityBase: countForm.countedQuantityBase'));
  assert.ok(app.includes('function receiveStock(event)'));
  assert.ok(app.includes('function recordWaste(event)'));
  assert.ok(app.includes('function transferStock(event)'));
  assert.ok(app.includes('function recordStockCount(event)'));
  assert.ok(app.includes('Stock on hand'));
  assert.ok(app.includes('Movement history'));
  assert.ok(app.includes('crypto.randomUUID()'));
  assert.ok(app.includes('Inventory value and moving-average cost are shown only for synchronized, evidence-backed balances. Recipe costs are current theoretical estimates; actual ingredient COGS is posted from eligible completed-order stock issues.'));
  assert.ok(app.includes("apiRequest('/staff/inventory/valuation/settings', options)"));
  assert.ok(app.includes("apiRequest('/staff/inventory/valuation/balances', options)"));
  assert.ok(app.includes('<InventoryValuation settings={valuationSettings}'));
  assert.ok(app.includes("save('/staff/inventory/recipes', 'POST'"));
  assert.ok(app.includes('function createRecipe(event)'));
  assert.ok(app.includes('function addRecipeLine()'));
  assert.ok(app.includes('Recipes & bill of materials'));
  assert.ok(app.includes('Recipe yield (portions)'), 'recipe yield should describe the number of menu portions produced');
  assert.ok(app.includes('Ingredient quantity ({recipeEntryUnit(ingredient?.baseUnit)})'), 'recipe ingredient inputs should use small practical units');
  assert.ok(inventoryUnits.includes("case 'KG':\n    case 'G': return 'g'"), 'weight-based recipe quantities should be entered in grams');
  assert.ok(inventoryUnits.includes("case 'L':\n    case 'ML': return 'ml'"), 'volume-based recipe quantities should be entered in millilitres');
  assert.ok(app.includes('recipeQuantityToStockUnit(line.quantityRecipe, ingredient?.baseUnit)'), 'recipe quantities should be converted to the ingredient stock unit before saving');
  assert.ok(app.includes('!isPositiveDecimalQuantity(line.quantityRecipe)'), 'recipe quantities should be validated as exact positive decimals before saving');
  assert.ok(app.includes('18 g = 0.018 kg'), 'kilogram stock units should receive gram recipe quantities converted to kilograms');
  assert.ok(app.includes('250 ml = 0.25 L'), 'litre stock units should receive millilitre recipe quantities converted to litres');
  assert.ok(app.includes('Saved recipe versions'));
  assert.ok(app.includes('Theoretical usage & stock variance'));
  assert.ok(app.includes('recipeMappedUnits'));
  assert.ok(app.includes('unmappedMenuItemUnits'));
  assert.ok(app.includes('Recorded waste'));
  assert.ok(app.includes('Stock-count adjustments'));
  assert.ok(app.includes('not an actual stock deduction'));
  assert.ok(app.includes('Earlier versions remain in history'));
  assert.ok(app.includes('does not deduct stock, calculate theoretical usage'));
  assert.ok(app.includes("yieldUnit || 'EACH'"));
  assert.match(styles, /\.inventory-recipe-form/);
  assert.match(styles, /\.inventory-recipe-record/);
  assert.match(styles, /\.inventory-usage-columns/);
  assert.match(styles, /\.inventory-usage-warning/);
  assert.match(styles, /\.inventory-stock-grid/);
  assert.match(styles, /\.inventory-movement-row/);
});
 
test('Manager Inventory exposes real moving-weighted-average valuation and opening audit controls', () => {
  assert.ok(app.includes("apiRequest('/staff/inventory/valuation/settings', options)"));
  assert.ok(app.includes("apiRequest('/staff/inventory/valuation/balances', options)"));
  assert.ok(app.includes('<InventoryValuation settings={valuationSettings}'));
  assert.ok(valuation.includes("'/staff/inventory/valuation/events?'"));
  assert.ok(valuation.includes("'/staff/inventory/valuation/opening'"));
  assert.ok(valuation.includes("valuationStatus === 'UNVALUED'"));
  assert.ok(valuation.includes("valuationStatus === 'OUT_OF_SYNC'"));
  assert.ok(valuation.includes('crypto.randomUUID()'));
  assert.ok(valuation.includes('no estimated value is shown'));
  assert.match(styles, /\.inventory-valuation-summary/);
  assert.match(styles, /\.inventory-valuation-events/);
});

test('Manager Inventory exposes audited manual base-currency revaluation controls', () => {
  assert.ok(valuation.includes("'/staff/inventory/valuation/base-currency'"));
  assert.ok(valuation.includes("'/staff/inventory/valuation/currency-changes'"));
  assert.ok(valuation.includes('expectedCurrentCurrency: settings.baseCurrency'));
  assert.ok(valuation.includes('exchangeRateSource: currencyForm.exchangeRateSource.trim()'));
  assert.ok(valuation.includes('currencyConfirmed'));
  assert.ok(valuation.includes('BASE_CURRENCY_REVALUATION'));
  assert.ok(valuation.includes('Historical supplier invoices and prior valuation events keep their original currencies.'));
  assert.ok(valuation.includes('No exchange rate is fetched automatically.'));
  assert.match(styles, /\.inventory-currency-change-form/);
  assert.match(styles, /\.inventory-currency-history-row/);
});

test('Manager Inventory can value only the additional counted quantity using cost evidence', () => {
  assert.ok(valuation.includes("'/staff/inventory/valuation/evidence-adjustment'"));
  assert.ok(valuation.includes('expectedBaseCurrency: settings.baseCurrency'));
  assert.ok(valuation.includes('confirmedOnHandQuantity: String(selected.onHand)'));
  assert.ok(valuation.includes('selected.unvaluedQuantity'));
  assert.ok(valuation.includes('COUNT_GAIN_VALUATION'));
  assert.ok(valuation.includes('the existing inventory value and average cost are not rewritten'));
  assert.ok(valuation.includes('No FX rate is fetched automatically.'));
  assert.match(styles, /\.inventory-evidence-form/);
});

test('staff sign-in fallback renders only its own form and cannot reference inventory state', () => {
  const start = app.indexOf('function StaffLogin');
  const end = app.indexOf('function StaffOrderEntry', start);
  assert.ok(start >= 0 && end > start, 'StaffLogin component boundaries exist');
  const login = app.slice(start, end);
  assert.match(login, /className="login-panel"/);
  assert.match(login, /onLogin\(username, password\)/);
  assert.doesNotMatch(login, /purchasePacks|packForm|priceForms|createPurchasePack|recordPurchasePrice|ingredients|suppliers/);
  assert.doesNotMatch(login, /<form[^>]*>[\s\S]*<form/);
  assert.match(app, /const needsLogin = state\.error\?\.status === 401/);
  assert.match(app, /needsLogin \? setupState\.loading/);
  assert.match(app, /<StaffLogin onLogin=\{signIn\}/);
});


test('Manager inventory shows location-based recipe cost estimates without implying actual COGS or profit', () => {
  assert.match(app, /import InventoryRecipeCostEstimates from '\.\/InventoryRecipeCostEstimates\.jsx';/);
  assert.match(app, /<InventoryRecipeCostEstimates locations=\{locations\} menuItems=\{menuItems\} loading=\{loading\} \/>/);
  assert.match(recipeCostEstimates, /\/staff\/inventory\/valuation\/recipe-costs\?/);
  assert.match(recipeCostEstimates, /locationId: selectedLocationId/);
  assert.match(recipeCostEstimates, /COSTED_ESTIMATE/);
  assert.match(recipeCostEstimates, /INCOMPLETE_COST/);
  assert.match(recipeCostEstimates, /NO_RECIPE/);
  assert.match(recipeCostEstimates, /estimatedBatchCost/);
  assert.match(recipeCostEstimates, /estimatedCostPerMenuUnit/);
  assert.match(recipeCostEstimates, /Ingredient cost breakdown/);
  assert.match(recipeCostEstimates, /calculate COGS, margin or profit/);
  assert.match(recipeCostEstimates, /does not deduct stock/);
  assert.match(styles, /\.inventory-recipe-cost-card/);
  assert.match(styles, /\.inventory-recipe-cost-summary/);
});


test('new recipe versions assign a source stock location to each ingredient line', async () => {
  assert.match(app, /stockLocationId: ''/);
  assert.match(app, /line\.stockLocationId/);
  assert.match(app, /Source stock location/);
  assert.match(app, /stockLocationId: line\.stockLocationId/);
  assert.match(app, /line\.stockLocationName \|\| 'Not assigned \(legacy recipe\)'/);
  assert.match(recipeCostEstimates, /Fallback for unassigned legacy lines/);
  assert.match(recipeCostEstimates, /line\.stockLocationName \|\| 'Selected fallback location'/);
  assert.match(recipeCostEstimates, /at each recipe line's assigned stock location/);
});


test('shows fully and partially recorded ingredient COGS plus pending status on completed staff orders', () => {
  assert.match(app, /order\.inventoryCostingStatus === 'POSTED'/);
  assert.match(app, /Ingredient COGS recorded/);
  assert.match(app, /order\.inventoryCogsAmount/);
  assert.match(app, /order\.inventoryCogsCurrency/);
  assert.match(app, /order\.inventoryCostingStatus === 'PARTIALLY_COSTED'/);
  assert.match(app, /Ingredient costing partially recorded/);
  assert.match(app, /order\.inventoryCostingStatus === 'PENDING'/);
  assert.match(app, /Ingredient costing pending/);
  assert.doesNotMatch(app, /no partial stock deduction/);
  assert.match(app, /Historical order or no costing result is available/);
  assert.match(styles, /\.order-costing-posted/);
  assert.match(styles, /\.order-costing-pending/);
  assert.match(styles, /\.order-costing-partially_costed/);
});


test('Finance reports posted ingredient COGS separately by currency and exposes pending coverage', () => {
  assert.match(app, /Actual ingredient COGS/);
  assert.match(app, /cogsTotalsByCurrency/);
  assert.match(app, /dailyCogs/);
  assert.match(app, /cogsPostedOrderCount/);
  assert.match(app, /cogsPartiallyCostedOrderCount/);
  assert.match(app, /cogsPendingOrderCount/);
  assert.match(app, /cogsNotAssessedOrderCount/);
  assert.match(app, /No currency conversion/);
  assert.match(app, /inventoryCostingStatus/);
  assert.match(app, /Ingredient COGS/);
  assert.match(app, /COGS currency/);
  assert.match(app, /not labor, packaging/);
  assert.match(styles, /\.finance-cogs-coverage/);
});

test('Manager Purchasing manages purchase orders without making Inventory depend on Purchasing', () => {
  assert.ok(app.includes("apiRequest('/staff/purchasing/orders', options)"));
  assert.ok(app.includes('<PurchasingManagement suppliers={state.data?.suppliers} purchaseOrders={state.data?.purchaseOrders}'));
  assert.ok(purchasing.includes("'/staff/purchasing/orders'"));
  assert.ok(purchasing.includes("'/staff/purchasing/orders/' + encodeURIComponent(order.id) + '/submit'"));
  assert.ok(purchasing.includes("'/staff/purchasing/orders/' + encodeURIComponent(cancellingId) + '/cancel'"));
  assert.ok(purchasing.includes('Save draft changes'));
  assert.ok(purchasing.includes('Expected delivery'));
  assert.ok(purchasing.includes('Estimated order total'));
  assert.ok(purchasing.includes("apiRequest('/staff/inventory/purchase-packs'"));
  assert.ok(purchasing.includes("apiRequest('/staff/inventory/ingredients'"));
  assert.ok(purchasing.includes("request('/staff/inventory/purchase-packs', 'POST'"));
  assert.ok(purchasing.includes('Supplier purchase packs'));
  assert.ok(purchasing.includes('Create purchase pack'));
  assert.ok(purchasing.includes("apiRequest('/staff/inventory/locations'"));
  assert.ok(purchasing.includes('Purchase orders and delivery records continue to work without Inventory.'));
  assert.ok(purchasing.includes('Future deliveries will add the received quantity to the selected stock location.'));
  assert.ok(purchasing.includes("apiRequest('/staff/inventory/valuation/settings'"));
  assert.match(styles, /\.purchasing-form/);
  assert.match(styles, /\.purchasing-order-card/);
});


test('Purchasing supports partial/final delivery receipts and visible outstanding quantities without Inventory coupling', () => {
  assert.match(purchasing, /receivingStatus/);
  assert.match(purchasing, /outstandingQuantity/);
  assert.match(purchasing, /receivedQuantity/);
  assert.match(purchasing, /\/receipts/);
  assert.match(purchasing, /requestKey: receiveKey/);
  assert.match(purchasing, /Record delivery/);
  assert.match(purchasing, /Receiving history/);
  assert.match(purchasing, /Save delivery/);
  assert.match(purchasing, /Delivered quantity for/);
  assert.match(purchasing, /retry after a network interruption uses the same request key/);
  assert.match(purchasing, /exchangeRateToBase/);
  assert.match(purchasing, /Foreign-currency inventory valuation/);
  assert.match(purchasing, /inventoryPostingStatus/);
  assert.match(purchasing, /POSTED_UNVALUED/);
  assert.match(purchasing, /Retry Inventory posting \/ valuation/);
  assert.match(purchasing, /inventoryPostingNote/);
  assert.match(purchasing, /inventoryBaseValue/);
  assert.match(purchasing, /inventory-posting\/retry/);
  assert.match(styles, /\.purchasing-fx-fields/);
  assert.match(styles, /\.purchasing-inventory-status/);
  assert.match(purchasing, /\/staff\/inventory\/purchase-packs/);
  assert.match(purchasing, /\/staff\/inventory\/locations/);
  assert.match(purchasing, /Inventory link options are unavailable/);
  assert.match(styles, /\.purchasing-receive-form/);
  assert.match(styles, /\.purchasing-history/);
});


test('Purchasing records supplier invoices and matches ordered, received and invoiced quantities', () => {
  assert.ok(purchasing.includes("import SupplierInvoiceManagement from './SupplierInvoiceManagement.jsx'"));
  assert.match(purchasing, /<SupplierInvoiceManagement purchaseOrders=\{purchaseOrders\}/);
  assert.match(supplierInvoices, /\/staff\/purchasing\/invoices/);
  assert.match(supplierInvoices, /Create supplier invoice/);
  assert.match(supplierInvoices, /Record and match invoice/);
  assert.match(supplierInvoices, /taxAmount/);
  assert.match(supplierInvoices, /currentlyReceivedQuantity/);
  assert.match(supplierInvoices, /receivedQuantityAtRecord/);
  assert.match(supplierInvoices, /cumulativeInvoicedQuantity/);
  assert.match(supplierInvoices, /line\.matchStatus/);
  assert.match(supplierInvoices, /replaceAll\('_', ' '\)/);
  assert.match(supplierInvoices, /no exchange rate is inferred/);
  assert.doesNotMatch(supplierInvoices, /\/staff\/inventory\//);
  assert.match(styles, /\.purchasing-invoice-panel/);
  assert.match(styles, /\.purchasing-invoice-status-discrepancy/);
});

test('Purchasing records supplier credits against invoices without changing Inventory', () => {
  assert.ok(purchasing.includes("import SupplierCreditNoteManagement from './SupplierCreditNoteManagement.jsx'"));
  assert.match(purchasing, /<SupplierCreditNoteManagement purchaseOrders=\{purchaseOrders\}/);
  assert.match(supplierCreditNotes, /\/staff\/purchasing\/credit-notes/);
  assert.match(supplierCreditNotes, /\/staff\/purchasing\/invoices/);
  assert.match(supplierCreditNotes, /Create supplier credit note/);
  assert.match(supplierCreditNotes, /taxCreditAmount/);
  assert.match(supplierCreditNotes, /creditedQuantity/);
  assert.match(supplierCreditNotes, /creditAmount/);
  assert.match(supplierCreditNotes, /Record credit note/);
  assert.match(supplierCreditNotes, /does not change Inventory stock/);
  assert.doesNotMatch(supplierCreditNotes, /\/staff\/inventory\//);
  assert.match(supplierInvoices, /creditedAmount/);
  assert.match(supplierCreditNotes, /netPayableAmount/);
  assert.match(supplierInvoices, /outstandingAmount/);
  assert.match(styles, /\.purchasing-credit-panel/);
  assert.match(styles, /\.purchasing-credit-status-recorded/);
});

test('Purchasing records supplier payments and shows currency-separated accounts payable aging', () => {
  assert.ok(purchasing.includes("import SupplierPaymentManagement from './SupplierPaymentManagement.jsx'"));
  assert.match(purchasing, /<SupplierPaymentManagement purchaseOrders=\{purchaseOrders\}/);
  assert.match(supplierPayments, /\/staff\/purchasing\/payments/);
  assert.match(supplierPayments, /\/staff\/purchasing\/payables\?asOf=/);
  assert.match(supplierPayments, /Record supplier payment/);
  assert.match(supplierPayments, /Invoice allocations/);
  assert.match(supplierPayments, /BANK_TRANSFER/);
  assert.match(supplierPayments, /Accounts payable aging/);
  assert.match(supplierPayments, /No due date/);
  assert.match(supplierPayments, /Supplier credit/);
  assert.match(supplierPayments, /cannot mix suppliers or currencies/);
  assert.match(supplierInvoices, /invoice\.paidAmount/);
  assert.match(supplierInvoices, /invoice\.outstandingAmount/);
  assert.doesNotMatch(supplierPayments, /\/staff\/inventory\//);
  assert.match(styles, /\.purchasing-aging-grid/);
  assert.match(styles, /\.purchasing-payment-allocation/);
});

test('Purchasing provides searchable supplier history and performance reporting', () => {
  assert.ok(purchasing.includes("import SupplierHistoryPerformance from './SupplierHistoryPerformance.jsx'"));
  assert.match(purchasing, /<SupplierHistoryPerformance suppliers=\{suppliers\}/);
  assert.match(supplierHistory, /\/staff\/purchasing\/history/);
  assert.match(supplierHistory, /\/performance/);
  assert.match(supplierHistory, /Purchase history and supplier performance/);
  assert.match(supplierHistory, /On-time delivery rate/);
  assert.match(supplierHistory, /Average lead time/);
  assert.match(supplierHistory, /Invoice spend by currency/);
  assert.match(supplierHistory, /Delivery receipts/);
  assert.match(supplierHistory, /Supplier invoices/);
  assert.match(supplierHistory, /invoice\.credits/);
  assert.match(supplierHistory, /invoice\.payments/);
  assert.match(styles, /\.purchasing-performance-grid/);
  assert.match(styles, /\.purchasing-history-filters/);
});

test('Purchasing has its own Manager workspace and is no longer embedded in Finance', () => {
  assert.match(app, /\['purchasing', 'Purchasing'/);
  assert.match(app, /purchasing: \['SUPPLIER PROCUREMENT', 'Purchasing'/);
  assert.match(app, /else if \(section === 'purchasing'\) load = Promise\.all/);
  assert.match(app, /<PurchasingManagement suppliers=\{state\.data\?\.suppliers\} purchaseOrders=\{state\.data\?\.purchaseOrders\}/);
  assert.match(app, /!\['finance', 'inventory', 'purchasing'\]\.includes\(id\) \|\| staffIdentity\?\.role === 'MANAGER'/);
  const financeStart = app.indexOf('function FinanceWorkspace');
  const financeEnd = app.indexOf('function ExpenseBookkeeping', financeStart);
  const finance = app.slice(financeStart, financeEnd);
  assert.doesNotMatch(finance, /<PurchasingManagement/);
  assert.match(app, /apiRequest\('\/staff\/purchasing\/orders', options\)/);
});


test('configures optional café tax without assuming a statutory rate', () => {
  assert.match(app, /apiRequest\('\/staff\/finance\/tax-settings', options\)/);
  assert.match(app, /TaxSettingsPanel settings=\{data\?\.taxSettings\}/);
  assert.match(taxSettingsPanel, /configured, name: name\.trim\(\), rate: numericRate, pricingMode/);
  assert.match(taxSettingsPanel, /INCLUSIVE/);
  assert.match(taxSettingsPanel, /EXCLUSIVE/);
  assert.match(taxSettingsPanel, /configured 0% rate is recorded as assessed/);
});

test('records tips separately during the existing order completion action', () => {
  assert.match(app, /tipAmount: tip/);
  assert.match(app, /Total collected \(order \+ tip\)/);
  assert.match(app, /Tips collected/);
  assert.match(app, /Tax collected/);
  assert.match(app, /Tax refunded/);
  assert.match(app, /Tips refunded/);
});


test('does not present gross order totals as tax-excluded net sales when tax is unassessed', () => {
  assert.match(app, /overview\?\.taxAssessmentStatus === 'ASSESSED'/);
  assert.match(app, /Not assessed for \$\{overview\?\.taxNotAssessedOrderCount/);
  assert.match(app, /taxAssessmentStatus/);
  assert.match(app, /Unassessed days show gross order totals/);
  assert.match(app, /unavailable if any order has no tax assessment/i);
});


test('loads and displays currency-safe ingredient contribution reporting', () => {
  assert.match(app, /\/staff\/finance\/profitability/);
  assert.match(app, /Ingredient contribution/);
  assert.match(app, /fullyCostedOrderCoveragePercent/);
  assert.match(app, /COGS_CURRENCY_MISMATCH/);
  assert.match(app, /Contribution is not net profit/);
  assert.match(app, /COGS is never converted using an inferred exchange rate/);
});


test('integrates expense bills and payments into Finance without cross-currency or profit assumptions', () => {
  assert.match(app, /\/staff\/finance\/expense-report/);
  assert.match(app, /Expense report by currency/);
  assert.match(app, /Paid against these bills \(to date\)/);
  assert.match(app, /Payments in period/);
  assert.match(app, /Expense categories/);
  assert.match(app, /Payments by method/);
  assert.match(app, /Expense reporting is separate from ingredient contribution/);
  assert.match(app, /no net-profit figure is calculated/);
});


test('integrates the Manager-only accounting ledger into the existing Finance workspace', () => {
  assert.match(app, /import AccountingLedger from '\.\/AccountingLedger\.jsx'/);
  assert.match(app, /<AccountingLedger enabled=\{canManageAccounting\} onRefresh=\{onRefresh\} \/>/);
  assert.match(app, /canManageAccounting=\{staffIdentity\?\.role === 'MANAGER'\}/);
  assert.match(accountingLedger, /if \(!enabled\) return null/);
  assert.match(accountingLedger, /\/staff\/finance\/accounting\/accounts/);
  assert.match(accountingLedger, /\/staff\/finance\/accounting\/journals/);
});

test('accounting ledger supports balanced drafts, posting and linked immutable reversals', () => {
  assert.match(accountingLedger, /totals\.debit === totals\.credit/);
  assert.match(accountingLedger, /Create journal draft/);
  assert.match(accountingLedger, /Post journal/);
  assert.match(accountingLedger, /Reverse journal/);
  assert.match(accountingLedger, /requestId: journalRequestId/);
  assert.match(accountingLedger, /requestId: reverseRequestId/);
  assert.match(accountingLedger, /original entry remains unchanged/);
  assert.match(accountingLedger, /Posted entries are immutable/);
});

test('accounting ledger exposes loading, empty and error states and responsive layouts', () => {
  assert.match(accountingLedger, /Loading accounting records/);
  assert.match(accountingLedger, /No accounts have been created yet/);
  assert.match(accountingLedger, /No journals in this date range/);
  assert.match(accountingLedger, /role="alert"/);
  assert.match(styles, /\.accounting-ledger-grid/);
  assert.match(styles, /@media\(max-width:980px\)\{\.accounting-ledger-grid/);
  assert.match(styles, /@media\(max-width:560px\)\{\.accounting-form-grid/);
});

test('accounting journal amounts accept only non-negative decimal values with at most two places', () => {
  assert.ok(accountingLedger.includes('if (!/^\\d+(?:\\.\\d{1,2})?$/'));
  assert.match(accountingLedger, /amountCents\(line\.debit\)/);
  assert.match(accountingLedger, /amountCents\(line\.credit\)/);
});


test('accounting workspace supports effective-dated source mappings and audit history', () => {
  assert.match(accountingLedger, /\/staff\/finance\/accounting\/mapping-keys/);
  assert.match(accountingLedger, /\/staff\/finance\/accounting\/mappings\/current/);
  assert.match(accountingLedger, /\/staff\/finance\/accounting\/mappings'/);
  assert.match(accountingLedger, /effectiveFrom: mappingForm\.effectiveFrom/);
  assert.match(accountingLedger, /requestId: mappingRequestId/);
  assert.match(accountingLedger, /Mapping version history/);
  assert.match(accountingLedger, /Earlier versions remain in history/);
});

test('accounting workspace records one evidence-backed opening balance batch per currency', () => {
  assert.match(accountingLedger, /\/staff\/finance\/accounting\/opening-balances/);
  assert.match(accountingLedger, /requestId: openingRequestId/);
  assert.match(accountingLedger, /offsetAccountId: openingDifference === 0 \? null : openingForm\.offsetAccountId/);
  assert.match(accountingLedger, /openingCurrencyExists/);
  assert.match(accountingLedger, /active Equity account/);
  assert.match(accountingLedger, /Each currency can have one opening batch/);
  assert.match(accountingLedger, /Recorded opening batches/);
  assert.match(styles, /\.accounting-configuration-grid/);
  assert.match(styles, /\.accounting-opening-history/);
});


test('accounting source monitor distinguishes inventory valuation adjustments', () => {
  assert.match(accountingSourcePostings, /type === 'INVENTORY_ADJUSTMENT'\) return 'Inventory valuation'/);
  assert.match(accountingSourcePostings, /priced receipts, waste, count reductions and evidence-backed count gains/);
  assert.match(accountingSourcePostings, /base-currency revaluations are not auto-posted/);
});

test('accounting source monitor distinguishes inventory COGS from sales and refunds', () => {
  assert.match(accountingSourcePostings, /function sourceLabel\(type\)/);
  assert.match(accountingSourcePostings, /type === 'INVENTORY_COGS'\) return 'Inventory COGS'/);
  assert.match(accountingSourcePostings, /Estimated shortage costs are excluded from Inventory asset postings/);
  assert.match(accountingSourcePostings, /actual valued inventory issues/);
});

test('accounting workspace monitors automatic sales and refund postings with safe retries', () => {
  assert.match(accountingLedger, /import AccountingSourcePostings from '\.\/AccountingSourcePostings\.jsx'/);
  assert.match(accountingLedger, /<AccountingSourcePostings enabled=\{enabled\} \/>/);
  assert.match(accountingSourcePostings, /\/staff\/finance\/accounting\/source-postings/);
  assert.match(accountingSourcePostings, /source-postings\/.*\/attempts/);
  assert.match(accountingSourcePostings, /source-postings\/.*\/retry/);
  assert.match(accountingSourcePostings, /row\.status === 'BLOCKED'/);
  assert.match(accountingSourcePostings, /row\.status === 'POSTED'/);
  assert.match(accountingSourcePostings, /Repeated retries will not create another journal/);
  assert.match(accountingSourcePostings, /Loading source posting activity/);
  assert.match(accountingSourcePostings, /No source posting events have been recorded yet/);
  assert.match(styles, /\.accounting-source-postings/);
  assert.match(styles, /\.accounting-source-attempts/);
});
