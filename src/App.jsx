import Dashboard from './Dashboard.jsx';
import InventoryValuation from './InventoryValuation.jsx';
import InventoryRecipeCostEstimates from './InventoryRecipeCostEstimates.jsx';
import PurchasingManagement from './PurchasingManagement.jsx';
import TaxSettingsPanel from './TaxSettingsPanel.jsx';
import AccountingLedger from './AccountingLedger.jsx';
import { useEffect, useMemo, useState } from 'react';
import { ApiError, apiRequest, apiRootRequest, isApiConfigured } from './lib/api.js';
import { isPositiveDecimalQuantity, recipeEntryUnit, recipeQuantityToStockUnit } from './inventory-units.js';

const sections = [
  ['overview', 'Overview', '⌂'], ['finance', 'Finance', '¤'], ['purchasing', 'Purchasing', '▱'], ['inventory', 'Inventory', '▣'], ['orders', 'Orders', '▤'], ['kitchen', 'Kitchen', '♨'], 
  ['menu', 'Menu', '☷'], ['tables', 'Tables', '▦'], ['team', 'Team', '♙'], ['settings', 'Settings', '⚙'],
];
const copy = {
  overview: ['YOUR CAFÉ, AT A GLANCE', 'Good morning.', 'A live view of your café service.'],
  finance: ['MANAGER FINANCE', 'Finance overview & BI', 'Understand sales trends, collected tenders, outstanding balances and daily cash reconciliation.'],
  purchasing: ['SUPPLIER PROCUREMENT', 'Purchasing', 'Manage supplier orders, partial deliveries and receiving history independently of Inventory.'],
  inventory: ['STOCK CONTROL', 'Inventory management', 'Track ingredients, stock movements, recipes and evidence-backed moving-weighted-average valuation without requiring Purchasing.'],
  orders: ['FRONT OF HOUSE', 'Orders', 'Review incoming orders and follow their progress.'],
  kitchen: ['BACK OF HOUSE', 'Kitchen display', 'A live ticket board for the team preparing every order.'],
  menu: ['CATALOGUE', 'Menu management', 'Review the menu catalogue stored by your café service.'],
  tables: ['FLOOR MANAGEMENT', 'Tables', 'Manage seating, availability and table service in real time.'],
  team: ['PEOPLE', 'Team', 'Review staff accounts managed by the café service.'],
  settings: ['CAFÉ PROFILE', 'Settings', 'Manage the public details customers see about your café.'],
};
const nextStatus = { RECEIVED: 'ACCEPTED', ACCEPTED: 'PREPARING', PREPARING: 'READY', READY: 'COMPLETED' };
const statusLabel = { RECEIVED: 'New', ACCEPTED: 'Accepted', PREPARING: 'Preparing', READY: 'Ready', COMPLETED: 'Completed', CANCELLED: 'Cancelled' };

function money(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount.toFixed(2) : String(value ?? '—');
}
function messageFor(error) {
  if (error instanceof ApiError && error.status === 0) return 'The café API could not be reached. Check that the backend is running and the API URL is correct.';
  if (error?.status === 401) return 'Please sign in with your café staff account to access this area.';
  if (error?.status === 403) return 'Your account does not have permission to access this area.';
  return error?.body?.detail || error?.message || 'The café service returned an unexpected response.';
}
function localBusinessDate(timeZone) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const part = type => parts.find(item => item.type === type)?.value || '';
  return part('year') + '-' + part('month') + '-' + part('day');
}

function shiftIsoDate(value, days) {
  const date = new Date(value + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function inclusiveIsoDays(fromDate, toDate) {
  const start = new Date(fromDate + 'T00:00:00Z');
  const end = new Date(toDate + 'T00:00:00Z');
  return Math.round((end - start) / 86400000) + 1;
}

function ConnectionPill({ configured, online = false }) {
  const label = !configured ? 'Service not connected' : online ? 'API online' : 'API address set';
  return <span className={`status-pill ${online ? 'status-configured' : 'status-offline'}`}><i aria-hidden="true" />{label}</span>;
}
function PublicSite({ onStaff }) {
  const [menu, setMenu] = useState({ loading: true, categories: [], items: [], error: null });
  const [profile, setProfile] = useState(null);
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [orderType, setOrderType] = useState('TAKEAWAY');
  const [checkout, setCheckout] = useState({ busy: false, error: '' });
  const [receipt, setReceipt] = useState(() => { try { const id = window.localStorage.getItem('aicafe-active-order'); return id ? { id } : null; } catch { return null; } });
  const [receiptBusy, setReceiptBusy] = useState(false);
  const [tables, setTables] = useState([]);
  const [tableId, setTableId] = useState('');
  const [tablesLoading, setTablesLoading] = useState(true);
  const [tablesError, setTablesError] = useState('');
  const [tablesRefresh, setTablesRefresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    if (!isApiConfigured()) {
      setMenu({ loading: false, categories: [], items: [], error: new Error('The café API address has not been configured.') });
      return () => controller.abort();
    }
    Promise.all([
      apiRequest('/menu/categories', { signal: controller.signal }),
      apiRequest('/menu/items', { signal: controller.signal }),
    ]).then(([categories, items]) => setMenu({
      loading: false,
      categories: Array.isArray(categories) ? categories : [],
      items: Array.isArray(items) ? items : [],
      error: null,
    })).catch(error => {
      if (error?.name !== 'AbortError') setMenu({ loading: false, categories: [], items: [], error });
    });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    setTablesLoading(true);
    setTablesError('');
    if (!isApiConfigured()) {
      setTables([]);
      setTablesError('The café API address has not been configured.');
      setTablesLoading(false);
      return () => controller.abort();
    }
    apiRequest('/tables/available', { signal: controller.signal })
      .then(result => {
        if (controller.signal.aborted) return;
        if (!Array.isArray(result)) {
          setTables([]);
          setTablesError('The café service returned an unexpected table list. Please update and restart the backend.');
          return;
        }
        setTables(result);
      })
      .catch(error => {
        if (!controller.signal.aborted) {
          setTables([]);
          setTablesError(messageFor(error));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setTablesLoading(false);
      });
    return () => controller.abort();
  }, [tablesRefresh]);
  useEffect(() => {
    if (!isApiConfigured()) return undefined;
    const controller = new AbortController();
    apiRequest('/system/profile', { signal: controller.signal })
      .then(setProfile)
      .catch(() => { if (!controller.signal.aborted) setProfile(null); });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    if (!receipt?.id) return undefined;
    let active = true;
    const refreshOrder = async () => { try { const updated = await apiRequest('/orders/' + encodeURIComponent(receipt.id)); if (active) setReceipt(updated); } catch { /* retain last known status */ } };
    refreshOrder();
    if (receipt.status === 'COMPLETED' || receipt.status === 'CANCELLED') return () => { active = false; };
    const timer = window.setInterval(refreshOrder, 10000);
    return () => { active = false; window.clearInterval(timer); };
  }, [receipt?.id, receipt?.status]);
  const grouped = useMemo(() => menu.categories.map(category => ({
    ...category,
    items: menu.items.filter(item => item.categoryId === category.id),
  })).filter(category => category.items.length), [menu.categories, menu.items]);

  function addToCart(item) {
    setCart(current => {
      const existing = current.find(line => line.menuItemId === item.id);
      return existing
        ? current.map(line => line.menuItemId === item.id ? { ...line, quantity: line.quantity + 1 } : line)
        : [...current, { menuItemId: item.id, name: item.name, price: item.price, quantity: 1 }];
    });
    setCheckout({ busy: false, error: '' });
  }
  function changeQuantity(menuItemId, quantity) {
    setCart(current => quantity < 1
      ? current.filter(line => line.menuItemId !== menuItemId)
      : current.map(line => line.menuItemId === menuItemId ? { ...line, quantity: Math.min(quantity, 50) } : line));
  }
  async function placeOrder(event) {
    event.preventDefault();
    if (!cart.length || checkout.busy || (orderType === 'DINE_IN' && !tableId)) return;
    setCheckout({ busy: true, error: '' });
    try {
      const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
      const order = await apiRequest('/orders', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
        body: JSON.stringify({
          orderType,
          customerName: customerName.trim() || null,
          tableId: orderType === 'DINE_IN' ? tableId : null,
          items: cart.map(line => ({ menuItemId: line.menuItemId, quantity: line.quantity })),
        }),
      });
      setReceipt(order);
      try { window.localStorage.setItem('aicafe-active-order', order.id); } catch { /* in-page tracking remains active */ }
      setCart([]);
      setTableId('');
      setCustomerName('');
      setCheckout({ busy: false, error: '' });
    } catch (error) {
      setCheckout({ busy: false, error: messageFor(error) });
    }
  }
  async function refreshReceipt() {
    if (!receipt?.id || receiptBusy) return;
    setReceiptBusy(true);
    try {
      const updated = await apiRequest('/orders/' + encodeURIComponent(receipt.id));
      setReceipt(updated);
    } catch (error) {
      setCheckout(current => ({ ...current, error: messageFor(error) }));
    } finally {
      setReceiptBusy(false);
    }
  }

  return <div className="site-shell">
    <a className="skip-link" href="#main-content">Skip to content</a>
    <header className="site-header">
      <a className="brand" href="#home" aria-label="AI Café home"><span className="brand-symbol">a</span><span>{profile?.displayName || 'ai café'}</span></a>
      <nav className="main-nav" aria-label="Main navigation"><a href="#menu">Menu</a><a href="#about">Our café</a></nav>
      <button className="header-action" onClick={onStaff}>Staff workspace <span aria-hidden="true">↗</span></button>
    </header>
    <main id="main-content" tabIndex={-1}>
      <section className="hero" id="home" aria-labelledby="hero-title">
        <div className="hero-copy"><p className="eyebrow">GOOD FOOD. GOOD COMPANY.</p><h1 id="hero-title">Make room<br />for <em>something</em><br />lovely.</h1><p className="hero-description">A welcoming corner for slow mornings, good coffee and the little moments worth staying for.</p><a className="primary-link" href="#menu">See what’s on the menu <span aria-hidden="true">↓</span></a></div>
        <div className="hero-art" role="img" aria-label="Abstract warm-toned illustration of a coffee cup"><div className="sun-disc" /><div className="cup-shadow" /><div className="coffee-cup"><div className="coffee" /></div><div className="cup-handle" /><div className="steam steam-one" /><div className="steam steam-two" /><span className="art-caption">TAKE A MOMENT</span></div>
        <span className="hero-index">01 / A PLACE TO PAUSE</span>
      </section>
      <section className="menu-section" id="menu" aria-labelledby="menu-title">
        <div className="section-intro"><div><p className="eyebrow">FRESH FROM THE COUNTER</p><h2 id="menu-title">Today’s menu<span>.</span></h2></div><p className="section-aside">Made with care. Served with a smile.</p></div>
        {profile?.allowCustomerOrders === false && <p className="customer-order-disabled" role="status">Online ordering is temporarily turned off. Please ask a member of staff to place your order.</p>}
        {menu.loading ? <div className="menu-state" role="status"><p className="eyebrow">THE MENU</p><h2>Loading today’s menu…</h2></div>
          : menu.error ? <div className="menu-state" role="alert"><p className="eyebrow">MENU UNAVAILABLE</p><h2>We can’t reach the live menu right now.</h2><p className="menu-state-copy">{messageFor(menu.error)}</p></div>
          : menu.items.length === 0 ? <div className="menu-state"><div className="menu-state-icon" aria-hidden="true">✳</div><p className="eyebrow">THE MENU</p><h2>Our menu is being prepared.</h2><p className="menu-state-copy">There are no published menu items yet. Please check back soon.</p></div>
          : <div className="public-menu-list">{grouped.map(category => <section className="public-menu-category" key={category.id}><h3>{category.name}</h3>{category.items.map(item => <article className="public-menu-item" key={item.id}><div><h4>{item.name}</h4>{item.description && <p>{item.description}</p>}</div><div className="menu-item-purchase"><strong>{money(item.price)}</strong><button className="add-to-order" disabled={profile?.allowCustomerOrders === false} onClick={() => addToCart(item)}>Add</button></div></article>)}</section>)}</div>}
        {(cart.length > 0 || receipt) && <section className="customer-order-panel" aria-label="Your order">
          {receipt ? <div className="receipt-panel"><p className="eyebrow">ORDER RECEIVED</p><h2>Thank you for your order.</h2><p>Order reference <strong>{String(receipt.id).slice(0, 8)}</strong> · {statusLabel[receipt.status] || 'Checking status…'}</p><div className="customer-order-progress" role="status"><strong>{statusLabel[receipt.status] || 'Checking order status'}</strong><span>{receipt.status === 'RECEIVED' ? 'Your order has reached the café.' : receipt.status === 'ACCEPTED' ? 'The team has accepted your order.' : receipt.status === 'PREPARING' ? 'The kitchen is preparing your order.' : receipt.status === 'READY' ? 'Your order is ready for collection or handover.' : receipt.status === 'COMPLETED' ? 'Your order has been handed over. Thank you!' : receipt.status === 'CANCELLED' ? 'This order was cancelled.' : 'We are checking the latest update.'}</span></div><div className={`receipt-payment-state ${receipt.paymentStatus === 'PAID' ? 'is-paid' : 'is-unpaid'}`}><strong>{receipt.paymentStatus === 'PAID' ? 'Payment recorded' : 'Payment not yet recorded'}</strong><span>{receipt.paymentStatus === 'PAID' ? `${receipt.paymentMethod || 'Payment'} · ${money(receipt.paidAmount ?? receipt.total)}` : 'Please pay the café team when collecting or receiving your order.'}</span></div><div className="receipt-lines">{(receipt.items || []).map((line, index) => <div key={line.menuItemId + '-' + index}><span>{line.quantity} × {line.name}</span><strong>{money(Number(line.unitPrice) * line.quantity)}</strong></div>)}</div>{receipt.taxConfigured && <div className="receipt-tax-row"><span>{receipt.taxName || 'Tax'} ({receipt.taxRate}%)</span><strong>{money(receipt.taxAmount)}</strong></div>}
              {Number(receipt.tipAmount || 0) > 0 && <div className="receipt-tax-row"><span>Tip</span><strong>{money(receipt.tipAmount)}</strong></div>}
              <div className="receipt-total"><span>Total</span><strong>{money(receipt.total)}</strong></div><button className="quiet-button" onClick={refreshReceipt} disabled={receiptBusy}>{receiptBusy ? 'Refreshing…' : 'Refresh order status'}</button><button className="text-button" onClick={() => { setReceipt(null); try { window.localStorage.removeItem('aicafe-active-order'); } catch {} }}>Start another order</button></div>
            : <form className="checkout-form" onSubmit={placeOrder}><div className="checkout-heading"><div><p className="eyebrow">YOUR ORDER</p><h2>Ready when you are.</h2></div><span>{cart.reduce((sum, line) => sum + line.quantity, 0)} items</span></div>
              {cart.map(line => <div className="cart-line" key={line.menuItemId}><div><strong>{line.name}</strong><small>{money(line.price)} each</small></div><div className="quantity-control"><button type="button" aria-label={'Remove one ' + line.name} onClick={() => changeQuantity(line.menuItemId, line.quantity - 1)}>−</button><span>{line.quantity}</span><button type="button" aria-label={'Add one ' + line.name} onClick={() => changeQuantity(line.menuItemId, line.quantity + 1)}>+</button></div><strong>{money(Number(line.price) * line.quantity)}</strong></div>)}
              <div className="checkout-fields"><label>Order type<select value={orderType} onChange={event => { setOrderType(event.target.value); setTableId(''); }}><option value="TAKEAWAY">Takeaway</option><option value="DINE_IN">Dine in</option><option value="DELIVERY">Delivery</option></select></label><label>Name (optional)<input maxLength={100} value={customerName} onChange={event => setCustomerName(event.target.value)} placeholder="Your name" /></label>{orderType === 'DINE_IN' && <label className="checkout-table-field">Choose your table<select required value={tableId} onChange={event => setTableId(event.target.value)}><option value="">Select an available table…</option>{tables.map(table => <option value={table.id} key={table.id}>{table.label} · {table.seats} seats</option>)}</select>{tablesLoading && <small role="status">Loading available tables…</small>}{tablesError && <small className="table-load-error" role="alert">{tablesError} <button type="button" className="text-button" onClick={() => setTablesRefresh(value => value + 1)}>Retry</button></small>}{!tablesLoading && !tablesError && !tables.length && <small>No tables are currently marked AVAILABLE. Please check the Tables workspace or ask a member of staff.</small>}</label>}</div>
              <div className="checkout-total"><span>Order total</span><strong>{money(cart.reduce((sum, line) => sum + Number(line.price) * line.quantity, 0))}</strong></div>
              {checkout.error && <p className="inline-error" role="alert">{checkout.error}</p>}<button className="action-button" type="submit" disabled={checkout.busy || !cart.length || profile?.allowCustomerOrders === false || (orderType === 'DINE_IN' && (!tableId || !tables.length || tablesLoading || Boolean(tablesError)))}>{checkout.busy ? 'Placing order…' : 'Place order'}</button>
            </form>}
        </section>}
      </section>
      <section className="about-section" id="about" aria-labelledby="about-title"><p className="eyebrow" id="about-title">A LITTLE ABOUT US</p><p className="about-line">{profile?.tagline || 'The best part of the day is the part we share.'}</p>{(profile?.contactEmail || profile?.contactPhone || profile?.address) && <div className="public-contact-details">{profile.contactEmail && <a href={'mailto:' + profile.contactEmail}>{profile.contactEmail}</a>}{profile.contactPhone && <a href={'tel:' + profile.contactPhone}>{profile.contactPhone}</a>}{profile.address && <span>{profile.address}</span>}</div>}</section>
    </main>
    <footer className="site-footer"><a className="brand footer-brand" href="#home"><span className="brand-symbol">a</span><span>{profile?.displayName || 'ai café'}</span></a><span>{profile?.tagline || 'Good things happen around the table.'}</span><button className="footer-workspace-link" onClick={onStaff}>Staff workspace ↗</button></footer>
  </div>;
}

function StaffLogin({ onLogin, busy, error }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  return <form className="login-panel" onSubmit={event => { event.preventDefault(); onLogin(username, password); }}>
    <p className="eyebrow">STAFF SIGN IN</p><h2>Sign in to continue</h2>
    <label>Username<input autoComplete="username" value={username} onChange={event => setUsername(event.target.value)} required /></label>
    <label>Password<input type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} required /></label>
    {error && <p className="inline-error" role="alert">{error}</p>}
    <button className="action-button" type="submit" disabled={busy || !username || !password}>{busy ? 'Signing in…' : 'Sign in'}</button>
    <p className="login-note">Access is checked by the café server. A Manager can authorize this workstation so it reopens without repeated sign-in. Your role is never assigned by this page.</p>
  </form>;
}


function StaffOrderEntry({ onCreated }) {
  const [menu, setMenu] = useState([]);
  const [tables, setTables] = useState([]);
  const [cart, setCart] = useState([]);
  const [orderType, setOrderType] = useState('TAKEAWAY');
  const [tableId, setTableId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      apiRequest('/staff/menu/items', { credentials: 'include', signal: controller.signal }),
      apiRequest('/staff/tables', { credentials: 'include', signal: controller.signal }),
    ]).then(([items, tableList]) => {
      if (!controller.signal.aborted) {
        setMenu(Array.isArray(items) ? items.filter(item => item.available) : []);
        setTables(Array.isArray(tableList) ? tableList.filter(table => table.status !== 'RESERVED') : []);
      }
    }).catch(err => { if (!controller.signal.aborted) setError(messageFor(err)); });
    return () => controller.abort();
  }, []);
  function add(id) {
    const item = menu.find(entry => entry.id === id);
    if (!item) return;
    setCart(current => {
      const found = current.find(line => line.menuItemId === id);
      return found
        ? current.map(line => line.menuItemId === id ? { ...line, quantity: Math.min(50, line.quantity + 1) } : line)
        : [...current, { menuItemId: id, name: item.name, price: item.price, quantity: 1 }];
    });
  }
  async function submit(event) {
    event.preventDefault();
    if (!cart.length || busy || (orderType === 'DINE_IN' && !tableId)) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
      const order = await apiRequest('/orders', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
        body: JSON.stringify({
          orderType,
          tableId: orderType === 'DINE_IN' ? tableId : null,
          customerName: customerName.trim() || null,
          items: cart.map(line => ({ menuItemId: line.menuItemId, quantity: line.quantity })),
        }),
      });
      setCart([]); setCustomerName(''); setTableId('');
      setNotice('Order #' + String(order.id).slice(0, 8) + ' added to the shared café queue.');
      onCreated();
    } catch (err) { setError(messageFor(err)); }
    finally { setBusy(false); }
  }
  return <form className="staff-order-entry data-panel" onSubmit={submit}>
    <div className="panel-heading"><div><h2>Enter an order</h2><p className="table-panel-subtitle">Staff and Managers can always place orders for customers.</p></div><span>Counter service</span></div>
    <div className="staff-order-entry-grid">
      <label>Add menu item<select value="" onChange={event => add(event.target.value)}><option value="">Choose an available item…</option>{menu.map(item => <option value={item.id} key={item.id}>{item.name} · {money(item.price)}</option>)}</select></label>
      <label>Order type<select value={orderType} onChange={event => { setOrderType(event.target.value); setTableId(''); }}><option value="TAKEAWAY">Takeaway</option><option value="DINE_IN">Dine in</option><option value="DELIVERY">Delivery</option></select></label>
      <label>Customer name (optional)<input maxLength={100} value={customerName} onChange={event => setCustomerName(event.target.value)} placeholder="Customer name" /></label>
      {orderType === 'DINE_IN' && <label>Table<select required value={tableId} onChange={event => setTableId(event.target.value)}><option value="">Choose table…</option>{tables.map(table => <option value={table.id} key={table.id}>{table.label} · {table.seats} seats · {table.status.toLowerCase()}</option>)}</select></label>}
    </div>
    {cart.length > 0 && <div className="staff-order-cart">{cart.map(line => <div key={line.menuItemId}><span>{line.name}</span><div><button type="button" className="quiet-button" onClick={() => setCart(current => current.map(item => item.menuItemId === line.menuItemId ? { ...item, quantity: item.quantity - 1 } : item).filter(item => item.quantity > 0))}>−</button><strong>{line.quantity}</strong><button type="button" className="quiet-button" onClick={() => add(line.menuItemId)}>+</button></div><strong>{money(Number(line.price) * line.quantity)}</strong></div>)}</div>}
    {error && <p className="inline-error" role="alert">{error}</p>}
    {notice && <p className="notice-message" role="status">{notice}</p>}
    <div className="staff-order-entry-footer"><strong>Order total: {money(cart.reduce((sum, line) => sum + Number(line.price) * line.quantity, 0))}</strong><button className="action-button" disabled={busy || !cart.length || (orderType === 'DINE_IN' && !tableId)}>{busy ? 'Creating order…' : 'Create order'}</button></div>
  </form>;
}


function OrderFinancialActions({ order, onDiscount, onRefund, onReverseDiscount, canManage, busy }) {
  const [discountOpen, setDiscountOpen] = useState(false);
  const [refundOpen, setRefundOpen] = useState(false);
  const [reversalEntryId, setReversalEntryId] = useState(null);
  const [reversalReason, setReversalReason] = useState("");
  const [reversalRequestId, setReversalRequestId] = useState(null);
  const [method, setMethod] = useState("PERCENTAGE");
  const [value, setValue] = useState("10");
  const [itemId, setItemId] = useState("");
  const [reason, setReason] = useState("");
  const [refundAmount, setRefundAmount] = useState("");
  const [refundMethod, setRefundMethod] = useState("CASH");
  const [refundReason, setRefundReason] = useState("");
  const [discountRequestId, setDiscountRequestId] = useState(null);
  const [refundRequestId, setRefundRequestId] = useState(null);
  const active = ["RECEIVED", "ACCEPTED", "PREPARING", "READY"].includes(order.status);
  const remaining = Math.max(0, Number(order.paidAmount || 0) - Number(order.refundedAmount || 0));
  if (!canManage) return null;
  return <div className="order-financial-actions">
    {active && <button type="button" className="quiet-button" disabled={busy} onClick={() => { setDiscountOpen(!discountOpen); setRefundOpen(false); }}>Apply discount</button>}
    {order.status === "COMPLETED" && order.paymentStatus === "PAID" && remaining > 0 && <button type="button" className="quiet-button" disabled={busy} onClick={() => { setRefundOpen(!refundOpen); setDiscountOpen(false); setRefundAmount(remaining.toFixed(2)); }}>Record refund</button>}
    {discountOpen && <form className="order-adjustment-form" onSubmit={async event => { event.preventDefault(); const requestId = discountRequestId || crypto.randomUUID(); setDiscountRequestId(requestId); const ok = await onDiscount(order.id, { requestId, method, value: Number(value), itemId: itemId || null, reason }); if (ok) { setDiscountOpen(false); setDiscountRequestId(null); } }}>
      <strong>Discount</strong>
      <label>Apply to<select value={itemId} onChange={event => { setItemId(event.target.value); setDiscountRequestId(null); }}><option value="">Entire order</option>{(order.items || []).map(item => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
      <label>Type<select value={method} onChange={event => { setMethod(event.target.value); setDiscountRequestId(null); }}><option value="PERCENTAGE">Percentage</option><option value="FIXED">Fixed amount</option></select></label>
      <label>{method === "PERCENTAGE" ? "Percentage" : "Amount"}<input type="number" min="0.01" max={method === "PERCENTAGE" ? "100" : undefined} step="0.01" required value={value} onChange={event => { setValue(event.target.value); setDiscountRequestId(null); }} /></label>
      <label>Reason<input maxLength="500" required value={reason} onChange={event => { setReason(event.target.value); setDiscountRequestId(null); }} /></label>
      <button className="action-button" disabled={busy}>Save discount</button>
    </form>}
    {refundOpen && <form className="order-adjustment-form" onSubmit={async event => { event.preventDefault(); const requestId = refundRequestId || crypto.randomUUID(); setRefundRequestId(requestId); const ok = await onRefund(order.id, { requestId, amount: Number(refundAmount), method: refundMethod, reason: refundReason }); if (ok) { setRefundOpen(false); setRefundRequestId(null); } }}>
      <strong>Refund</strong><p>Collected {money(order.paidAmount)} · Refunded {money(order.refundedAmount || 0)} · Remaining {money(remaining)}</p>
      <label>Amount<input type="number" min="0.01" max={remaining.toFixed(2)} step="0.01" required value={refundAmount} onChange={event => { setRefundAmount(event.target.value); setRefundRequestId(null); }} /></label>
      <label>Method<select value={refundMethod} onChange={event => { setRefundMethod(event.target.value); setRefundRequestId(null); }}><option value="CASH">Cash</option><option value="CARD">Card terminal</option><option value="OTHER">Other</option></select></label>
      <label>Reason<input maxLength="500" required value={refundReason} onChange={event => { setRefundReason(event.target.value); setRefundRequestId(null); }} /></label>
      <button className="action-button" disabled={busy}>Record refund</button>
    </form>}
    {order.discounts?.map(entry => {
      const isReversal = entry.adjustmentType === "DISCOUNT_REVERSAL";
      const alreadyReversed = order.discounts.some(candidate => candidate.reversalOfId === entry.id);
      return <div className="order-adjustment-history" key={entry.id}>
        <p>{isReversal ? "Discount reversed +" : "Discount -"}{money(entry.appliedAmount)} ({money(entry.amountBefore)} → {money(entry.amountAfter)}) · {entry.reason} · {entry.recordedBy} · {new Date(entry.recordedAt).toLocaleString()}{entry.reversalOfId ? " · Reverses " + String(entry.reversalOfId).slice(0, 8) : ""}</p>
        {active && entry.adjustmentType === "DISCOUNT" && !alreadyReversed && <button type="button" className="quiet-button" disabled={busy} onClick={() => { setReversalEntryId(reversalEntryId === entry.id ? null : entry.id); setReversalReason(""); setReversalRequestId(null); }}>Reverse this discount</button>}
        {reversalEntryId === entry.id && <form className="order-adjustment-form" onSubmit={async event => { event.preventDefault(); const requestId = reversalRequestId || crypto.randomUUID(); setReversalRequestId(requestId); const ok = await onReverseDiscount(order.id, entry.id, { requestId, reason: reversalReason }); if (ok) { setReversalEntryId(null); setReversalReason(""); setReversalRequestId(null); } }}>
          <strong>Reverse discount</strong>
          <label>Reason<input maxLength="500" required value={reversalReason} onChange={event => { setReversalReason(event.target.value); setReversalRequestId(null); }} /></label>
          <button className="action-button" disabled={busy}>Confirm reversal</button>
        </form>}
      </div>;
    })}
    {order.refunds?.map(entry => <p key={entry.id}>Refund {money(entry.amount)} · {entry.method} · {entry.reason} · {entry.recordedBy} · {new Date(entry.recordedAt).toLocaleString()}</p>)}
  </div>;
}

function OrderList({ orders, tables = [], onStatus, onComplete, onRetryCosting, canManageCosting = false, busyId, onDiscount, onRefund, onReverseDiscount, canManageDiscounts = false, kitchen = false, onRefresh, loading = false, refreshError = null }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState(kitchen ? 'ACTIVE' : 'ALL');
  const activeStatuses = ['RECEIVED', 'ACCEPTED', 'PREPARING', 'READY'];
  const visible = useMemo(() => [...orders]
    .filter(order => filter === 'ALL' || (filter === 'ACTIVE' ? activeStatuses.includes(order.status) : order.status === filter))
    .filter(order => {
      const term = query.trim().toLowerCase();
      if (!term) return true;
      return [order.id, order.customerName, order.orderType, tables.find(table => table.id === order.tableId)?.label, ...(order.items || []).map(item => item.name)]
        .filter(Boolean).join(' ').toLowerCase().includes(term);
    })
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)), [orders, filter, query, tables]);
  const counts = useMemo(() => orders.reduce((result, order) => {
    result[order.status] = (result[order.status] || 0) + 1;
    return result;
  }, {}), [orders]);
  const options = kitchen
    ? [['ACTIVE', 'Active tickets'], ['RECEIVED', 'New'], ['ACCEPTED', 'Accepted'], ['PREPARING', 'Preparing'], ['READY', 'Ready'], ['COMPLETED', 'Completed']]
    : [['ALL', 'All orders'], ['RECEIVED', 'New'], ['ACCEPTED', 'Accepted'], ['PREPARING', 'Preparing'], ['READY', 'Ready'], ['COMPLETED', 'Completed'], ['CANCELLED', 'Cancelled']];
  return <div className="orders-workspace">
    <section className="orders-summary" aria-label="Order totals">
      <div><strong>{orders.length}</strong><span>Total orders</span></div>
      <div><strong>{Number(counts.RECEIVED || 0) + Number(counts.ACCEPTED || 0) + Number(counts.PREPARING || 0) + Number(counts.READY || 0)}</strong><span>In progress</span></div>
      <div><strong>{counts.READY || 0}</strong><span>Ready to hand over</span></div>
      <div><strong>{counts.COMPLETED || 0}</strong><span>Completed</span></div>
    </section>
    <div className="orders-toolbar">
      <label className="orders-search">Search orders<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Order ID, customer or item…" /></label>
      <label className="orders-filter">Status<select value={filter} onChange={event => setFilter(event.target.value)}>{options.map(([value, label]) => <option value={value} key={value}>{label}{value !== 'ALL' && value !== 'ACTIVE' ? ` (${counts[value] || 0})` : ''}</option>)}</select></label>
      <button className="quiet-button" onClick={onRefresh} disabled={loading}>{loading ? 'Refreshing…' : '↻ Refresh'}</button>
    </div>
    {refreshError && <p className="orders-refresh-error" role="status">Could not refresh orders. Showing the last successfully loaded list.</p>}
    {visible.length ? <div className="order-list">{visible.map(order => <article className="order-card" key={order.id}>
      <div className="order-card-heading"><div><strong>#{String(order.id).slice(0, 8)}</strong><span>{order.customerName || 'Guest'} · {order.orderType?.replace('_', ' ') || 'Order'}{order.orderType === 'DINE_IN' && (order.tableId ? ` · Table ${tables.find(table => table.id === order.tableId)?.label || String(order.tableId).slice(0, 8)}` : ' · Table not assigned')}</span></div><span className={`order-status status-${String(order.status).toLowerCase()}`}>{statusLabel[order.status] || order.status}</span></div>
      <ul className="order-lines">{(order.items || []).map((item, index) => <li key={`${item.menuItemId}-${index}`}><span>{item.quantity} × {item.name}{Number(item.discountTotal || 0) > 0 ? ' · discount -' + money(item.discountTotal) : ''}</span><span>{money(Number(item.unitPrice) * item.quantity - Number(item.discountTotal || 0))}</span></li>)}</ul>
      <div className="order-card-footer"><span>Placed {order.createdAt ? new Date(order.createdAt).toLocaleString() : 'time unavailable'}{order.updatedAt ? ` · Updated ${new Date(order.updatedAt).toLocaleString()}` : ''}</span><strong>Total {money(order.total)}</strong></div>
      {order.taxConfigured && <p className="order-tax-summary">{order.taxName || 'Tax'} · {money(order.taxAmount)} ({order.taxRate}% · {order.taxPricingMode === 'INCLUSIVE' ? 'included in menu prices' : 'added to menu prices'})</p>}
      {Number(order.tipAmount || 0) > 0 && <p className="order-tax-summary">Tip recorded separately · {money(order.tipAmount)}</p>}
      <div className="order-payment-row">
        {order.paymentStatus === 'PAID'
          ? <div className="order-payment-paid"><strong>Paid</strong><span>{order.paymentMethod || 'Payment recorded'} · {money(order.paidAmount ?? order.total)}{order.paidAt ? ` · ${new Date(order.paidAt).toLocaleString()}` : ''}</span></div>
          : order.status !== 'CANCELLED'
            ? <div className="order-payment-unpaid"><strong>Unpaid</strong><span>{order.status === 'COMPLETED' ? 'Outstanding balance — payment was not recorded at completion' : 'Payment is confirmed when the order is completed'}</span></div>
            : <div className="order-payment-unpaid"><strong>Unpaid</strong><span>Cancelled orders cannot be paid</span></div>}
      </div>
      {order.status === 'COMPLETED' && <div className={`order-costing-row order-costing-${String(order.inventoryCostingStatus || 'NOT_ASSESSED').toLowerCase()}`}>
        {order.inventoryCostingStatus === 'POSTED'
          ? <><strong>Ingredient COGS recorded</strong><span>{money(order.inventoryCogsAmount)} {order.inventoryCogsCurrency || ''} · all tracked recipe ingredients issued and costed</span></>
          : order.inventoryCostingStatus === 'PARTIALLY_COSTED'
            ? <><strong>Ingredient costing partially recorded</strong><span>{order.inventoryCostingNote || 'Some recipe ingredients were issued, but this order has incomplete ingredient or cost coverage.'}{order.inventoryCogsAmount != null ? ` · recorded COGS: ${money(order.inventoryCogsAmount)} ${order.inventoryCogsCurrency || ''}` : ''}</span></>
            : order.inventoryCostingStatus === 'PENDING'
              ? <><strong>Ingredient costing pending</strong><span>{order.inventoryCostingNote || 'Inventory costing needs review.'}</span></>
              : <><strong>Ingredient costing not assessed</strong><span>{order.inventoryCostingNote || 'Historical order or no costing result is available.'}</span></>}
      </div>}
      <div className="order-actions">{order.status === 'RECEIVED' || order.status === 'ACCEPTED' ? <button className="quiet-button danger-button" disabled={busyId === order.id} onClick={() => onStatus(order.id, 'CANCELLED')}>Cancel order</button> : null}
        {order.status === 'COMPLETED' && order.inventoryCostingStatus === 'PENDING' && order.inventoryCostingRetryable && canManageCosting && <button className="quiet-button" disabled={busyId === order.id} onClick={() => onRetryCosting(order.id)}>{busyId === order.id ? 'Retrying…' : 'Retry inventory costing'}</button>}
        {nextStatus[order.status] && <button className="action-button" disabled={busyId === order.id} onClick={() => nextStatus[order.status] === 'COMPLETED' ? onComplete(order) : onStatus(order.id, nextStatus[order.status])}>{busyId === order.id ? 'Updating…' : nextStatus[order.status] === 'COMPLETED' ? 'Complete order' : kitchen ? `Move to ${statusLabel[nextStatus[order.status]]}` : `Mark ${statusLabel[nextStatus[order.status]]}`}</button>}
      </div>
      {Number(order.discountTotal || 0) > 0 && <p className="order-discount-summary">Subtotal {money(order.subtotal)} · Discounts -{money(order.discountTotal)}</p>}
      <OrderFinancialActions order={order} onDiscount={onDiscount} onRefund={onRefund} onReverseDiscount={onReverseDiscount} canManage={canManageDiscounts && !kitchen} busy={busyId === order.id} />
    </article>)}</div> : <div className="workspace-empty"><div className="empty-mark">⌕</div><p className="eyebrow">{orders.length ? 'NO MATCHES' : 'LIVE ORDER QUEUE'}</p><h2>{orders.length ? 'No orders match these filters' : 'No orders yet'}</h2><p>{orders.length ? 'Try another search term or choose a different status.' : 'Customer orders will appear here as soon as they are submitted.'}</p>{orders.length > 0 && <button className="quiet-button" onClick={() => { setQuery(''); setFilter(kitchen ? 'ACTIVE' : 'ALL'); }}>Clear filters</button>}</div>}
  </div>;
}


function KitchenDisplay({ orders, onStatus, onComplete, busyId, onRefresh, loading = false, refreshError = null }) {
  const stages = [
    { status: 'RECEIVED', title: 'New', hint: 'Needs attention', action: 'ACCEPTED', actionLabel: 'Accept ticket' },
    { status: 'ACCEPTED', title: 'Accepted', hint: 'Ready to start', action: 'PREPARING', actionLabel: 'Start preparation' },
    { status: 'PREPARING', title: 'Preparing', hint: 'Being made now', action: 'READY', actionLabel: 'Mark ready' },
    { status: 'READY', title: 'Ready', hint: 'Awaiting handover', action: 'COMPLETED', actionLabel: 'Complete handover' },
  ];
  const activeOrders = orders.filter(order => stages.some(stage => stage.status === order.status));
  const counts = stages.reduce((result, stage) => {
    result[stage.status] = activeOrders.filter(order => order.status === stage.status).length;
    return result;
  }, {});
  const formatElapsed = createdAt => {
    const created = new Date(createdAt).getTime();
    if (!Number.isFinite(created)) return 'Time unavailable';
    const minutes = Math.max(0, Math.floor((Date.now() - created) / 60000));
    if (minutes < 1) return 'Just arrived';
    if (minutes < 60) return `${minutes} min waiting`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h ${minutes % 60}m waiting`;
  };
  return <div className="kitchen-workspace">
    <section className="kitchen-summary" aria-label="Kitchen workload">
      <div><strong>{activeOrders.length}</strong><span>Active tickets</span></div>
      <div><strong>{counts.RECEIVED}</strong><span>New</span></div>
      <div><strong>{counts.PREPARING}</strong><span>Preparing</span></div>
      <div><strong>{counts.READY}</strong><span>Ready for handover</span></div>
    </section>
    <div className="kitchen-toolbar">
      <div><p className="eyebrow">LIVE KITCHEN QUEUE</p><p>Tickets refresh automatically every 15 seconds while this screen is open.</p></div>
      <button className="quiet-button" onClick={onRefresh} disabled={loading}>{loading ? 'Refreshing…' : '↻ Refresh tickets'}</button>
    </div>
    {refreshError && <p className="orders-refresh-error" role="status">Could not refresh tickets. Showing the last successfully loaded queue.</p>}
    <div className="kitchen-board">
      {stages.map(stage => {
        const tickets = activeOrders
          .filter(order => order.status === stage.status)
          .sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
        return <section className={`kitchen-lane kitchen-lane-${stage.status.toLowerCase()}`} key={stage.status} aria-labelledby={`kitchen-${stage.status.toLowerCase()}-title`}>
          <header className="kitchen-lane-heading">
            <div><h2 id={`kitchen-${stage.status.toLowerCase()}-title`}>{stage.title}</h2><p>{stage.hint}</p></div>
            <strong>{tickets.length}</strong>
          </header>
          <div className="kitchen-ticket-list">
            {tickets.map(order => {
              const itemCount = (order.items || []).reduce((total, item) => total + Number(item.quantity || 0), 0);
              const elapsed = formatElapsed(order.createdAt);
              const placedAt = new Date(order.createdAt).getTime();
              const waiting = Number.isFinite(placedAt) && Date.now() - placedAt >= 15 * 60000;
              return <article className={`kitchen-ticket ${waiting ? 'kitchen-ticket-waiting' : ''}`} key={order.id}>
                <div className="kitchen-ticket-top"><strong>#{String(order.id).slice(0, 8)}</strong><span className="kitchen-ticket-type">{order.orderType?.replace('_', ' ') || 'Order'}</span></div>
                <div className="kitchen-ticket-meta"><strong>{order.customerName || 'Guest order'}</strong><span>{itemCount} item{itemCount === 1 ? '' : 's'}</span></div>
                <ul className="kitchen-ticket-items">{(order.items || []).map((item, index) => <li key={`${item.menuItemId}-${index}`}><strong>{item.quantity}×</strong><span>{item.name}</span></li>)}</ul>
                <div className="kitchen-ticket-time"><span>{order.createdAt ? new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Time unavailable'}</span><strong>{elapsed}</strong></div>
                <button className="action-button kitchen-ticket-action" disabled={busyId === order.id} onClick={() => stage.action === 'COMPLETED' ? onComplete(order) : onStatus(order.id, stage.action)}>{busyId === order.id ? 'Updating…' : stage.action === 'COMPLETED' ? 'Complete order' : stage.actionLabel}</button>
              </article>;
            })}
            {!tickets.length && <div className="kitchen-lane-empty">No {stage.title.toLowerCase()} tickets</div>}
          </div>
        </section>;
      })}
    </div>
    {!activeOrders.length && <p className="kitchen-completed-note">All clear — there are no active kitchen tickets. Completed and cancelled orders remain available in Orders.</p>}
  </div>;
}


function MenuManagement({ data, onRefresh }) {
  const categories = Array.isArray(data?.categories) ? data.categories : [];
  const items = Array.isArray(data?.items) ? data.items : [];
  const [categoryForm, setCategoryForm] = useState({ name: '', sortOrder: '0' });
  const [itemForm, setItemForm] = useState({ categoryId: categories?.find(category => category.active)?.id || '', name: '', description: '', price: '', available: true });
  const [editingCategory, setEditingCategory] = useState(null);
  const [editingItem, setEditingItem] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!itemForm.categoryId) {
      const firstActive = categories?.find(category => category.active);
      if (firstActive) setItemForm(current => ({ ...current, categoryId: firstActive.id }));
    }
  }, [categories, itemForm.categoryId]);

  async function save(path, method, payload) {
    setBusy(true);
    setError('');
    try {
      const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
      await apiRequest(path, {
        method, credentials: 'include',
        headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
        body: JSON.stringify(payload),
      });
      onRefresh();
      return true;
    } catch (requestError) {
      setError(messageFor(requestError));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function createCategory(event) {
    event.preventDefault();
    if (await save('/staff/menu/categories', 'POST', {
      name: categoryForm.name.trim(), sortOrder: Number(categoryForm.sortOrder), active: true,
    })) setCategoryForm({ name: '', sortOrder: String((categories?.length || 0) * 10) });
  }
  async function createItem(event) {
    event.preventDefault();
    if (await save('/staff/menu/items', 'POST', {
      categoryId: itemForm.categoryId, name: itemForm.name.trim(),
      description: itemForm.description.trim(), price: Number(itemForm.price), available: true,
    })) setItemForm({ categoryId: categories?.find(category => category.active)?.id || '', name: '', description: '', price: '', available: true });
  }
  async function updateCategory(event) {
    event.preventDefault();
    if (!editingCategory) return;
    if (await save('/staff/menu/categories/' + encodeURIComponent(editingCategory.id), 'PUT', {
      name: editingCategory.name.trim(), sortOrder: Number(editingCategory.sortOrder), active: editingCategory.active,
    })) setEditingCategory(null);
  }
  async function updateItem(event) {
    event.preventDefault();
    if (!editingItem) return;
    if (await save('/staff/menu/items/' + encodeURIComponent(editingItem.id), 'PUT', {
      categoryId: editingItem.categoryId, name: editingItem.name.trim(),
      description: editingItem.description.trim(), price: Number(editingItem.price), available: editingItem.available,
    })) setEditingItem(null);
  }
  async function toggleCategory(category) {
    await save('/staff/menu/categories/' + encodeURIComponent(category.id), 'PUT', {
      name: category.name, sortOrder: category.sortOrder, active: !category.active,
    });
  }
  async function toggleAvailability(item) {
    await save('/staff/menu/items/' + encodeURIComponent(item.id) + '/availability', 'PATCH', {
      available: !item.available,
    });
  }

  return <div className="menu-management">
    <div className="manager-forms">
      <form className="manager-form" onSubmit={createCategory}>
        <div className="panel-heading"><h2>New category</h2></div>
        <label>Category name<input required maxLength={80} value={categoryForm.name} onChange={event => setCategoryForm({ ...categoryForm, name: event.target.value })} /></label>
        <label>Sort order<input type="number" min="0" max="100000" value={categoryForm.sortOrder} onChange={event => setCategoryForm({ ...categoryForm, sortOrder: event.target.value })} /></label>
        <button className="action-button" disabled={busy || !categoryForm.name.trim()}>Create category</button>
      </form>
      <form className="manager-form" onSubmit={createItem}>
        <div className="panel-heading"><h2>New menu item</h2></div>
        <label>Category<select required value={itemForm.categoryId} onChange={event => setItemForm({ ...itemForm, categoryId: event.target.value })}><option value="">Choose category</option>{(categories || []).filter(category => category.active).map(category => <option value={category.id} key={category.id}>{category.name}</option>)}</select></label>
        <label>Item name<input required maxLength={120} value={itemForm.name} onChange={event => setItemForm({ ...itemForm, name: event.target.value })} /></label>
        <label>Description<input maxLength={1000} value={itemForm.description} onChange={event => setItemForm({ ...itemForm, description: event.target.value })} /></label>
        <label>Price<input required type="number" min="0" step="0.01" value={itemForm.price} onChange={event => setItemForm({ ...itemForm, price: event.target.value })} /></label>
        <button className="action-button" disabled={busy || !itemForm.categoryId || !itemForm.name.trim() || itemForm.price === ''}>Create menu item</button>
      </form>
    </div>
    {error && <p className="inline-error" role="alert">{error}</p>}
    <section className="data-panel">
      <div className="panel-heading"><h2>Categories</h2><span>{categories?.length || 0} categories</span></div>
      {(categories || []).map(category => <div className="manager-record" key={category.id}>
        {editingCategory?.id === category.id ? <form className="manager-edit-form" onSubmit={updateCategory}>
          <label>Name<input required maxLength={80} value={editingCategory.name} onChange={event => setEditingCategory({ ...editingCategory, name: event.target.value })} /></label>
          <label>Sort order<input type="number" min="0" max="100000" value={editingCategory.sortOrder} onChange={event => setEditingCategory({ ...editingCategory, sortOrder: event.target.value })} /></label>
          <label className="inline-check"><input type="checkbox" checked={editingCategory.active} onChange={event => setEditingCategory({ ...editingCategory, active: event.target.checked })} /> Active</label>
          <button className="action-button" disabled={busy}>Save</button><button type="button" className="quiet-button" onClick={() => setEditingCategory(null)}>Cancel</button>
        </form> : <><div><strong>{category.name}</strong><small>Sort {category.sortOrder} · {category.active ? 'Active' : 'Inactive'}</small></div><div className="manager-record-actions"><button className="quiet-button" disabled={busy} onClick={() => setEditingCategory({ ...category, sortOrder: String(category.sortOrder) })}>Edit</button><button className="quiet-button" disabled={busy} onClick={() => toggleCategory(category)}>{category.active ? 'Deactivate' : 'Activate'}</button></div></>}
      </div>)}
      {!categories?.length && <p className="panel-empty">Create a category before adding menu items.</p>}
    </section>
    <section className="data-panel">
      <div className="panel-heading"><h2>Menu items</h2><span>{items?.length || 0} items</span></div>
      {(items || []).map(item => <div className="manager-record manager-item-record" key={item.id}>
        {editingItem?.id === item.id ? <form className="manager-edit-form" onSubmit={updateItem}>
          <label>Category<select required value={editingItem.categoryId} onChange={event => setEditingItem({ ...editingItem, categoryId: event.target.value })}>{(categories || []).filter(category => category.active).map(category => <option value={category.id} key={category.id}>{category.name}</option>)}</select></label>
          <label>Name<input required maxLength={120} value={editingItem.name} onChange={event => setEditingItem({ ...editingItem, name: event.target.value })} /></label>
          <label>Description<input maxLength={1000} value={editingItem.description || ''} onChange={event => setEditingItem({ ...editingItem, description: event.target.value })} /></label>
          <label>Price<input required type="number" min="0" step="0.01" value={editingItem.price} onChange={event => setEditingItem({ ...editingItem, price: event.target.value })} /></label>
          <label className="inline-check"><input type="checkbox" checked={editingItem.available} onChange={event => setEditingItem({ ...editingItem, available: event.target.checked })} /> Available</label>
          <button className="action-button" disabled={busy}>Save</button><button type="button" className="quiet-button" onClick={() => setEditingItem(null)}>Cancel</button>
        </form> : <><div><strong>{item.name}</strong><small>{item.categoryName} · {item.available ? 'Available' : 'Unavailable'}</small></div><strong>{money(item.price)}</strong><div className="manager-record-actions"><button className="quiet-button" disabled={busy} onClick={() => setEditingItem({ ...item, price: String(item.price), description: item.description || '' })}>Edit</button><button className="quiet-button" disabled={busy} onClick={() => toggleAvailability(item)}>{item.available ? 'Mark unavailable' : 'Make available'}</button></div></>}
      </div>)}
      {!items?.length && <p className="panel-empty">No menu items have been created yet.</p>}
    </section>
  </div>;
}


function TableManagement({ tables, orders, onCreate, onStatus, onAssign, busyId }) {
  const [form, setForm] = useState({ label: '', seats: '2' });
  const activeStatuses = ['RECEIVED', 'ACCEPTED', 'PREPARING', 'READY'];
  const dineInOrders = orders.filter(order => order.orderType === 'DINE_IN' && activeStatuses.includes(order.status));
  const unassignedOrders = dineInOrders.filter(order => !order.tableId);
  const assignedTo = tableId => dineInOrders.filter(order => order.tableId === tableId);
  const tableChoices = tables.filter(table => table.status !== 'RESERVED');
  async function submit(event) {
    event.preventDefault();
    if (!form.label.trim()) return;
    if (await onCreate({ label: form.label.trim(), seats: Number(form.seats) })) {
      setForm({ label: '', seats: '2' });
    }
  }
  return <div className="table-workspace">
    <section className="table-summary" aria-label="Table service summary">
      <div><strong>{tables.length}</strong><span>Total tables</span></div>
      <div><strong>{tables.filter(table => table.status === 'AVAILABLE').length}</strong><span>Available</span></div>
      <div><strong>{tables.filter(table => table.status === 'OCCUPIED').length}</strong><span>Occupied</span></div>
      <div><strong>{unassignedOrders.length}</strong><span>Unassigned dine-in orders</span></div>
    </section>
    <div className="table-management-layout">
      <form className="manager-form table-create-form" onSubmit={submit}>
        <div className="panel-heading"><h2>Add a table</h2><span>Floor setup</span></div>
        <label>Table name<input required maxLength={40} value={form.label} onChange={event => setForm({ ...form, label: event.target.value })} placeholder="e.g. Window 1" /></label>
        <label>Seats<input required type="number" min="1" max="20" value={form.seats} onChange={event => setForm({ ...form, seats: event.target.value })} /></label>
        <button className="action-button" disabled={busyId === 'create' || !form.label.trim() || Number(form.seats) < 1 || Number(form.seats) > 20}>{busyId === 'create' ? 'Adding table…' : 'Add table'}</button>
      </form>
      <section className="data-panel table-legend-panel">
        <div className="panel-heading"><h2>Service key</h2><span>Live status</span></div>
        <div className="table-legend">
          <span><i className="table-dot table-dot-available" />Available</span>
          <span><i className="table-dot table-dot-occupied" />Occupied</span>
          <span><i className="table-dot table-dot-reserved" />Reserved</span>
        </div>
        <p className="login-note">Assign active dine-in orders to a table. Tables with active orders cannot be released until those orders are completed or unassigned.</p>
      </section>
    </div>
    <section className="data-panel floor-plan-panel">
      <div className="panel-heading"><div><h2>Floor plan</h2><p className="table-panel-subtitle">A live view of seating and service activity. Updates every 15 seconds while this screen is open.</p></div><span>{tables.length} tables · {tables.reduce((sum, table) => sum + Number(table.seats || 0), 0)} seats</span></div>
      <div className="floor-plan-stage">
        <div className="floor-plan-counter"><span>COUNTER</span><strong>ORDER & PICK-UP</strong></div>
        <div className="floor-plan-tables">
          {tables.map(table => {
            const tableOrders = assignedTo(table.id);
            return <article className={`floor-table floor-table-${String(table.status).toLowerCase()}`} key={table.id}>
              <div className="floor-table-top"><span className="table-number-mark" aria-hidden="true">✳</span><span className="order-status">{table.status}</span></div>
              <h3>{table.label}</h3>
              <p>{table.seats} seats</p>
              <div className="floor-table-orders">
                {tableOrders.length ? tableOrders.map(order => <div className="floor-table-order" key={order.id}><strong>#{String(order.id).slice(0, 8)}</strong><span>{order.customerName || 'Guest'} · {statusLabel[order.status] || order.status}</span></div>)
                  : <span className="floor-table-empty">{table.status === 'RESERVED' ? 'Reserved seating' : table.status === 'OCCUPIED' ? 'In service · no active order linked' : 'Ready for guests'}</span>}
              </div>
              <label className="floor-table-status">Table status<select aria-label={`Status for ${table.label}`} value={table.status} disabled={busyId === table.id} onChange={event => onStatus(table.id, event.target.value)}><option value="AVAILABLE">Available</option><option value="OCCUPIED">Occupied</option><option value="RESERVED">Reserved</option></select></label>
            </article>;
          })}
          {!tables.length && <div className="floor-plan-empty"><span aria-hidden="true">⌑</span><h3>Your floor is ready to set up.</h3><p>Add your first table to see the floor plan here.</p></div>}
        </div>
        <div className="floor-plan-entrance"><span>ENTRANCE</span><i /></div>
      </div>
    </section>
    <section className="data-panel table-service-panel">
      <div className="panel-heading"><div><h2>Dine-in service queue</h2><p className="table-panel-subtitle">Assign each incoming dine-in order to its seating.</p></div><span>{dineInOrders.length} active orders</span></div>
      {unassignedOrders.length ? <div className="table-order-queue">{unassignedOrders.map(order => <article className="table-queue-order" key={order.id}>
        <div><strong>#{String(order.id).slice(0, 8)} · {order.customerName || 'Guest'}</strong><small>{(order.items || []).reduce((sum, item) => sum + Number(item.quantity || 0), 0)} items · {statusLabel[order.status] || order.status}</small></div>
        <label>Assign table<select aria-label={`Assign order ${String(order.id).slice(0, 8)} to table`} value="" disabled={busyId === order.id || !tableChoices.length} onChange={event => onAssign(order.id, event.target.value)}><option value="">Choose a table…</option>{tableChoices.map(table => <option value={table.id} key={table.id}>{table.label} · {table.seats} seats · {table.status.toLowerCase()}</option>)}</select></label>
      </article>)}</div>
        : <p className="panel-empty">{dineInOrders.length ? 'All active dine-in orders are assigned to a table.' : 'No active dine-in orders. New dine-in orders will appear here.'}</p>}
      <p className="login-note">Takeaway and delivery orders are not shown in the table-service queue. Completed and cancelled orders are excluded.</p>
    </section>
  </div>;
}

function ManagerSetup({ onSetup, busy, error }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const mismatch = confirmPassword.length > 0 && password !== confirmPassword;
  return <form className="login-panel" onSubmit={event => { event.preventDefault(); onSetup(username, password); }}>
    <p className="eyebrow">FIRST-RUN SETUP</p><h2>Create the café Manager</h2>
    <p className="login-note">This one-time setup creates the first Manager account. Choose a username and a strong password; no default credentials are provided.</p>
    <label>Manager username<input autoComplete="username" minLength={3} maxLength={32} pattern="[A-Za-z0-9._-]{3,32}" value={username} onChange={event => setUsername(event.target.value)} required /></label>
    <label>Password<input type="password" autoComplete="new-password" minLength={12} maxLength={72} value={password} onChange={event => setPassword(event.target.value)} required /></label>
    <p className="login-note">Use a password between 12 and 72 characters. “admin” is valid as a username, but too short as a password.</p>
    <label>Confirm password<input type="password" autoComplete="new-password" minLength={12} maxLength={72} value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} required /></label>
    {password.length > 0 && password.length < 12 && <p className="inline-error">Password needs {12-password.length} more character{12-password.length===1?'':'s'}.</p>}
    {mismatch && <p className="inline-error">The passwords do not match.</p>}
    {error && <p className="inline-error" role="alert">{error}</p>}
    <button className="action-button" type="submit" disabled={busy || !username || password.length < 12 || password.length > 72 || password !== confirmPassword}>{busy ? 'Creating Manager…' : 'Create Manager account'}</button>
    <p className="login-note">For security, the backend accepts initial setup only from a loopback connection. For remote setup, use an SSH local port-forward.</p>
  </form>;
}


function TrustedTerminalManagement({ users, terminals, onRefresh, onAuthorized }) {
  const [label, setLabel] = useState('Front counter');
  const [assignedStaffUserId, setAssignedStaffUserId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmingId, setConfirmingId] = useState(null);
  const activeUsers = users.filter(user => user.active);
  useEffect(() => {
    if (!activeUsers.some(user => user.id === assignedStaffUserId)) setAssignedStaffUserId('');
  }, [users, assignedStaffUserId]);

  async function authorize(event) {
    event.preventDefault();
    if (!label.trim() || !assignedStaffUserId || busy) return;
    setBusy(true);
    setError('');
    try {
      const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
      await apiRequest('/staff/terminals', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
        body: JSON.stringify({ label: label.trim(), assignedStaffUserId }),
      });
      // Enrollment invalidates the Manager's old session. Fetch a fresh CSRF token
      // in the new session, then verify the identity supplied by the HttpOnly cookie.
      await apiRequest('/security/csrf', { credentials: 'include' });
      const current = await apiRequest('/staff/terminals/current', { credentials: 'include' });
      if (!current?.authorized) throw new Error('The café service did not confirm this workstation authorization.');
      onAuthorized(current.username);
    } catch (requestError) {
      setError(messageFor(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function revoke(terminalId) {
    setBusy(true);
    setError('');
    try {
      const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
      await apiRequest('/staff/terminals/' + encodeURIComponent(terminalId), {
        method: 'DELETE', credentials: 'include',
        headers: { [csrf.headerName]: csrf.token },
      });
      setConfirmingId(null);
      onRefresh();
    } catch (requestError) {
      setError(messageFor(requestError));
    } finally {
      setBusy(false);
    }
  }

  function terminalState(terminal) {
    if (terminal.revokedAt) return 'Revoked';
    if (new Date(terminal.expiresAt).getTime() <= Date.now()) return 'Expired';
    return 'Authorized';
  }

  return <section className="data-panel trusted-terminal-panel">
    <div className="panel-heading"><div><h2>Trusted workstations</h2><p className="table-panel-subtitle">Authorize a café device once, then reopen staff workspace without entering credentials each visit.</p></div><span>Manager only</span></div>
    <form className="trusted-terminal-form" onSubmit={authorize}>
      <label>Workstation label<input value={label} onChange={event => setLabel(event.target.value)} maxLength={80} required placeholder="Front counter" /></label>
      <label>Assign this workstation to<select value={assignedStaffUserId} onChange={event => setAssignedStaffUserId(event.target.value)} required>
        <option value="">Choose an active staff account…</option>
        {activeUsers.map(user => <option value={user.id} key={user.id}>{user.username} · {user.role}</option>)}
      </select></label>
      <button className="action-button" type="submit" disabled={busy || !label.trim() || !assignedStaffUserId}>{busy ? 'Authorizing…' : 'Authorize this workstation'}</button>
    </form>
    <p className="login-note">Each workstation is assigned to one named account for auditability. Access expires after 30 days. Revocation or account deactivation blocks the next staff API request. The credential is held in an HttpOnly cookie and is never exposed to page JavaScript.</p>
    {error && <p className="inline-error" role="alert">{error}</p>}
    <div className="trusted-terminal-list" aria-label="Authorized workstations">
      <div className="trusted-terminal-list-heading"><strong>Workstations</strong><span>{terminals.length} records</span></div>
      {terminals.map(terminal => {
        const status = terminalState(terminal);
        return <article className="trusted-terminal-record" key={terminal.id}>
          <div className="trusted-terminal-identity"><strong>{terminal.label}</strong><span>{terminal.assignedUsername} · {terminal.assignedRole || 'Account unavailable'}</span><small>Created {new Date(terminal.createdAt).toLocaleString()} · Expires {new Date(terminal.expiresAt).toLocaleString()}</small>{terminal.lastUsedAt && <small>Last used {new Date(terminal.lastUsedAt).toLocaleString()}</small>}</div>
          <div className="trusted-terminal-actions"><span className={status === 'Authorized' ? 'terminal-status-active' : 'terminal-status-inactive'}>{status}</span>
            {status === 'Authorized' && (confirmingId === terminal.id
              ? <><button type="button" className="quiet-button" disabled={busy} onClick={() => revoke(terminal.id)}>Confirm revoke</button><button type="button" className="text-button" onClick={() => setConfirmingId(null)}>Keep</button></>
              : <button type="button" className="quiet-button" disabled={busy} onClick={() => setConfirmingId(terminal.id)}>Revoke</button>)}
          </div>
        </article>;
      })}
      {!terminals.length && <p className="panel-empty">No workstations have been authorized yet.</p>}
    </div>
  </section>;
}

function TeamManagement({ users, terminals = [], onRefresh, onTerminalEnrolled, loading = false, refreshError = null }) {
  const [form, setForm] = useState({ username: '', password: '', role: 'STAFF' });
  const [roleDrafts, setRoleDrafts] = useState({});
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const counts = useMemo(() => ({
    ALL: users.length,
    ACTIVE: users.filter(user => user.active).length,
    INACTIVE: users.filter(user => !user.active).length,
    MANAGER: users.filter(user => user.role === 'MANAGER').length,
    STAFF: users.filter(user => user.role === 'STAFF').length,
  }), [users]);
  const visibleUsers = useMemo(() => users
    .filter(user => filter === 'ALL' || (filter === 'ACTIVE' ? user.active : filter === 'INACTIVE' ? !user.active : user.role === filter))
    .filter(user => user.username.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => a.username.localeCompare(b.username)), [users, filter, query]);

  async function save(path, method, payload) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
      await apiRequest(path, {
        method, credentials: 'include',
        headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
        body: JSON.stringify(payload),
      });
      setNotice('Staff account changes were saved.');
      onRefresh();
      return true;
    } catch (requestError) {
      setError(messageFor(requestError));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function createUser(event) {
    event.preventDefault();
    if (form.username.length < 3 || form.password.length < 12 || form.password.length > 72) return;
    if (await save('/staff/users', 'POST', form)) setForm({ username: '', password: '', role: 'STAFF' });
  }
  async function toggleActive(user) {
    await save('/staff/users/' + encodeURIComponent(user.id) + '/active', 'PATCH', { active: !user.active });
  }
  async function changeRole(user) {
    const role = roleDrafts[user.id] || user.role;
    if (role !== user.role && await save('/staff/users/' + encodeURIComponent(user.id) + '/role', 'PATCH', { role })) {
      setRoleDrafts(current => ({ ...current, [user.id]: role }));
    }
  }

  return <div className="team-management">
    <form className="manager-form team-create-form" onSubmit={createUser}>
      <div className="panel-heading"><h2>Create staff account</h2><span>Manager only</span></div>
      <label>Username<input required minLength={3} maxLength={32} pattern="[A-Za-z0-9._-]{3,32}" autoComplete="off" value={form.username} onChange={event => setForm({ ...form, username: event.target.value })} /></label>
      <label>Temporary password<input required type="password" minLength={12} maxLength={72} autoComplete="new-password" value={form.password} onChange={event => setForm({ ...form, password: event.target.value })} /></label>
      <p className="login-note">Use 12–72 characters. Share this temporary password with the team member through a secure channel. Do not reuse your own password.</p>
      <label>Role<select value={form.role} onChange={event => setForm({ ...form, role: event.target.value })}><option value="STAFF">Staff</option><option value="MANAGER">Manager</option></select></label>
      <button className="action-button" disabled={busy || !/^[A-Za-z0-9._-]{3,32}$/.test(form.username) || form.password.length < 12 || form.password.length > 72}>{busy ? 'Creating account…' : 'Create account'}</button>
    </form>
    {error && <p className="inline-error" role="alert">{error}</p>}
    {notice && <p className="notice-message" role="status">{notice}</p>}
    <TrustedTerminalManagement users={users} terminals={terminals} onRefresh={onRefresh} onAuthorized={onTerminalEnrolled} />
    <section className="data-panel team-directory">
      <div className="panel-heading"><div><h2>Team accounts</h2><p className="table-panel-subtitle">Manage access and responsibilities for café staff.</p></div><span>{counts.ALL} accounts</span></div>
      <section className="team-account-summary" aria-label="Team account summary">
        <div><strong>{counts.ACTIVE}</strong><span>Active</span></div>
        <div><strong>{counts.INACTIVE}</strong><span>Inactive</span></div>
        <div><strong>{counts.MANAGER}</strong><span>Managers</span></div>
        <div><strong>{counts.STAFF}</strong><span>Staff</span></div>
      </section>
      <div className="team-toolbar">
        <label>Search team<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Find a username…" /></label>
        <label>Show<select value={filter} onChange={event => setFilter(event.target.value)}><option value="ALL">Everyone ({counts.ALL})</option><option value="ACTIVE">Active ({counts.ACTIVE})</option><option value="INACTIVE">Inactive ({counts.INACTIVE})</option><option value="MANAGER">Managers ({counts.MANAGER})</option><option value="STAFF">Staff ({counts.STAFF})</option></select></label>
        <button className="quiet-button" onClick={onRefresh} disabled={loading}>{loading ? 'Refreshing…' : '↻ Refresh'}</button>
      </div>
      {refreshError && <p className="orders-refresh-error" role="status">Could not refresh the team list. Showing the last successfully loaded accounts.</p>}
      {visibleUsers.map(user => <article className="team-record" key={user.id}>
        <div className="team-record-identity"><strong>{user.username}</strong><small>{user.createdAt ? 'Created ' + new Date(user.createdAt).toLocaleDateString() : 'Creation date unavailable'}</small></div>
        <div className="team-record-role"><label>Role<select aria-label={'Role for ' + user.username} value={roleDrafts[user.id] || user.role} disabled={busy} onChange={event => setRoleDrafts(current => ({ ...current, [user.id]: event.target.value }))}><option value="STAFF">Staff</option><option value="MANAGER">Manager</option></select></label><button className="quiet-button" disabled={busy || (roleDrafts[user.id] || user.role) === user.role} onClick={() => changeRole(user)}>Save role</button></div>
        <div className="team-record-status"><span className={user.active ? 'account-active' : 'account-inactive'}>{user.active ? 'Active' : 'Inactive'}</span><button className="quiet-button" disabled={busy} onClick={() => toggleActive(user)}>{user.active ? 'Deactivate' : 'Activate'}</button></div>
      </article>)}
      {!users.length ? <p className="panel-empty">No staff accounts were returned.</p>
        : !visibleUsers.length ? <div className="workspace-empty team-no-results"><h2>No matching accounts</h2><p>Try a different username or account filter.</p><button className="quiet-button" onClick={() => { setQuery(''); setFilter('ALL'); }}>Clear filters</button></div> : null}
    </section>
    <p className="login-note">The backend prevents self-deactivation, self-demotion, and removal or demotion of the last active Manager. Deactivated accounts lose staff access on subsequent requests.</p>
  </div>;
}


function CafeSettings({ profile, onSave, loading = false, refreshError = null }) {
  const [form, setForm] = useState({ displayName: '', tagline: '', contactEmail: '', contactPhone: '', address: '', allowCustomerOrders: true });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (!profile) return;
    setForm({
      displayName: profile.displayName || '',
      tagline: profile.tagline || '',
      contactEmail: profile.contactEmail || '',
      contactPhone: profile.contactPhone || '',
      address: profile.address || '',
      allowCustomerOrders: profile.allowCustomerOrders !== false,
    });
  }, [profile]);
  function change(field, value) { setForm(current => ({ ...current, [field]: value })); }
  async function submit(event) {
    event.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      const updated = await onSave(form);
      if (updated) setNotice('Café profile saved. The public site now uses these details.');
    } catch (saveError) {
      setError(messageFor(saveError));
    } finally { setBusy(false); }
  }
  return <div className="cafe-settings-workspace">
    <section className="cafe-settings-intro">
      <div><p className="eyebrow">PUBLIC CAFÉ PROFILE</p><h2>Make it yours.</h2><p>These details appear on the customer-facing café site. Only Managers can change them.</p></div>
      <span className="settings-save-state">{profile?.updatedAt ? 'Last saved ' + new Date(profile.updatedAt).toLocaleString() : 'Default profile'}</span>
    </section>
    {refreshError && <p className="orders-refresh-error" role="status">Could not refresh the saved profile. Showing the last successfully loaded values.</p>}
    <form className="data-panel cafe-settings-form" onSubmit={submit}>
      <div className="panel-heading"><h2>Café details</h2><span>Visible to customers</span></div>
      <label>Public café name<input value={form.displayName} onChange={event => change('displayName', event.target.value)} maxLength={100} minLength={1} required /></label>
      <label>Tagline<input value={form.tagline} onChange={event => change('tagline', event.target.value)} maxLength={180} required /></label>
      <div className="cafe-settings-fields">
        <label>Contact email<input type="email" autoComplete="email" value={form.contactEmail} onChange={event => change('contactEmail', event.target.value)} maxLength={254} placeholder="hello@example.com" /></label>
        <label>Contact phone<input type="tel" autoComplete="tel" value={form.contactPhone} onChange={event => change('contactPhone', event.target.value)} maxLength={40} placeholder="+49 …" /></label>
      </div>
      <label>Address<textarea value={form.address} onChange={event => change('address', event.target.value)} maxLength={300} rows={2} placeholder="Street, postcode and city" /></label>
      <div className="customer-order-setting"><label><input type="checkbox" checked={form.allowCustomerOrders} onChange={event => change('allowCustomerOrders', event.target.checked)} /> Allow customers to submit orders online</label><p>When switched off, customers can still browse the menu, but only signed-in Staff and Managers can place orders. Staff ordering remains available.</p></div>
      <p className="login-note">Leaving contact fields blank hides them from the public site. These settings do not change existing orders, prices, or sales records.</p>
      {error && <p className="inline-error" role="alert">{error}</p>}
      {notice && <p className="notice-message" role="status">{notice}</p>}
      <div className="cafe-settings-actions"><button className="action-button" type="submit" disabled={busy || loading || !form.displayName.trim() || !form.tagline.trim()}>{busy ? 'Saving…' : 'Save café profile'}</button></div>
    </form>
  </div>;
}

function FinanceWorkspace({
  data, businessDate, timeZone, fromDate, toDate, preset,
  onDateChange, onFromDateChange, onToDateChange, onPresetChange,
  onTimeZoneChange, onRefresh, loading = false, canManageAccounting = false,
}) {
  const overview = data?.overview;
  const comparison = data?.comparison;
  const salesAnalysis = data?.salesAnalysis;
  const categoryRows = Array.isArray(salesAnalysis?.categories) ? salesAnalysis.categories : [];
  const itemRows = Array.isArray(salesAnalysis?.items) ? salesAnalysis.items : [];
  const channelRows = Array.isArray(salesAnalysis?.channels) ? salesAnalysis.channels : [];
  const maxCategoryGross = Math.max(1, ...categoryRows.map(row => Number(row.grossSales || 0)));
  const maxItemGross = Math.max(1, ...itemRows.map(row => Number(row.grossSales || 0)));
  const summary = data?.summary;
  const closeouts = Array.isArray(data?.closeouts) ? data.closeouts : [];
  const daily = Array.isArray(overview?.daily) ? overview.daily : [];
  const orderRows = Array.isArray(overview?.orders) ? overview.orders : [];
  const cogsTotalsByCurrency = Array.isArray(overview?.cogsTotalsByCurrency) ? overview.cogsTotalsByCurrency : [];
  const dailyCogs = Array.isArray(overview?.dailyCogs) ? overview.dailyCogs : [];
  const refundRows = Array.isArray(overview?.refunds) ? overview.refunds : [];
  const [openingCash, setOpeningCash] = useState('0.00');
  const [timeZoneDraft, setTimeZoneDraft] = useState(timeZone);
  const [countedCash, setCountedCash] = useState('');
  const [externalCardBatchTotal, setExternalCardBatchTotal] = useState('');
  const [varianceReason, setVarianceReason] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [detailQuery, setDetailQuery] = useState('');
  const [detailStatus, setDetailStatus] = useState('ALL');
  const [selectedTender, setSelectedTender] = useState('ALL');
  const [selectedDay, setSelectedDay] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(0);
  const pageSize = 20;

  useEffect(() => {
    setTimeZoneDraft(timeZone);
    setOpeningCash('0.00');
    setCountedCash('');
    setExternalCardBatchTotal('');
    setVarianceReason('');
    setNotes('');
    setError('');
    setNotice('');
  }, [businessDate, timeZone, summary?.closeoutId]);

  useEffect(() => { setPage(0); }, [detailQuery, detailStatus, selectedTender, selectedDay, sortBy]);

  async function send(path, payload) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
      await apiRequest(path, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
        body: JSON.stringify(payload),
      });
      setNotice('The closeout record was saved.');
      onRefresh();
    } catch (requestError) {
      setError(messageFor(requestError));
    } finally {
      setBusy(false);
    }
  }

  function openCloseout(event) {
    event.preventDefault();
    const amount = Number(openingCash);
    if (!Number.isFinite(amount) || amount < 0) {
      setError('Enter a valid opening cash amount.');
      return;
    }
    send('/staff/finance/closeouts/open', { businessDate, timeZone, openingCash: amount });
  }

  function closeCloseout(event) {
    event.preventDefault();
    const cash = Number(countedCash);
    const card = Number(externalCardBatchTotal);
    if (!Number.isFinite(cash) || cash < 0 || !Number.isFinite(card) || card < 0) {
      setError('Enter valid non-negative counted cash and external card-terminal totals.');
      return;
    }
    send('/staff/finance/closeouts/' + encodeURIComponent(summary.closeoutId) + '/close', {
      countedCash: cash, externalCardBatchTotal: card,
      varianceReason: varianceReason.trim() || null, notes: notes.trim() || null,
    });
  }

  const gross = overview?.netSales == null ? null : Number(overview.netSales);
  const collected = Number(overview?.cashCollected || 0) + Number(overview?.cardCollected || 0) + Number(overview?.otherCollected || 0);
  const previousGross = comparison?.netSales == null ? null : Number(comparison.netSales);
  const previousOrders = Number(comparison?.completedOrderCount || 0);
  const averageOrder = overview?.completedOrderCount && gross != null ? gross / overview.completedOrderCount : null;
  const previousAverage = previousOrders && previousGross != null ? previousGross / previousOrders : null;

  function delta(current, previous, formatter = money) {
    if (current == null || previous == null) return 'Not assessed: tax is not configured for every order';
    if (previous === 0) return current === 0 ? 'No change vs previous period' : 'New activity vs previous period';
    const difference = current - previous;
    const percent = (difference / previous) * 100;
    return (difference > 0 ? '+' : '') + formatter(difference) + ' (' + (percent > 0 ? '+' : '') + percent.toFixed(1) + '%) vs previous period';
  }

  const kpis = [
    { label: 'Gross subtotal', value: overview?.grossSubtotal, comparison: 'Before discounts', hint: 'Original menu value before discounts; tax treatment follows each order snapshot.' },
    { label: 'Discounts', value: overview?.discountTotal, comparison: 'Recorded Manager discounts', hint: 'Order-level and item-level discounts.' },
    { label: 'Net sales after discounts', value: overview?.netSales, comparison: overview?.taxAssessmentStatus === 'ASSESSED' ? delta(gross, previousGross) : overview?.taxAssessmentStatus === 'NO_ACTIVITY' ? 'No completed orders' : `Not assessed for ${overview?.taxNotAssessedOrderCount || 0} order(s)`, hint: 'Sales excluding tax, after discounts; unavailable if any order has no tax assessment. Tips are separate.' },
    { label: 'Tax collected', value: overview?.taxCollected, comparison: `${overview?.taxAssessedOrderCount || 0} assessed orders`, hint: 'Tax calculated only for orders with a saved tax configuration.' },
    { label: 'Tips collected', value: overview?.tipsCollected, comparison: 'Separate from sales', hint: 'Tips recorded with paid order completion; not counted as sales revenue.' },
    { label: 'Tax refunded', value: overview?.taxRefundTotal, comparison: 'Allocated from refunds', hint: 'Tax portion of recorded refunds, allocated proportionally.' },
    { label: 'Tips refunded', value: overview?.tipRefundTotal, comparison: 'Allocated from refunds', hint: 'Tip portion of recorded refunds, allocated proportionally.' },
    { label: 'Refunds recorded', value: overview?.refundTotal, comparison: String(refundRows.length) + ' refund records', hint: 'Refunds recorded during the selected reporting period.' },
    { label: 'Completed orders', value: overview?.completedOrderCount, comparison: delta(Number(overview?.completedOrderCount || 0), previousOrders, value => String(Math.round(value))), hint: 'Cancelled and unfinished orders excluded.' },
    { label: 'Collected tenders', value: collected, comparison: delta(collected, Number(comparison?.cashCollected || 0) + Number(comparison?.cardCollected || 0) + Number(comparison?.otherCollected || 0)), hint: 'Cash + external card terminal + other.' },
    { label: 'Unpaid balance', value: overview?.unpaidBalance, comparison: delta(Number(overview?.unpaidBalance || 0), Number(comparison?.unpaidBalance || 0)), hint: 'Outstanding amount on completed unpaid orders.' },
    { label: 'Average order value', value: averageOrder, comparison: averageOrder == null ? 'Unavailable until tax is assessed' : previousAverage == null ? 'No comparable assessed orders' : delta(averageOrder, previousAverage, money), hint: 'Net sales excluding tax ÷ completed orders.' },
    { label: 'Cash collected', value: overview?.cashCollected, comparison: delta(Number(overview?.cashCollected || 0), Number(comparison?.cashCollected || 0)), hint: 'Recorded cash tender, including any tip paid in cash.' },
  ];

  const tenderData = [
    { key: 'CASH', label: 'Cash', value: Number(overview?.cashCollected || 0) },
    { key: 'CARD', label: 'External card terminal', value: Number(overview?.cardCollected || 0) },
    { key: 'OTHER', label: 'Other', value: Number(overview?.otherCollected || 0) },
  ];
  const tenderTotal = tenderData.reduce((sum, item) => sum + item.value, 0);
  const maxDaily = Math.max(1, ...daily.map(item => Number(item.netSales ?? item.grossSales ?? 0)));

  const filteredRows = orderRows.filter(row => {
    const matchesText = !detailQuery.trim() || String(row.publicId).toLowerCase().includes(detailQuery.trim().toLowerCase()) || String(row.orderType).toLowerCase().includes(detailQuery.trim().toLowerCase());
    const matchesStatus = detailStatus === 'ALL' || row.paymentStatus === detailStatus;
    const matchesTender = selectedTender === 'ALL' || row.paymentMethod === selectedTender;
    const matchesDay = !selectedDay || row.businessDate === selectedDay;
    return matchesText && matchesStatus && matchesTender && matchesDay;
  }).sort((left, right) => sortBy === 'highest'
    ? Number(right.total || 0) - Number(left.total || 0)
    : new Date(right.completedAt) - new Date(left.completedAt));
  const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const visibleRows = filteredRows.slice(page * pageSize, (page + 1) * pageSize);
  const filteredTotal = filteredRows.reduce((sum, row) => sum + Number(row.total || 0), 0);
  const filteredCollected = filteredRows.reduce((sum, row) => sum + Number(row.collectedAmount || 0), 0);
  const filteredUnpaid = filteredRows.reduce((sum, row) => sum + Number(row.unpaidBalance || 0), 0);

  function csvCell(value) {
    let textValue = String(value ?? '');
    if (/^[=+@-]/.test(textValue)) textValue = "'" + textValue;
    return '"' + textValue.replace(/"/g, '""') + '"';
  }

  function exportCsv() {
    const generatedAt = new Date().toISOString();
    const lines = [
      ['Report', 'AI Café Finance order detail'],
      ['Period', fromDate + ' to ' + toDate],
      ['Comparison period', data?.comparisonFrom + ' to ' + data?.comparisonTo],
      ['Time zone', timeZone],
      ['Generated at (UTC)', generatedAt],
      ['Applied filters', 'search=' + detailQuery, 'paymentStatus=' + detailStatus, 'tender=' + selectedTender, 'businessDate=' + (selectedDay || 'all')],
      [],
      ['Business date', 'Public order reference', 'Completed at', 'Order type', 'Gross subtotal', 'Discount total', 'Net sales after discounts', 'Payment status', 'Tender method', 'Collected amount', 'Unpaid balance', 'Ingredient costing status', 'Ingredient COGS', 'COGS currency', 'Costing note'],
      ...filteredRows.map(row => [row.businessDate, row.publicId, row.completedAt, row.orderType, row.subtotal, row.discountTotal, row.total, row.paymentStatus, row.paymentMethod || '', row.collectedAmount, row.unpaidBalance, row.inventoryCostingStatus || 'NOT_ASSESSED', row.ingredientCogsAmount ?? '', row.ingredientCogsCurrency || '', row.inventoryCostingNote || '']),
    ];
    const csv = '\uFEFF' + lines.map(line => line.map(csvCell).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ai-cafe-finance-' + fromDate + '-to-' + toDate + '.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function choosePreset(days) {
    onPresetChange(String(days));
    onFromDateChange(shiftIsoDate(toDate, -(days - 1)));
  }

  return <div className="finance-workspace">
    <section className="data-panel finance-filter-panel finance-bi-filters">
      <div><p className="eyebrow">MANAGER REPORTING</p><h2>Finance overview</h2><p>Reporting is based on completed order records and recorded tenders. Comparison uses the immediately preceding period of equal length.</p></div>
      <div className="finance-range-presets" aria-label="Quick reporting periods">
        {[['7','7 days'],['30','30 days'],['90','90 days']].map(([value,label]) => <button key={value} type="button" className={preset === value ? 'active' : ''} aria-pressed={preset === value} onClick={() => choosePreset(Number(value))}>{label}</button>)}
      </div>
      <label>From<input type="date" value={fromDate} max={toDate} onChange={event => { onPresetChange('CUSTOM'); onFromDateChange(event.target.value); }} /></label>
      <label>To<input type="date" value={toDate} min={fromDate} onChange={event => { onPresetChange('CUSTOM'); onToDateChange(event.target.value); onDateChange(event.target.value); }} /></label>
      <label>Business time zone (IANA)<input value={timeZoneDraft} onChange={event => setTimeZoneDraft(event.target.value)} onBlur={() => { const next = timeZoneDraft.trim(); if (next && next !== timeZone) onTimeZoneChange(next); }} aria-label="Business time zone" placeholder="Europe/Berlin" /></label>
      <button className="quiet-button" type="button" onClick={onRefresh} disabled={loading || busy}>Refresh report</button>
    </section>

    <TaxSettingsPanel settings={data?.taxSettings} onSaved={onRefresh} loading={loading} />
    <AccountingLedger enabled={canManageAccounting} onRefresh={onRefresh} />

    <section className="data-panel finance-profitability-panel">
      <div className="panel-heading"><div><p className="eyebrow">PROFITABILITY</p><h2>Ingredient contribution</h2><p className="table-panel-subtitle">Net sales after discounts and refunds, less fully posted ingredient COGS.</p></div><span>{data?.profitability?.currencies?.length || 0} currencies</span></div>
      <p className="finance-footnote">{data?.profitability?.contributionDefinition || 'Contribution is not net profit. Operating expenses, labour, rent and other overheads are not deducted.'}</p>
      {Array.isArray(data?.profitability?.currencies) && data.profitability.currencies.length > 0
        ? <div className="finance-table-wrap"><table className="finance-table">
          <thead><tr><th>Currency</th><th>Orders</th><th>Gross subtotal</th><th>Discounts</th><th>Sales refunds</th><th>Net sales after refunds</th><th>Recorded ingredient COGS</th><th>Fully costed coverage</th><th>Ingredient contribution</th></tr></thead>
          <tbody>{data.profitability.currencies.map(row => {
            const cogs = Array.isArray(row.recordedCogsByCurrency) ? row.recordedCogsByCurrency : [];
            const cogsText = cogs.length ? cogs.map(item => money(item.amount) + ' ' + item.currency).join(' · ') : 'Not recorded';
            const statusText = row.status === 'READY' ? 'Calculated' : row.status === 'TAX_NOT_ASSESSED' ? 'Tax not assessed' : row.status === 'COGS_INCOMPLETE' ? 'COGS incomplete' : row.status === 'COGS_CURRENCY_MISMATCH' ? 'Currency mismatch' : row.status === 'CURRENCY_HISTORY_INCOMPLETE' ? 'Currency history incomplete' : 'Refunds only';
            return <tr key={row.currency || 'UNKNOWN'}>
              <td><strong>{row.currency || 'Unknown'}</strong></td>
              <td>{row.completedOrderCount}</td>
              <td>{money(row.grossSubtotal)}</td>
              <td>{money(row.discountTotal)}</td>
              <td>{row.refundedSales == null ? 'Not assessed' : money(row.refundedSales)}</td>
              <td>{row.netSalesAfterRefunds == null ? 'Not assessed' : money(row.netSalesAfterRefunds)}</td>
              <td>{cogsText}</td>
              <td>{row.fullyCostedOrderCoveragePercent}% ({row.fullyCostedOrderCount}/{row.completedOrderCount}) · {row.partiallyCostedOrderCount} partial · {row.pendingCostingOrderCount} pending · {row.notAssessedCostingOrderCount} not assessed</td>
              <td><strong>{row.ingredientContribution == null ? statusText : money(row.ingredientContribution) + ' ' + row.currency}</strong></td>
            </tr>;
          })}</tbody>
        </table></div>
        : <p className="panel-empty">No completed sales or recorded refunds in this period.</p>}
      <p className="finance-footnote">{data?.profitability?.reportingNotes || 'COGS is never converted using an inferred exchange rate. Incomplete or mismatched records remain separate.'}</p>
    </section>

    {overview && <p className="finance-data-basis" role="status"><strong>Actual recorded data</strong><span>{overview.completedOrderCount} completed orders · {fromDate} to {toDate} · {timeZone}</span><span>Comparison: {data?.comparisonFrom} to {data?.comparisonTo}</span><span>Tax assessment: {overview.taxAssessmentStatus} · {overview.taxAssessedOrderCount} assessed / {overview.taxNotAssessedOrderCount} not assessed</span><span>Auto-refreshes every 30 seconds</span></p>}
    {overview && <section className="finance-bi-kpis" aria-label="Finance key performance indicators">
      {kpis.map(item => <article className="finance-bi-kpi" key={item.label}><span>{item.label}</span><strong>{item.value == null ? '—' : item.label === 'Completed orders' ? item.value : money(item.value)}</strong><small>{item.comparison}</small><p>{item.hint}</p></article>)}
    </section>}

    <div className="finance-bi-chart-grid">
      <section className="data-panel finance-bi-panel">
        <div className="panel-heading"><div><h2>Daily sales trend</h2><p className="table-panel-subtitle">Net sales excluding tax when assessed; otherwise shows gross order totals and marks the day as unassessed.</p></div><span>{daily.length} days</span></div>
        {daily.length ? <div className="finance-daily-chart" role="group" aria-label="Daily sales chart. Unassessed days show gross order totals. Select a day to filter order details.">
          {daily.map((item, index) => {
            const taxAssessed = item.taxNotAssessedOrderCount === 0;
            const amount = Number(item.netSales ?? item.grossSales ?? 0);
            const selected = selectedDay === item.businessDate;
            return <button type="button" key={item.businessDate} className={'finance-day-bar' + (selected ? ' selected' : '')} title={item.businessDate + ': ' + money(amount) + (taxAssessed ? ' net sales' : ' gross order totals; tax not assessed') + ', ' + item.completedOrderCount + ' completed orders'} aria-pressed={selected} onClick={() => setSelectedDay(selected ? '' : item.businessDate)}>
              <span className="finance-bar-value">{amount ? money(amount) : '—'}</span><span className="finance-bar-track"><span style={{ height: Math.max(amount > 0 ? 4 : 0, (amount / maxDaily) * 100) + '%' }} /></span><span className="finance-bar-label">{index === 0 || index === daily.length - 1 || index % Math.max(1, Math.ceil(daily.length / 7)) === 0 ? new Date(item.businessDate + 'T00:00:00Z').toLocaleDateString(undefined, { day: '2-digit', month: 'short', timeZone: 'UTC' }) : ''}</span>
            </button>;
          })}
        </div> : <p className="panel-empty">No daily data is available for this period.</p>}
        <p className="finance-footnote">Assessed days show net sales after discounts and excluding tax. If tax was not configured for any order that day, the bar shows gross order totals instead; this is not represented as net sales. Refunds are reported separately.</p>
      </section>

      <section className="data-panel finance-bi-panel">
        <div className="panel-heading"><div><h2>Tender mix</h2><p className="table-panel-subtitle">Money recorded as collected at order completion.</p></div><span>{money(tenderTotal)}</span></div>
        <div className="finance-tender-chart">
          {tenderData.map(item => <button key={item.key} type="button" className={'finance-tender-row' + (selectedTender === item.key ? ' selected' : '')} aria-pressed={selectedTender === item.key} onClick={() => setSelectedTender(selectedTender === item.key ? 'ALL' : item.key)}>
            <span className="finance-tender-name">{item.label}</span><span className="finance-tender-track"><span style={{ width: (tenderTotal ? item.value / tenderTotal * 100 : 0) + '%' }} /></span><strong>{money(item.value)}</strong><small>{tenderTotal ? (item.value / tenderTotal * 100).toFixed(1) : '0.0'}%</small>
          </button>)}
        </div>
        <p className="finance-footnote">Card means payment recorded as taken on an external terminal. This app does not process card payments.</p>
      </section>
    </div>

    <section className="data-panel finance-bi-panel finance-refund-analysis">
      <div className="panel-heading"><div><h2>Refund activity</h2><p className="table-panel-subtitle">Recorded refunds are separate from sales and collected tenders. Physical returns and Inventory adjustments are not automatic.</p></div><span>{money(overview?.refundTotal || 0)}</span></div>
      {refundRows.length ? <div className="finance-table-wrap"><table className="finance-table"><thead><tr><th>Recorded</th><th>Order</th><th>Method</th><th>Reason</th><th>Recorded by</th><th>Amount</th></tr></thead><tbody>{refundRows.map((row, index) => <tr key={row.orderPublicId + "-" + row.recordedAt + "-" + index}><td>{new Date(row.recordedAt).toLocaleString()}</td><td>#{String(row.orderPublicId).slice(0, 8)}</td><td>{row.method}</td><td>{row.reason}</td><td>{row.recordedBy}</td><td>{money(row.amount)}</td></tr>)}</tbody></table></div> : <p className="panel-empty">No refunds were recorded in this period.</p>}
    </section>

    <section className="data-panel finance-bi-panel finance-cogs-analysis">
      <div className="panel-heading"><div><h2>Actual ingredient COGS</h2><p className="table-panel-subtitle">Recipe-based ingredient cost recorded when completed orders are fulfilled, including estimated shortage cost when a reliable last-known moving-average value is available.</p></div><span>{(overview?.cogsPostedOrderCount ?? 0) + (overview?.cogsPartiallyCostedOrderCount ?? 0)} orders with recorded COGS</span></div>
      <div className="finance-cogs-coverage" aria-label="Ingredient costing coverage">
        <div><strong>{overview?.cogsPostedOrderCount ?? 0}</strong><span>Posted COGS</span></div>
        <div><strong>{overview?.cogsPartiallyCostedOrderCount ?? 0}</strong><span>Partially costed</span></div>
        <div><strong>{overview?.cogsPendingOrderCount ?? 0}</strong><span>Pending review</span></div>
        <div><strong>{overview?.cogsNotAssessedOrderCount ?? 0}</strong><span>Not assessed</span></div>
      </div>
      {cogsTotalsByCurrency.length ? <div className="finance-cogs-totals">
        <div className="finance-subheading"><h3>Recorded COGS by currency</h3><span>No currency conversion</span></div>
        <div className="finance-table-wrap"><table className="finance-table">
          <thead><tr><th>Currency</th><th>Orders with recorded COGS</th><th>Ingredient COGS</th></tr></thead>
          <tbody>{cogsTotalsByCurrency.map(row => <tr key={row.currency}><td>{row.currency}</td><td>{row.orderCount}</td><td>{money(row.amount)} {row.currency}</td></tr>)}</tbody>
        </table></div>
      </div> : <p className="panel-empty">No completed orders have a recorded ingredient COGS amount in this period.</p>}
      {dailyCogs.length > 0 && <div className="finance-cogs-daily">
        <div className="finance-subheading"><h3>Daily ingredient COGS</h3><span>{dailyCogs.length} date/currency rows</span></div>
        <div className="finance-table-wrap"><table className="finance-table">
          <thead><tr><th>Business date</th><th>Currency</th><th>Costed orders</th><th>Ingredient COGS</th></tr></thead>
          <tbody>{dailyCogs.map((row, index) => <tr key={row.businessDate + ':' + row.currency + ':' + index}><td>{row.businessDate}</td><td>{row.currency}</td><td>{row.orderCount}</td><td>{money(row.amount)} {row.currency}</td></tr>)}</tbody>
        </table></div>
      </div>}
      <p className="finance-footnote">Recorded COGS totals include fully and partially costed orders. They include the value of stock physically issued and, when a reliable positive moving-average cost was available, an estimated cost for recipe shortages that were not deducted from stock. Shortages without a reliable cost, missing recipes and unvalued stock are excluded from the totals and explained in the order costing note. Pending and historical NOT_ASSESSED orders are counted separately. Values stay in the currency recorded at completion; no exchange rates are inferred. This covers recipe ingredients only—not labor, packaging, waste not attributed to orders, overhead or profit.</p>
    </section>

    <section className="data-panel finance-bi-panel finance-sales-analysis">
      <div className="panel-heading"><div><h2>Sales and menu intelligence</h2><p className="table-panel-subtitle">Completed sales grouped by the category and item snapshots captured when each order was placed.</p></div><span>{salesAnalysis?.unitsSold ?? 0} units sold</span></div>
      <div className="finance-sales-grid">
        <section className="finance-ranked-panel" aria-labelledby="finance-category-title">
          <div className="finance-subheading"><h3 id="finance-category-title">Sales by menu category</h3><span>{categoryRows.length} categories</span></div>
          {categoryRows.length ? <div className="finance-ranked-list">{categoryRows.map(row => <div className="finance-ranked-row" key={(row.categoryId || "legacy") + row.categoryName}>
            <div className="finance-ranked-meta"><strong>{row.categoryName}</strong><span>{row.quantitySold} units · {row.orderCount} orders</span><b>{money(row.grossSales)}</b></div>
            <div className="finance-ranked-track"><span style={{ width: (Number(row.grossSales || 0) / maxCategoryGross * 100) + '%' }} /></div>
          </div>)}</div> : <p className="panel-empty">No completed order lines are recorded for this period.</p>}
        </section>
        <section className="finance-ranked-panel" aria-labelledby="finance-item-title">
          <div className="finance-subheading"><h3 id="finance-item-title">Top menu items</h3><span>{itemRows.length} items</span></div>
          {itemRows.length ? <div className="finance-ranked-list">{itemRows.slice(0, 10).map(row => <div className="finance-ranked-row" key={row.menuItemId + row.itemName}>
            <div className="finance-ranked-meta"><strong>{row.itemName}</strong><span>{row.quantitySold} sold · {row.orderCount} orders</span><b>{money(row.grossSales)}</b></div>
            <div className="finance-ranked-track"><span style={{ width: (Number(row.grossSales || 0) / maxItemGross * 100) + '%' }} /></div>
          </div>)}</div> : <p className="panel-empty">No completed order lines are recorded for this period.</p>}
        </section>
      </div>
      <div className="finance-channel-table">
        <div className="finance-subheading"><h3>Sales by order channel</h3><span>{channelRows.length} channels</span></div>
        {channelRows.length ? <div className="finance-table-wrap"><table className="finance-table">
          <thead><tr><th>Order channel</th><th>Completed orders</th><th>Gross sales</th></tr></thead>
          <tbody>{channelRows.map(row => <tr key={row.orderType}><td>{row.orderType.replaceAll('_', ' ')}</td><td>{row.orderCount}</td><td>{money(row.grossSales)}</td></tr>)}</tbody>
        </table></div> : <p className="panel-empty">No channel data is available for this period.</p>}
      </div>
      <p className="finance-footnote">Historical category snapshots are stored on new order lines. Older orders without category snapshots are grouped as “Unattributed (legacy orders)”. Item revenue uses recorded quantity × order-time unit price; channel revenue uses completed order totals. Discounts, refunds and tax are not yet recorded in this report.</p>
    </section>

    <section className="data-panel finance-bi-panel finance-bi-detail">
      <div className="panel-heading"><div><h2>Completed order detail</h2><p className="table-panel-subtitle">Source rows behind the selected reporting period and charts.</p></div><button className="action-button" type="button" onClick={exportCsv} disabled={!filteredRows.length}>Export filtered CSV</button></div>
      <div className="finance-detail-filters">
        <label>Search reference or order type<input value={detailQuery} onChange={event => setDetailQuery(event.target.value)} placeholder="Search orders…" /></label>
        <label>Payment state<select value={detailStatus} onChange={event => setDetailStatus(event.target.value)}><option value="ALL">All states</option><option value="PAID">Paid</option><option value="UNPAID">Unpaid</option></select></label>
        <label>Sort by<select value={sortBy} onChange={event => setSortBy(event.target.value)}><option value="newest">Newest first</option><option value="highest">Highest total</option></select></label>
        {(selectedDay || selectedTender !== 'ALL' || detailStatus !== 'ALL' || detailQuery) && <button className="quiet-button" type="button" onClick={() => { setSelectedDay(''); setSelectedTender('ALL'); setDetailStatus('ALL'); setDetailQuery(''); }}>Clear filters</button>}
      </div>
      <div className="finance-detail-summary"><span>{filteredRows.length} matching orders</span><span>Gross {money(filteredTotal)}</span><span>Collected {money(filteredCollected)}</span><span>Unpaid {money(filteredUnpaid)}</span></div>
      {filteredRows.length ? <div className="finance-table-wrap"><table className="finance-table finance-order-table">
        <caption className="sr-only">Completed order detail for the selected Finance reporting period</caption>
        <thead><tr><th>Business date</th><th>Completed</th><th>Order reference</th><th>Type</th><th>Net sales after discounts</th><th>Ingredient COGS</th><th>Costing status</th><th>Payment</th><th>Tender</th><th>Collected</th><th>Unpaid</th></tr></thead>
        <tbody>{visibleRows.map(row => <tr key={row.publicId}>
          <td>{row.businessDate || '—'}</td><td>{row.completedAt ? new Date(row.completedAt).toLocaleString() : '—'}</td><td><code>{String(row.publicId).slice(0, 8)}</code></td><td>{row.orderType}</td><td>{money(row.total)}</td><td>{['POSTED', 'PARTIALLY_COSTED'].includes(row.inventoryCostingStatus) && row.ingredientCogsAmount != null ? money(row.ingredientCogsAmount) + ' ' + (row.ingredientCogsCurrency || '') : '—'}</td><td>{row.inventoryCostingStatus || 'NOT_ASSESSED'}</td><td>{row.paymentStatus}</td><td>{row.paymentMethod || '—'}</td><td>{money(row.collectedAmount)}</td><td>{money(row.unpaidBalance)}</td>
        </tr>)}</tbody>
      </table></div> : <p className="panel-empty">No completed orders match these filters.</p>}
      <div className="finance-pagination"><span>Page {Math.min(page + 1, pageCount)} of {pageCount}</span><div><button className="quiet-button" type="button" disabled={page === 0} onClick={() => setPage(value => Math.max(0, value - 1))}>Previous</button><button className="quiet-button" type="button" disabled={page + 1 >= pageCount} onClick={() => setPage(value => Math.min(pageCount - 1, value + 1))}>Next</button></div></div>
      <p className="finance-footnote">CSV export includes all matching rows (not only the visible page), report dates, comparison period, time zone, generation time and active filters. The API rejects ranges above 5,000 orders rather than returning partial financial totals.</p>
    </section>

    {summary?.activityAfterCloseout && <p className="finance-warning" role="alert"><strong>Late activity detected.</strong> New completed-order activity exists for this business date after the closeout was locked. The saved figures remain unchanged. Review the orders before relying on this closeout; a controlled correction workflow is not yet available.</p>}

    {summary?.closeoutStatus === 'NOT_OPEN' && <section className="data-panel finance-action-panel">
      <div className="panel-heading"><div><h2>Open cash session for {businessDate}</h2><p className="table-panel-subtitle">Record the opening cash float before reconciliation.</p></div><span>Not opened</span></div>
      <form className="finance-closeout-form" onSubmit={openCloseout}>
        <label>Opening cash amount<input type="number" min="0" step="0.01" value={openingCash} onChange={event => setOpeningCash(event.target.value)} required /></label>
        <button className="action-button" type="submit" disabled={busy || loading}>{busy ? 'Opening…' : 'Open cash session'}</button>
      </form>
    </section>}

    {summary?.closeoutStatus === 'OPEN' && <section className="data-panel finance-action-panel">
      <div className="panel-heading"><div><h2>Close and reconcile {businessDate}</h2><p className="table-panel-subtitle">Compare the physical cash count and external terminal batch with recorded tenders.</p></div><span>Open session</span></div>
      <div className="finance-reconcile-facts"><span>Opening float <strong>{money(summary.openingCash)}</strong></span><span>Expected cash <strong>{money(summary.expectedCash)}</strong></span><span>Recorded card <strong>{money(summary.cardCollected)}</strong></span></div>
      <form className="finance-closeout-form finance-close-form" onSubmit={closeCloseout}>
        <label>Counted cash<input type="number" min="0" step="0.01" value={countedCash} onChange={event => setCountedCash(event.target.value)} required /></label>
        <label>External card-terminal batch total<input type="number" min="0" step="0.01" value={externalCardBatchTotal} onChange={event => setExternalCardBatchTotal(event.target.value)} required /></label>
        <label className="finance-wide-field">Variance reason (required if totals do not match)<textarea rows="2" value={varianceReason} onChange={event => setVarianceReason(event.target.value)} maxLength={500} placeholder="Explain any cash or terminal difference." /></label>
        <label className="finance-wide-field">Closeout notes<textarea rows="2" value={notes} onChange={event => setNotes(event.target.value)} maxLength={1000} placeholder="Optional notes for the Manager." /></label>
        <button className="action-button" type="submit" disabled={busy || loading}>{busy ? 'Reconciling…' : 'Close and lock day'}</button>
      </form>
    </section>}

    {summary?.closeoutStatus === 'CLOSED' && <section className="data-panel finance-action-panel">
      <div className="panel-heading"><div><h2>Closeout locked</h2><p className="table-panel-subtitle">This snapshot cannot be edited or reopened in this release.</p></div><span>Closed {summary.closedAt ? new Date(summary.closedAt).toLocaleString() : ''}</span></div>
      <div className="finance-reconcile-facts"><span>Counted cash <strong>{money(summary.countedCash)}</strong></span><span>Cash variance <strong>{money(summary.cashVariance)}</strong></span><span>Terminal variance <strong>{money(summary.cardVariance)}</strong></span></div>
      {summary.varianceReason && <p className="finance-footnote">Variance reason: {summary.varianceReason}</p>}
      {summary.notes && <p className="finance-footnote">Notes: {summary.notes}</p>}
    </section>}

    {error && <p className="inline-error" role="alert">{error}</p>}
    {notice && <p className="notice-message" role="status">{notice}</p>}

    <section className="data-panel finance-history-panel">
      <div className="panel-heading"><div><h2>Recent closeouts</h2><p className="table-panel-subtitle">Latest daily reconciliation records.</p></div><span>{closeouts.length} records</span></div>
      {closeouts.length ? <div className="finance-table-wrap"><table className="finance-table">
        <thead><tr><th>Business date</th><th>Status</th><th>Gross sales</th><th>Unpaid</th><th>Cash variance</th><th>Terminal variance</th></tr></thead>
        <tbody>{closeouts.map(item => <tr key={item.closeoutId || item.businessDate + item.timeZone}>
          <td>{item.businessDate}</td><td>{item.closeoutStatus}</td><td>{money(item.grossSales)}</td><td>{money(item.unpaidBalance)}</td>
          <td>{item.cashVariance == null ? '—' : money(item.cashVariance)}</td><td>{item.cardVariance == null ? '—' : money(item.cardVariance)}</td>
        </tr>)}</tbody>
      </table></div> : <p className="panel-empty">No daily closeouts have been recorded yet.</p>}
    </section>
    <ExpenseBookkeeping suppliers={data?.suppliers} expenses={data?.expenses} expenseReport={data?.expenseReport} onRefresh={onRefresh} loading={loading} />
    <p className="finance-footnote">Sales and closeout figures are based on completed orders and recorded tenders. Expense records are entered separately and are not yet included in profit, COGS, tax reporting or formal accounts. The first release supports one café-wide cash session per business date; multiple tills and audited closeout reopening remain future work.</p>
  </div>;
}


function ExpenseBookkeeping({ suppliers = [], expenses = [], expenseReport, onRefresh, loading = false }) {
  const [supplierForm, setSupplierForm] = useState({ name: '', contactName: '', email: '', phone: '' });
  const [billForm, setBillForm] = useState({
    supplierId: '', invoiceNumber: '', description: '', category: 'INGREDIENTS',
    incurredDate: new Date().toISOString().slice(0, 10), dueDate: '',
    currency: '', netAmount: '', taxAmount: '', taxTreatment: 'NONE', grossAmount: '', recurring: false,
  });
  const [payments, setPayments] = useState({});
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function submit(path, payload, success) {
    setBusy(path);
    setError('');
    setNotice('');
    try {
      const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
      await apiRequest(path, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
        body: JSON.stringify(payload),
      });
      setNotice(success);
      onRefresh();
      return true;
    } catch (requestError) {
      setError(messageFor(requestError));
      return false;
    } finally {
      setBusy('');
    }
  }

  async function createSupplier(event) {
    event.preventDefault();
    const saved = await submit('/staff/finance/suppliers', supplierForm, 'Supplier saved.');
    if (saved) setSupplierForm({ name: '', contactName: '', email: '', phone: '' });
  }

  async function createBill(event) {
    event.preventDefault();
    const net = Number(billForm.netAmount);
    const tax = Number(billForm.taxAmount);
    const gross = Number(billForm.grossAmount);
    if (!Number.isFinite(net) || !Number.isFinite(tax) || !Number.isFinite(gross) || Math.round((net + tax) * 100) !== Math.round(gross * 100)) {
      setError('Gross amount must equal net amount plus tax.');
      return;
    }
    if (tax > 0 && !['RECOVERABLE', 'NON_RECOVERABLE'].includes(billForm.taxTreatment)) {
      setError('Choose whether the recorded purchase tax is recoverable or non-recoverable.');
      return;
    }
    const saved = await submit('/staff/finance/expenses', {
      ...billForm,
      supplierId: billForm.supplierId || null,
      dueDate: billForm.dueDate || null,
      currency: billForm.currency.trim().toUpperCase(),
      netAmount: net, taxAmount: tax, taxTreatment: tax > 0 ? billForm.taxTreatment : 'NONE', grossAmount: gross,
    }, 'Expense bill recorded.');
    if (saved) setBillForm(current => ({
      ...current, invoiceNumber: '', description: '', netAmount: '', taxAmount: '', taxTreatment: 'NONE', grossAmount: '', dueDate: '',
    }));
  }

  async function recordPayment(expense) {
    const form = payments[expense.id] || {};
    const amount = Number(form.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Enter a valid payment amount.');
      return;
    }
    const saved = await submit('/staff/finance/expenses/' + encodeURIComponent(expense.id) + '/payments', {
      amount, method: form.method || 'BANK_TRANSFER',
      reference: form.reference || null, note: form.note || null,
    }, 'Expense payment recorded.');
    if (saved) setPayments(current => ({ ...current, [expense.id]: { ...current[expense.id], amount: '', reference: '', note: '' } }));
  }

  const sortedExpenses = [...expenses].sort((a, b) => String(b.incurredDate).localeCompare(String(a.incurredDate)));
  return <section className="data-panel expense-bookkeeping">
    <div className="panel-heading"><div><p className="eyebrow">COST RECORDS</p><h2>Suppliers & expenses</h2><p className="table-panel-subtitle">Record supplier bills and actual payments. Expense reporting is separate from ingredient contribution; no net-profit figure is calculated.</p></div><span>{suppliers.length} suppliers · {expenses.length} bills</span></div>
    {Array.isArray(expenseReport?.currencies) && expenseReport.currencies.length > 0 && <section className="expense-report-summary" aria-label="Expense report">
      <div className="panel-heading"><div><h3>Expense report by currency</h3><p className="table-panel-subtitle">Bills by incurred date; payment activity by payment date.</p></div><span>{expenseReport.billCount} bills · {expenseReport.paymentCount} payments</span></div>
      <div className="finance-table-wrap"><table className="finance-table">
        <thead><tr><th>Currency</th><th>Bills</th><th>Net expense</th><th>Tax</th><th>Gross expense</th><th>Paid against these bills (to date)</th><th>Outstanding now</th><th>Overdue</th><th>Payments in period</th></tr></thead>
        <tbody>{expenseReport.currencies.map(row => <tr key={row.currency}>
          <td><strong>{row.currency}</strong></td><td>{row.billCount}</td><td>{money(row.netAmount)} {row.currency}</td><td>{money(row.taxAmount)} {row.currency}</td><td>{money(row.grossAmount)} {row.currency}</td>
          <td>{money(row.paidAgainstPeriodBillsToDate)} {row.currency}</td><td>{money(row.outstandingNow)} {row.currency}</td><td>{row.overdueBillCount} · {money(row.overdueOutstanding)} {row.currency}</td><td>{money(row.paymentsRecordedInPeriod)} {row.currency} ({row.paymentCount})</td>
        </tr>)}</tbody>
      </table></div>
      {Array.isArray(expenseReport.categories) && expenseReport.categories.length > 0 && <><div className="panel-heading expense-list-heading"><div><h4>Expense categories</h4></div></div>
        <div className="finance-table-wrap"><table className="finance-table"><thead><tr><th>Currency</th><th>Category</th><th>Bills</th><th>Gross expense</th><th>Outstanding now</th></tr></thead>
          <tbody>{expenseReport.categories.map(row => <tr key={row.currency + '|' + row.category}><td>{row.currency}</td><td>{row.category}</td><td>{row.billCount}</td><td>{money(row.grossAmount)} {row.currency}</td><td>{money(row.outstandingNow)} {row.currency}</td></tr>)}</tbody>
        </table></div></>}
      {Array.isArray(expenseReport.paymentsByMethod) && expenseReport.paymentsByMethod.length > 0 && <><div className="panel-heading expense-list-heading"><div><h4>Payments by method</h4></div></div>
        <div className="finance-table-wrap"><table className="finance-table"><thead><tr><th>Currency</th><th>Method</th><th>Payments</th><th>Amount</th></tr></thead>
          <tbody>{expenseReport.paymentsByMethod.map(row => <tr key={row.currency + '|' + row.method}><td>{row.currency}</td><td>{row.method}</td><td>{row.paymentCount}</td><td>{money(row.amount)} {row.currency}</td></tr>)}</tbody>
        </table></div></>}
      <p className="finance-footnote">{expenseReport.reportingBasis}</p><p className="finance-footnote">{expenseReport.reportingNotes}</p>
    </section>}
    <div className="expense-entry-grid">
      <form className="expense-form" onSubmit={createSupplier}>
        <h3>Add supplier</h3>
        <label>Supplier name<input value={supplierForm.name} onChange={event => setSupplierForm(current => ({ ...current, name: event.target.value }))} maxLength={120} required /></label>
        <label>Contact name<input value={supplierForm.contactName} onChange={event => setSupplierForm(current => ({ ...current, contactName: event.target.value }))} maxLength={100} /></label>
        <label>Email<input type="email" value={supplierForm.email} onChange={event => setSupplierForm(current => ({ ...current, email: event.target.value }))} maxLength={254} /></label>
        <label>Phone<input value={supplierForm.phone} onChange={event => setSupplierForm(current => ({ ...current, phone: event.target.value }))} maxLength={40} /></label>
        <button className="action-button" type="submit" disabled={Boolean(busy) || loading || !supplierForm.name.trim()}>{busy === '/staff/finance/suppliers' ? 'Saving…' : 'Save supplier'}</button>
      </form>
      <form className="expense-form" onSubmit={createBill}>
        <h3>Record expense bill</h3>
        <label>Supplier<select value={billForm.supplierId} onChange={event => setBillForm(current => ({ ...current, supplierId: event.target.value }))}><option value="">No supplier / direct expense</option>{suppliers.filter(item => item.active).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label>Invoice number<input value={billForm.invoiceNumber} onChange={event => setBillForm(current => ({ ...current, invoiceNumber: event.target.value }))} maxLength={100} /></label>
        <label>Description<input value={billForm.description} onChange={event => setBillForm(current => ({ ...current, description: event.target.value }))} maxLength={500} required /></label>
        <label>Category<input value={billForm.category} onChange={event => setBillForm(current => ({ ...current, category: event.target.value.toUpperCase() }))} maxLength={60} required /></label>
        <div className="expense-form-row"><label>Expense date<input type="date" value={billForm.incurredDate} onChange={event => setBillForm(current => ({ ...current, incurredDate: event.target.value }))} required /></label><label>Due date<input type="date" value={billForm.dueDate} onChange={event => setBillForm(current => ({ ...current, dueDate: event.target.value }))} /></label></div>
        <label>Currency code (ISO 4217)<input value={billForm.currency} onChange={event => setBillForm(current => ({ ...current, currency: event.target.value.toUpperCase() }))} placeholder="e.g. EUR" minLength={3} maxLength={3} pattern="[A-Z]{3}" required /></label>
        <div className="expense-form-row"><label>Net amount<input type="number" min="0" step="0.01" value={billForm.netAmount} onChange={event => setBillForm(current => ({ ...current, netAmount: event.target.value }))} required /></label><label>Tax amount<input type="number" min="0" step="0.01" value={billForm.taxAmount} onChange={event => setBillForm(current => ({ ...current, taxAmount: event.target.value, taxTreatment: Number(event.target.value) > 0 ? (current.taxTreatment === 'NONE' ? '' : current.taxTreatment) : 'NONE' }))} required /></label></div>
        <label>Tax treatment<select value={billForm.taxTreatment} disabled={Number(billForm.taxAmount) <= 0} onChange={event => setBillForm(current => ({ ...current, taxTreatment: event.target.value }))}><option value="NONE">No tax / not applicable</option><option value="">Choose treatment</option><option value="RECOVERABLE">Recoverable — separate tax asset</option><option value="NON_RECOVERABLE">Non-recoverable — include in expense</option></select></label>
        <p className="finance-footnote">Choose the treatment shown by the supplier document and your applicable tax policy. Recoverable tax also needs a mapped input-tax asset account. The app does not decide legal recoverability.</p>
        <label>Gross total<input type="number" min="0.01" step="0.01" value={billForm.grossAmount} onChange={event => setBillForm(current => ({ ...current, grossAmount: event.target.value }))} required /></label>
        <label className="expense-checkbox"><input type="checkbox" checked={billForm.recurring} onChange={event => setBillForm(current => ({ ...current, recurring: event.target.checked }))} /> Recurring expense</label>
        <button className="action-button" type="submit" disabled={Boolean(busy) || loading || !billForm.description.trim() || !billForm.currency.trim()}>{busy === '/staff/finance/expenses' ? 'Saving…' : 'Record expense'}</button>
      </form>
    </div>
    {error && <p className="inline-error" role="alert">{error}</p>}
    {notice && <p className="notice-message" role="status">{notice}</p>}
    <div className="panel-heading expense-list-heading"><div><h3>Expense register</h3><p className="table-panel-subtitle">Payments are recorded as separate entries; balances remain separated by currency.</p></div></div>
    {sortedExpenses.length ? <div className="finance-table-wrap"><table className="finance-table expense-table">
      <thead><tr><th>Date / due</th><th>Supplier / invoice</th><th>Description</th><th>Category</th><th>Gross</th><th>Paid</th><th>Outstanding</th><th>Status</th></tr></thead>
      <tbody>{sortedExpenses.map(expense => <tr key={expense.id}>
        <td>{expense.incurredDate}<small>{expense.dueDate ? 'Due ' + expense.dueDate : 'No due date'}</small></td>
        <td>{expense.supplierName || 'Direct expense'}<small>{expense.invoiceNumber || 'No invoice reference'}</small></td>
        <td>{expense.description}</td><td>{expense.category}</td><td>{money(expense.grossAmount)} {expense.currency}<small>{expense.taxTreatment === 'RECOVERABLE' ? 'Recoverable tax' : expense.taxTreatment === 'NON_RECOVERABLE' ? 'Non-recoverable tax' : Number(expense.taxAmount) > 0 ? 'Treatment not set' : 'No tax'}</small></td><td>{money(expense.paidAmount)} {expense.currency}</td><td>{money(expense.outstandingAmount)} {expense.currency}</td><td>{expense.status}</td>
      </tr>)}</tbody>
    </table></div> : <p className="panel-empty">No expense bills have been recorded yet.</p>}
    {sortedExpenses.filter(expense => Array.isArray(expense.payments) && expense.payments.length > 0).map(expense => <details className="expense-payment-history-panel" key={expense.id}>
      <summary>Payment history · {expense.supplierName || expense.description} · {expense.payments.length} entries</summary>
      <div className="finance-table-wrap"><table className="finance-table"><thead><tr><th>Paid at</th><th>Amount</th><th>Method</th><th>Reference</th><th>Recorded by</th></tr></thead><tbody>
        {expense.payments.map(payment => <tr key={payment.id}><td>{payment.paidAt ? new Date(payment.paidAt).toLocaleString() : '—'}</td><td>{money(payment.amount)} {expense.currency}</td><td>{payment.method}</td><td>{payment.reference || '—'}</td><td>{payment.recordedBy}</td></tr>)}
      </tbody></table></div>
    </details>)}
    {sortedExpenses.filter(expense => expense.status !== 'PAID').map(expense => <form className="expense-payment-form" key={expense.id} onSubmit={event => { event.preventDefault(); recordPayment(expense); }}>
      <div><strong>{expense.supplierName || expense.description}</strong><span>Outstanding {money(expense.outstandingAmount)} {expense.currency}</span></div>
      <label>Payment amount<input type="number" min="0.01" step="0.01" max={expense.outstandingAmount} value={payments[expense.id]?.amount || ''} onChange={event => setPayments(current => ({ ...current, [expense.id]: { ...current[expense.id], amount: event.target.value } }))} required /></label>
      <label>Method<select value={payments[expense.id]?.method || 'BANK_TRANSFER'} onChange={event => setPayments(current => ({ ...current, [expense.id]: { ...current[expense.id], method: event.target.value } }))}><option value="BANK_TRANSFER">Bank transfer</option><option value="CASH">Cash</option><option value="CARD">Card</option><option value="OTHER">Other</option></select></label>
      <label>Reference<input value={payments[expense.id]?.reference || ''} onChange={event => setPayments(current => ({ ...current, [expense.id]: { ...current[expense.id], reference: event.target.value } }))} maxLength={120} /></label>
      <label>Note<input value={payments[expense.id]?.note || ''} onChange={event => setPayments(current => ({ ...current, [expense.id]: { ...current[expense.id], note: event.target.value } }))} maxLength={500} /></label>
      <button className="quiet-button" type="submit" disabled={Boolean(busy) || loading}>{busy === '/staff/finance/expenses/' + expense.id + '/payments' ? 'Recording…' : 'Record payment'}</button>
    </form>)}
    {sortedExpenses.some(expense => expense.recurring) && <p className="finance-footnote">Recurring is a classification only; this version does not automatically generate future bills.</p>}
  </section>;
}


function InventoryManagement({ data, onRefresh, loading = false }) {
  const ingredients = Array.isArray(data?.ingredients) ? data.ingredients : [];
  const locations = Array.isArray(data?.locations) ? data.locations : [];
  const balances = Array.isArray(data?.balances) ? data.balances : [];
  const movements = Array.isArray(data?.movements) ? data.movements : [];
  const menuItems = Array.isArray(data?.menuItems) ? data.menuItems : [];
  const recipes = Array.isArray(data?.recipes) ? data.recipes : [];
  const usageAnalysis = data?.usageAnalysis || null;
  const valuationSettings = data?.valuationSettings || null;
  const valuationBalances = Array.isArray(data?.valuationBalances) ? data.valuationBalances : [];
  const activeIngredients = ingredients.filter(item => item.active);
  const activeLocations = locations.filter(item => item.active);
  const [receiptForm, setReceiptForm] = useState({ ingredientId: '', locationId: '', quantityBase: '', totalValue: '', reference: '', reason: '' });
  const [wasteForm, setWasteForm] = useState({ ingredientId: '', locationId: '', quantityBase: '', reason: '', reference: '' });
  const [transferForm, setTransferForm] = useState({ ingredientId: '', sourceLocationId: '', destinationLocationId: '', quantityBase: '', reason: '', reference: '' });
  const [countForm, setCountForm] = useState({ ingredientId: '', locationId: '', countedQuantityBase: '0', reason: '' });
  const [recipeForm, setRecipeForm] = useState({ menuItemId: '', yieldQuantity: '1', notes: '', lines: [{ ingredientId: '', quantityRecipe: '', stockLocationId: '' }] });
  const [ingredientForm, setIngredientForm] = useState({ name: '', baseUnit: 'G', notes: '' });
  const [locationForm, setLocationForm] = useState({ name: '', description: '' });
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const receiptBaseCurrency = valuationSettings?.baseCurrency || 'EUR';

  async function save(path, method, payload, success) {
    setBusy(path); setError(''); setNotice('');
    try {
      const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
      await apiRequest(path, {
        method, credentials: 'include',
        headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
        body: JSON.stringify(payload),
      });
      setNotice(success);
      onRefresh();
      return true;
    } catch (requestError) {
      setError(messageFor(requestError));
      return false;
    } finally { setBusy(''); }
  }

  async function createIngredient(event) {
    event.preventDefault();
    const saved = await save('/staff/inventory/ingredients', 'POST', ingredientForm, 'Ingredient saved.');
    if (saved) setIngredientForm({ name: '', baseUnit: 'G', notes: '' });
  }
  async function createLocation(event) {
    event.preventDefault();
    const saved = await save('/staff/inventory/locations', 'POST', locationForm, 'Storage location saved.');
    if (saved) setLocationForm({ name: '', description: '' });
  }
  async function receiveStock(event) {
    event.preventDefault();
    const quantity = Number(receiptForm.quantityBase);
    const totalValue = receiptForm.totalValue.trim() === '' ? null : Number(receiptForm.totalValue);
    if (!Number.isFinite(quantity) || quantity <= 0 ||
        (totalValue !== null && (!Number.isFinite(totalValue) || totalValue <= 0))) {
      setError('Enter a positive quantity and, when known, a positive total receipt value.');
      return;
    }
    const saved = await save('/staff/inventory/manual-receipts', 'POST', {
      requestId: crypto.randomUUID(), ingredientId: receiptForm.ingredientId,
      locationId: receiptForm.locationId, quantityBase: receiptForm.quantityBase,
      totalValue: totalValue === null ? null : receiptForm.totalValue, reference: receiptForm.reference || null, reason: receiptForm.reason,
    }, totalValue === null
      ? 'Physical stock received. Cost remains unvalued until reliable cost evidence is entered.'
      : 'Stock received and its documented cost added to moving weighted-average valuation.');
    if (saved) setReceiptForm(current => ({ ...current, quantityBase: '', totalValue: '', reference: '', reason: '' }));
  }
  async function recordWaste(event) {
    event.preventDefault();
    const saved = await save('/staff/inventory/waste', 'POST', {
      requestId: crypto.randomUUID(), ingredientId: wasteForm.ingredientId,
      locationId: wasteForm.locationId, quantityBase: wasteForm.quantityBase,
      reason: wasteForm.reason, reference: wasteForm.reference || null,
    }, 'Waste recorded and stock balance updated.');
    if (saved) setWasteForm(current => ({ ...current, quantityBase: '', reason: '', reference: '' }));
  }
  async function transferStock(event) {
    event.preventDefault();
    const saved = await save('/staff/inventory/transfers', 'POST', {
      requestId: crypto.randomUUID(), ingredientId: transferForm.ingredientId,
      sourceLocationId: transferForm.sourceLocationId, destinationLocationId: transferForm.destinationLocationId,
      quantityBase: transferForm.quantityBase, reason: transferForm.reason,
      reference: transferForm.reference || null,
    }, 'Stock transfer recorded at both locations.');
    if (saved) setTransferForm(current => ({ ...current, quantityBase: '', reason: '', reference: '' }));
  }
  async function recordStockCount(event) {
    event.preventDefault();
    const saved = await save('/staff/inventory/counts', 'POST', {
      requestId: crypto.randomUUID(), ingredientId: countForm.ingredientId,
      locationId: countForm.locationId, countedQuantityBase: countForm.countedQuantityBase,
      reason: countForm.reason,
    }, 'Physical count recorded; any variance was posted as an adjustment.');
    if (saved) setCountForm(current => ({ ...current, reason: '' }));
  }

  function updateRecipeLine(index, field, value) {
    setRecipeForm(current => ({ ...current, lines: current.lines.map((line, lineIndex) => lineIndex === index ? { ...line, [field]: value } : line) }));
  }
  function addRecipeLine() {
    setRecipeForm(current => current.lines.length >= 100 ? current : ({ ...current, lines: [...current.lines, { ingredientId: '', quantityRecipe: '', stockLocationId: '' }] }));
  }
  function removeRecipeLine(index) {
    setRecipeForm(current => ({ ...current, lines: current.lines.length <= 1 ? current.lines : current.lines.filter((_, lineIndex) => lineIndex !== index) }));
  }
  async function createRecipe(event) {
    event.preventDefault();
    const yieldQuantity = Number(recipeForm.yieldQuantity);
    const lines = recipeForm.lines.map(line => {
      const ingredient = activeIngredients.find(item => item.id === line.ingredientId);
      return { ingredientId: line.ingredientId, quantityBase: String(recipeQuantityToStockUnit(line.quantityRecipe, ingredient?.baseUnit)), stockLocationId: line.stockLocationId };
    });
    if (!recipeForm.menuItemId || !Number.isFinite(yieldQuantity) || yieldQuantity <= 0 ||
        recipeForm.lines.some(line => !line.ingredientId || !line.stockLocationId || !isPositiveDecimalQuantity(line.quantityRecipe)) ||
        new Set(lines.map(line => line.ingredientId)).size !== lines.length) {
      setError('Choose a menu item, unique ingredients, a source stock location for every line, and positive batch yield and ingredient quantities.');
      return;
    }
    const saved = await save('/staff/inventory/recipes', 'POST', {
      menuItemId: recipeForm.menuItemId, yieldQuantity: recipeForm.yieldQuantity, notes: recipeForm.notes || null, lines,
    }, 'A new recipe version has been saved. Earlier versions remain in history.');
    if (saved) setRecipeForm({ menuItemId: '', yieldQuantity: '1', notes: '', lines: [{ ingredientId: '', quantityRecipe: '', stockLocationId: '' }] });
  }

  return <div className="inventory-workspace">
    <section className="inventory-intro data-panel">
      <div><p className="eyebrow">INVENTORY SETUP</p><h2>Build the stock catalogue.</h2><p className="table-panel-subtitle">Create ingredients using a consistent base unit and define the places where stock will be stored.</p></div>
      <span>{ingredients.length} ingredients · {locations.length} locations</span>
    </section>
    <div className="inventory-master-grid">
      <form className="manager-form" onSubmit={createIngredient}>
        <div className="panel-heading"><h2>Add ingredient</h2><span>Master data</span></div>
        <label>Ingredient name<input value={ingredientForm.name} onChange={event => setIngredientForm(current => ({ ...current, name: event.target.value }))} maxLength={120} required placeholder="e.g. Whole milk" /></label>
        <label>Base unit<select value={ingredientForm.baseUnit} onChange={event => setIngredientForm(current => ({ ...current, baseUnit: event.target.value }))}><option value="G">Grams (g)</option><option value="KG">Kilograms (kg)</option><option value="ML">Millilitres (ml)</option><option value="L">Litres (l)</option><option value="EACH">Each / piece</option></select></label>
        <label>Notes<input value={ingredientForm.notes} onChange={event => setIngredientForm(current => ({ ...current, notes: event.target.value }))} maxLength={500} placeholder="Optional description" /></label>
        <button className="action-button" disabled={Boolean(busy) || loading || !ingredientForm.name.trim()}>{busy === '/staff/inventory/ingredients' ? 'Saving…' : 'Save ingredient'}</button>
      </form>
      <form className="manager-form" onSubmit={createLocation}>
        <div className="panel-heading"><h2>Add stock location</h2><span>Storage setup</span></div>
        <label>Location name<input value={locationForm.name} onChange={event => setLocationForm(current => ({ ...current, name: event.target.value }))} maxLength={120} required placeholder="e.g. Main kitchen" /></label>
        <label>Description<input value={locationForm.description} onChange={event => setLocationForm(current => ({ ...current, description: event.target.value }))} maxLength={500} placeholder="Optional storage details" /></label>
        <button className="action-button" disabled={Boolean(busy) || loading || !locationForm.name.trim()}>{busy === '/staff/inventory/locations' ? 'Saving…' : 'Save location'}</button>
      </form>
    </div>
    {error && <p className="inline-error" role="alert">{error}</p>}
    {notice && <p className="notice-message" role="status">{notice}</p>}
    <InventoryValuation settings={valuationSettings} balances={valuationBalances} onRefresh={onRefresh} loading={loading} />
    <section className="data-panel">
      <div className="panel-heading"><div><h2>Ingredients</h2><p className="table-panel-subtitle">Base units are the standard units for future receipts, counts and recipe quantities.</p></div><span>{ingredients.length} records</span></div>
      {ingredients.length ? ingredients.map(item => <article className="inventory-master-record" key={item.id}>
        <div><strong>{item.name}</strong><small>{item.baseUnit} · {item.active ? 'Active' : 'Inactive'}{item.notes ? ' · ' + item.notes : ''}</small></div>
        <button className="quiet-button" disabled={Boolean(busy) || loading} onClick={() => save('/staff/inventory/ingredients/' + encodeURIComponent(item.id) + '/active', 'PATCH', { active: !item.active }, item.active ? 'Ingredient deactivated.' : 'Ingredient activated.')}>{item.active ? 'Deactivate' : 'Activate'}</button>
      </article>) : <p className="panel-empty">No ingredients have been created yet.</p>}
    </section>
    <section className="data-panel inventory-recipe-panel">
      <div className="panel-heading"><div><h2>Recipes & bill of materials</h2><p className="table-panel-subtitle">Link a menu item to the ingredients used in one batch. Ingredient quantities use each ingredient's canonical base unit.</p></div><span>{recipes.length} saved versions</span></div>
      <form className="manager-form inventory-recipe-form" onSubmit={createRecipe}>
        <label>Menu item<select value={recipeForm.menuItemId} onChange={event => setRecipeForm(current => ({ ...current, menuItemId: event.target.value }))} required>
          <option value="">Select menu item</option>{menuItems.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select></label>
        <label>Recipe yield (portions)<input type="number" min="0.000000001" step="any" value={recipeForm.yieldQuantity} onChange={event => setRecipeForm(current => ({ ...current, yieldQuantity: event.target.value }))} required /><small className="form-hint">How many menu portions this recipe makes. For one drink or dish, enter 1.</small></label>
        <label>Preparation notes<input value={recipeForm.notes} onChange={event => setRecipeForm(current => ({ ...current, notes: event.target.value }))} maxLength={1000} placeholder="Optional preparation or yield notes" /></label>
        <div className="inventory-recipe-lines">
          <div className="panel-heading"><h3>Ingredients for this batch</h3><button type="button" className="quiet-button" onClick={addRecipeLine} disabled={recipeForm.lines.length >= 100 || !activeIngredients.length}>Add ingredient</button></div>
          {recipeForm.lines.map((line, index) => {
            const ingredient = activeIngredients.find(item => item.id === line.ingredientId);
            return <div className="inventory-recipe-line" key={index}>
              <label>Ingredient<select value={line.ingredientId} onChange={event => updateRecipeLine(index, 'ingredientId', event.target.value)} required>
                <option value="">Select ingredient</option>{activeIngredients.map(item => <option key={item.id} value={item.id}>{item.name} ({item.baseUnit})</option>)}
              </select></label>
              <label>Ingredient quantity ({recipeEntryUnit(ingredient?.baseUnit)})<input type="number" min="0.000000001" step="any" value={line.quantityRecipe} onChange={event => updateRecipeLine(index, 'quantityRecipe', event.target.value)} required placeholder={ingredient?.baseUnit === 'KG' || ingredient?.baseUnit === 'G' ? 'e.g. 18' : ingredient?.baseUnit === 'L' || ingredient?.baseUnit === 'ML' ? 'e.g. 250' : 'e.g. 1'} /><small className="form-hint">Enter this recipe amount in {recipeEntryUnit(ingredient?.baseUnit)}. {ingredient?.baseUnit === 'KG' ? 'It is converted to kilograms for stock records (18 g = 0.018 kg).' : ingredient?.baseUnit === 'G' ? 'Stock records also use grams.' : ingredient?.baseUnit === 'L' ? 'It is converted to litres for stock records (250 ml = 0.25 L).' : ingredient?.baseUnit === 'ML' ? 'Stock records also use millilitres.' : 'Count whole items using each.'}</small></label>
              <label>Source stock location<select value={line.stockLocationId} onChange={event => updateRecipeLine(index, 'stockLocationId', event.target.value)} required disabled={!activeLocations.length}><option value="">Select location</option>{activeLocations.map(location => <option key={location.id} value={location.id}>{location.name}</option>)}</select></label>
              <button type="button" className="quiet-button" onClick={() => removeRecipeLine(index)} disabled={recipeForm.lines.length <= 1} aria-label={'Remove ingredient line ' + (index + 1)}>Remove</button>
            </div>;
          })}
        </div>
        <button className="action-button" disabled={Boolean(busy) || loading || !menuItems.length || !activeIngredients.length || !activeLocations.length || recipeForm.lines.some(line => !line.stockLocationId)}>{busy === '/staff/inventory/recipes' ? 'Saving…' : 'Save new recipe version'}</button>
        {!menuItems.length && <small className="form-hint">Create a menu item in Menu management before adding its recipe.</small>}
        {!activeIngredients.length && <small className="form-hint">Create at least one active ingredient first.</small>}
        {!activeLocations.length && <small className="form-hint">Create an active stock location and assign it to every ingredient line before saving a new recipe version.</small>}
      </form>
      <div className="inventory-recipe-history">
        <div className="panel-heading"><h3>Saved recipe versions</h3><span>Newest first · previous versions retained</span></div>
        {recipes.length ? recipes.map(recipe => <article className="inventory-recipe-record" key={recipe.id}>
          <div className="inventory-recipe-record-heading"><div><strong>{recipe.menuItemName}</strong><small>Version {recipe.version} · yields {Number(recipe.yieldQuantity).toLocaleString(undefined, { maximumFractionDigits: 6 })} {recipe.yieldUnit || 'EACH'} · saved by {recipe.createdBy}</small></div><span>{new Date(recipe.createdAt).toLocaleString()}</span></div>
          <ul>{recipe.lines.map(line => <li key={line.id}>{line.ingredientName}: {Number(line.quantityBase).toLocaleString(undefined, { maximumFractionDigits: 6 })} {line.baseUnit} · source: {line.stockLocationName || 'Not assigned (legacy recipe)'}</li>)}</ul>
          {recipe.notes && <p className="table-panel-subtitle">{recipe.notes}</p>}
        </article>) : <p className="panel-empty">No recipes have been saved yet. Add a menu item and active ingredients to create the first BOM.</p>}
      </div>
      <p className="finance-footnote">Recipe versions are append-only. This setup does not deduct stock, calculate theoretical usage, assign purchase costs, or calculate food cost, COGS or profit.</p>
    </section>
    <InventoryRecipeCostEstimates locations={locations} menuItems={menuItems} loading={loading} />
    <section className="data-panel">
      <div className="panel-heading"><div><h2>Stock locations</h2><p className="table-panel-subtitle">Examples include the main kitchen, dry store, refrigerator and freezer.</p></div><span>{locations.length} records</span></div>
      {locations.length ? locations.map(item => <article className="inventory-master-record" key={item.id}>
        <div><strong>{item.name}</strong><small>{item.active ? 'Active' : 'Inactive'}{item.description ? ' · ' + item.description : ''}</small></div>
        <button className="quiet-button" disabled={Boolean(busy) || loading} onClick={() => save('/staff/inventory/locations/' + encodeURIComponent(item.id) + '/active', 'PATCH', { active: !item.active }, item.active ? 'Location deactivated.' : 'Location activated.')}>{item.active ? 'Deactivate' : 'Activate'}</button>
      </article>) : <p className="panel-empty">No stock locations have been created yet.</p>}
    </section>
    <section className="data-panel inventory-stock-panel">
      <div className="panel-heading"><div><h2>Stock on hand</h2><p className="table-panel-subtitle">Live quantities are calculated from the permanent movement ledger and shown in each ingredient's base unit.</p></div><span>{balances.length} ingredient/location balances</span></div>
      {balances.length ? balances.map(balance => <article className="inventory-master-record" key={balance.ingredientId + ':' + balance.locationId}>
        <div><strong>{balance.ingredientName} · {balance.locationName}</strong><small>{Number(balance.onHand).toLocaleString(undefined, { maximumFractionDigits: 6 })} {balance.baseUnit} on hand</small></div>
      </article>) : <p className="panel-empty">No stock has been received or recorded yet.</p>}
    </section>
    <div className="inventory-stock-grid">
      <form className="manager-form inventory-stock-form" onSubmit={receiveStock}>
        <div className="panel-heading"><h2>Receive stock manually</h2><span>Stock in</span></div>
        <p className="form-hint">Record ingredients bought or received outside this application. No supplier, purchase pack or purchase order is required.</p>
        <label>Ingredient<select value={receiptForm.ingredientId} onChange={event => setReceiptForm(current => ({ ...current, ingredientId: event.target.value }))} required>
          <option value="">Select ingredient</option>{activeIngredients.map(item => <option key={item.id} value={item.id}>{item.name} ({item.baseUnit})</option>)}
        </select></label>
        <label>Storage location<select value={receiptForm.locationId} onChange={event => setReceiptForm(current => ({ ...current, locationId: event.target.value }))} required>
          <option value="">Select location</option>{activeLocations.map(location => <option key={location.id} value={location.id}>{location.name}</option>)}
        </select></label>
        <label>Quantity received ({activeIngredients.find(item => item.id === receiptForm.ingredientId)?.baseUnit || 'base unit'})<input type="number" min="0.000001" step="any" value={receiptForm.quantityBase} onChange={event => setReceiptForm(current => ({ ...current, quantityBase: event.target.value }))} required /></label>
        <label>Total receipt value ({receiptBaseCurrency}, optional)<input type="number" min="0.000001" step="0.000001" value={receiptForm.totalValue} onChange={event => setReceiptForm(current => ({ ...current, totalValue: event.target.value }))} placeholder="Leave blank if cost is unknown" /></label>
        <small className="form-hint">Enter the documented total cost in the current inventory base currency. If omitted, physical stock is recorded but no cost is invented and valuation remains incomplete.</small>
        <label>Reference<input value={receiptForm.reference} onChange={event => setReceiptForm(current => ({ ...current, reference: event.target.value }))} maxLength={100} placeholder="Optional receipt or note reference" /></label>
        <label>Reason / note<input value={receiptForm.reason} onChange={event => setReceiptForm(current => ({ ...current, reason: event.target.value }))} maxLength={500} required placeholder="e.g. Manually recorded delivery" /></label>
        <button className="action-button" disabled={Boolean(busy) || loading || !activeIngredients.length || !activeLocations.length || !receiptForm.ingredientId || !receiptForm.locationId || !receiptForm.quantityBase || !receiptForm.reason.trim()}>{busy === '/staff/inventory/manual-receipts' ? 'Recording…' : 'Receive stock'}</button>
        {!activeIngredients.length && <small className="form-hint">Create an active ingredient first.</small>}
        {!activeLocations.length && <small className="form-hint">Create an active stock location first.</small>}
      </form>
      <form className="manager-form inventory-stock-form" onSubmit={recordWaste}>
        <div className="panel-heading"><h2>Record waste</h2><span>Stock out</span></div>
        <label>Ingredient<select value={wasteForm.ingredientId} onChange={event => setWasteForm(current => ({ ...current, ingredientId: event.target.value }))} required>
          <option value="">Select ingredient</option>{activeIngredients.map(item => <option key={item.id} value={item.id}>{item.name} ({item.baseUnit})</option>)}
        </select></label>
        <label>Location<select value={wasteForm.locationId} onChange={event => setWasteForm(current => ({ ...current, locationId: event.target.value }))} required>
          <option value="">Select location</option>{activeLocations.map(location => <option key={location.id} value={location.id}>{location.name}</option>)}
        </select></label>
        <label>Quantity ({activeIngredients.find(item => item.id === wasteForm.ingredientId)?.baseUnit || 'base unit'})<input type="number" min="0.000001" step="any" value={wasteForm.quantityBase} onChange={event => setWasteForm(current => ({ ...current, quantityBase: event.target.value }))} required /></label>
        <label>Reason<input value={wasteForm.reason} onChange={event => setWasteForm(current => ({ ...current, reason: event.target.value }))} maxLength={500} required placeholder="e.g. Spoilage or spillage" /></label>
        <label>Reference<input value={wasteForm.reference} onChange={event => setWasteForm(current => ({ ...current, reference: event.target.value }))} maxLength={100} placeholder="Optional" /></label>
        <button className="action-button" disabled={Boolean(busy) || loading || !activeIngredients.length || !activeLocations.length}>{busy === '/staff/inventory/waste' ? 'Recording…' : 'Record waste'}</button>
      </form>
      <form className="manager-form inventory-stock-form" onSubmit={transferStock}>
        <div className="panel-heading"><h2>Transfer stock</h2><span>Between locations</span></div>
        <label>Ingredient<select value={transferForm.ingredientId} onChange={event => setTransferForm(current => ({ ...current, ingredientId: event.target.value }))} required>
          <option value="">Select ingredient</option>{activeIngredients.map(item => <option key={item.id} value={item.id}>{item.name} ({item.baseUnit})</option>)}
        </select></label>
        <label>From location<select value={transferForm.sourceLocationId} onChange={event => setTransferForm(current => ({ ...current, sourceLocationId: event.target.value }))} required>
          <option value="">Select source</option>{activeLocations.map(location => <option key={location.id} value={location.id}>{location.name}</option>)}
        </select></label>
        <label>To location<select value={transferForm.destinationLocationId} onChange={event => setTransferForm(current => ({ ...current, destinationLocationId: event.target.value }))} required>
          <option value="">Select destination</option>{activeLocations.filter(location => location.id !== transferForm.sourceLocationId).map(location => <option key={location.id} value={location.id}>{location.name}</option>)}
        </select></label>
        <label>Quantity ({activeIngredients.find(item => item.id === transferForm.ingredientId)?.baseUnit || 'base unit'})<input type="number" min="0.000001" step="any" value={transferForm.quantityBase} onChange={event => setTransferForm(current => ({ ...current, quantityBase: event.target.value }))} required /></label>
        <label>Reason<input value={transferForm.reason} onChange={event => setTransferForm(current => ({ ...current, reason: event.target.value }))} maxLength={500} required placeholder="e.g. Replenish service bar" /></label>
        <label>Reference<input value={transferForm.reference} onChange={event => setTransferForm(current => ({ ...current, reference: event.target.value }))} maxLength={100} placeholder="Optional" /></label>
        <button className="action-button" disabled={Boolean(busy) || loading || !activeIngredients.length || activeLocations.length < 2}>{busy === '/staff/inventory/transfers' ? 'Recording…' : 'Transfer stock'}</button>
      </form>
      <form className="manager-form inventory-stock-form" onSubmit={recordStockCount}>
        <div className="panel-heading"><h2>Physical stock count</h2><span>Count adjustment</span></div>
        <label>Ingredient<select value={countForm.ingredientId} onChange={event => setCountForm(current => ({ ...current, ingredientId: event.target.value }))} required>
          <option value="">Select ingredient</option>{activeIngredients.map(item => <option key={item.id} value={item.id}>{item.name} ({item.baseUnit})</option>)}
        </select></label>
        <label>Location<select value={countForm.locationId} onChange={event => setCountForm(current => ({ ...current, locationId: event.target.value }))} required>
          <option value="">Select location</option>{activeLocations.map(location => <option key={location.id} value={location.id}>{location.name}</option>)}
        </select></label>
        <label>Physically counted quantity ({activeIngredients.find(item => item.id === countForm.ingredientId)?.baseUnit || 'base unit'})<input type="number" min="0" step="any" value={countForm.countedQuantityBase} onChange={event => setCountForm(current => ({ ...current, countedQuantityBase: event.target.value }))} required /></label>
        <label>Reason / count reference<input value={countForm.reason} onChange={event => setCountForm(current => ({ ...current, reason: event.target.value }))} maxLength={500} required placeholder="e.g. Weekly count" /></label>
        <button className="action-button" disabled={Boolean(busy) || loading || !activeIngredients.length || !activeLocations.length}>{busy === '/staff/inventory/counts' ? 'Recording…' : 'Save physical count'}</button>
      </form>
    </div>
    <section className="data-panel inventory-stock-panel">
      <div className="panel-heading"><div><h2>Movement history</h2><p className="table-panel-subtitle">Latest 200 immutable stock events, including the staff member and reason recorded.</p></div><span>{movements.length} recent movements</span></div>
      {movements.length ? <div className="inventory-movement-list">{movements.map(movement => {
        const amount = Number(movement.quantityBase);
        const amountLabel = (amount > 0 ? '+' : '') + amount.toLocaleString(undefined, { maximumFractionDigits: 6 }) + ' ' + movement.baseUnit;
        const label = ({ RECEIPT: 'Delivery received', TRANSFER_OUT: 'Transfer out', TRANSFER_IN: 'Transfer in', WASTE: 'Waste', COUNT_ADJUSTMENT: 'Physical count adjustment' })[movement.movementType] || movement.movementType;
        return <article className="inventory-movement-row" key={movement.id}>
          <div><strong>{label} · {movement.ingredientName}</strong><small>{movement.locationName} · {new Date(movement.recordedAt).toLocaleString()} · by {movement.recordedBy}</small>
            <small>{movement.reason || movement.reference || (movement.purchasePackLabel ? movement.purchasePackLabel + ' · ' + movement.supplierName : '')}{movement.countedQuantityBase != null ? ' · Counted: ' + Number(movement.countedQuantityBase).toLocaleString() + ' ' + movement.baseUnit : ''}</small>
            {movement.purchasePriceId && <small>Cost source: {movement.purchasePriceCurrency} {money(movement.purchasePricePerPack)} per pack · effective {movement.purchasePriceEffectiveDate}{movement.purchasePriceInvoiceReference ? ' · ' + movement.purchasePriceInvoiceReference : ''}</small>}
          </div><strong className={amount < 0 ? 'inventory-quantity-negative' : 'inventory-quantity-positive'}>{amountLabel}</strong>
        </article>;
      })}</div> : <p className="panel-empty">Stock movements will appear here after the first delivery, transfer, waste entry or count.</p>}
    </section>
    {usageAnalysis && <section className="data-panel inventory-usage-panel">
      <div className="panel-heading"><div><h2>Theoretical usage & stock variance</h2><p className="table-panel-subtitle">Last 30 business days · {usageAnalysis.fromDate} to {usageAnalysis.toDate} · {usageAnalysis.timeZone}</p></div></div>
      <div className="inventory-usage-metrics">
        <div><strong>{usageAnalysis.completedOrderCount}</strong><span>Completed orders</span></div>
        <div><strong>{usageAnalysis.recipeMappedUnits}</strong><span>Menu units with recipe snapshots</span></div>
        <div><strong>{usageAnalysis.unmappedMenuItemUnits}</strong><span>Units without a recipe snapshot</span></div>
      </div>
      {usageAnalysis.unmappedMenuItemUnits > 0 && <p className="inventory-usage-warning" role="status">{usageAnalysis.unmappedMenuItemUnits} sold menu units cannot be included in theoretical usage because no recipe revision was attached when those orders were placed. Historical orders are not backfilled.</p>}
      <div className="inventory-usage-columns">
        <div><h3>Theoretical ingredient usage</h3><p className="table-panel-subtitle">Estimated from completed sales and the recipe version captured when each order was placed.</p>
          {usageAnalysis.theoreticalUsage?.length ? usageAnalysis.theoreticalUsage.map(row => <article className="inventory-usage-row" key={row.ingredientId}><div><strong>{row.ingredientName}</strong><small>{row.sourceCount} recipe-line contributions</small></div><strong>{Number(row.quantityBase).toLocaleString(undefined, { maximumFractionDigits: 6 })} {row.baseUnit}</strong></article>) : <p className="panel-empty">No recipe-backed completed sales in this period.</p>}
        </div>
        <div><h3>Recorded waste</h3><p className="table-panel-subtitle">Waste events recorded in the movement ledger, shown as positive quantities.</p>
          {usageAnalysis.recordedWaste?.length ? usageAnalysis.recordedWaste.map(row => <article className="inventory-usage-row" key={row.ingredientId + ':' + row.locationId}><div><strong>{row.ingredientName}</strong><small>{row.locationName} · {row.sourceCount} waste entries</small></div><strong>{Number(row.quantityBase).toLocaleString(undefined, { maximumFractionDigits: 6 })} {row.baseUnit}</strong></article>) : <p className="panel-empty">No waste entries recorded in this period.</p>}
        </div>
        <div><h3>Stock-count adjustments</h3><p className="table-panel-subtitle">Net signed adjustment: positive means counted stock exceeded the ledger; negative means a shortage.</p>
          {usageAnalysis.countAdjustments?.length ? usageAnalysis.countAdjustments.map(row => <article className="inventory-usage-row" key={row.ingredientId + ':' + row.locationId}><div><strong>{row.ingredientName}</strong><small>{row.locationName} · {row.sourceCount} count adjustments</small></div><strong className={Number(row.quantityBase) < 0 ? 'inventory-quantity-negative' : 'inventory-quantity-positive'}>{Number(row.quantityBase) > 0 ? '+' : ''}{Number(row.quantityBase).toLocaleString(undefined, { maximumFractionDigits: 6 })} {row.baseUnit}</strong></article>) : <p className="panel-empty">No stock-count adjustments recorded in this period.</p>}
        </div>
      </div>
      <p className="finance-footnote">Theoretical usage is an estimate based on recipe definitions, not an actual stock deduction. Waste and count adjustments are reported separately and are not treated as food cost or profit.</p>
    </section>}
    <p className="finance-footnote">On-hand quantities are derived from the stock movement ledger. Inventory value and moving-average cost are shown only for synchronized, evidence-backed balances. Recipe costs are current theoretical estimates; actual ingredient COGS is posted from eligible completed-order stock issues. Neither figure is a complete profit calculation.</p>
  </div>;
}

function StaffWorkspace({ section, navigate, onPublic }) {
  const configured = isApiConfigured();
  const [state, setState] = useState({ loading: true, data: null, error: null });
  const [refresh, setRefresh] = useState(0);
  const [busyId, setBusyId] = useState(null);
  const [orderTables, setOrderTables] = useState([]);
  const [staffIdentity, setStaffIdentity] = useState(null);
  const [financeTimeZone, setFinanceTimeZone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC');
  const [financeDate, setFinanceDate] = useState(() => localBusinessDate(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'));
  const [financeFromDate, setFinanceFromDate] = useState(() => shiftIsoDate(localBusinessDate(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'), -29));
  const [financeToDate, setFinanceToDate] = useState(() => localBusinessDate(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'));
  const [financePreset, setFinancePreset] = useState('30');
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [setupState, setSetupState] = useState({ loading: false, required: false, error: null });
  const [setupBusy, setSetupBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [completionOrder, setCompletionOrder] = useState(null);
  const [completionPaid, setCompletionPaid] = useState(false);
  const [completionMethod, setCompletionMethod] = useState('CASH');
  const [completionAmount, setCompletionAmount] = useState('');
  const [completionTipAmount, setCompletionTipAmount] = useState('0.00');
  const [completionError, setCompletionError] = useState('');
  const [eyebrow, title, description] = copy[section] || copy.overview;

  useEffect(() => {
    if (section !== 'orders') { setOrderTables([]); return undefined; }
    const controller = new AbortController();
    apiRequest('/staff/tables', { credentials: 'include', signal: controller.signal })
      .then(result => { if (!controller.signal.aborted) setOrderTables(Array.isArray(result) ? result : []); })
      .catch(() => { if (!controller.signal.aborted) setOrderTables([]); });
    return () => controller.abort();
  }, [section, refresh]);

  useEffect(() => {
    if (!configured) {
      setState({ loading: false, data: null, error: null });
      return undefined;
    }
    const controller = new AbortController();
    setState(current => ({ ...current, loading: true, error: null, refreshError: null }));
    const options = { signal: controller.signal, credentials: 'include' };
    apiRequest('/staff/terminals/current', options).then(identity => setStaffIdentity(identity)).catch(() => setStaffIdentity(null));
    let load;
    if (section === 'orders' || section === 'kitchen') load = apiRequest('/staff/orders', options);
    else if (section === 'menu') load = Promise.all([
      apiRequest('/staff/menu/categories', options), apiRequest('/staff/menu/items', options),
    ]).then(([categories, items]) => ({
        categories: Array.isArray(categories) ? categories : [],
        items: Array.isArray(items) ? items : [],
      }));
    else if (section === 'team') load = Promise.all([
      apiRequest('/staff/users', options), apiRequest('/staff/terminals', options),
    ]).then(([users, terminals]) => ({
      users: Array.isArray(users) ? users : [],
      terminals: Array.isArray(terminals) ? terminals : [],
    }));
    else if (section === 'tables') load = Promise.all([apiRequest('/staff/tables', options), apiRequest('/staff/orders', options)]).then(([tables, orders]) => ({ tables: Array.isArray(tables) ? tables : [], orders: Array.isArray(orders) ? orders : [] }));
    else if (section === 'overview') load = apiRequest('/staff/dashboard', options);
    else if (section === 'inventory') load = Promise.all([
      apiRequest('/staff/inventory/ingredients', options), apiRequest('/staff/inventory/locations', options),
      apiRequest('/staff/inventory/balances', options), apiRequest('/staff/inventory/movements', options),
      apiRequest('/staff/menu/items', options), apiRequest('/staff/inventory/recipes', options),
      apiRequest('/staff/inventory/usage-analysis?' + new URLSearchParams({
        fromDate: shiftIsoDate(localBusinessDate(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'), -29),
        toDate: localBusinessDate(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      }).toString(), options),
      apiRequest('/staff/inventory/valuation/settings', options),
      apiRequest('/staff/inventory/valuation/balances', options),
    ]).then(([ingredients, locations, balances, movements, menuItems, recipes, usageAnalysis, valuationSettings, valuationBalances]) => ({
      ingredients: Array.isArray(ingredients) ? ingredients : [],
      locations: Array.isArray(locations) ? locations : [],
      balances: Array.isArray(balances) ? balances : [],
      movements: Array.isArray(movements) ? movements : [],
      menuItems: Array.isArray(menuItems) ? menuItems : [],
      recipes: Array.isArray(recipes) ? recipes : [],
      usageAnalysis,
      valuationSettings,
      valuationBalances: Array.isArray(valuationBalances) ? valuationBalances : [],
    }));
    else if (section === 'finance') {
      const days = inclusiveIsoDays(financeFromDate, financeToDate);
      const comparisonFrom = shiftIsoDate(financeFromDate, -days);
      const comparisonTo = shiftIsoDate(financeFromDate, -1);
      const currentQuery = new URLSearchParams({ fromDate: financeFromDate, toDate: financeToDate, timeZone: financeTimeZone });
      const comparisonQuery = new URLSearchParams({ fromDate: comparisonFrom, toDate: comparisonTo, timeZone: financeTimeZone });
      const dayQuery = new URLSearchParams({ businessDate: financeDate, timeZone: financeTimeZone });
      load = Promise.all([
        apiRequest('/staff/finance/overview?' + currentQuery.toString(), options),
        apiRequest('/staff/finance/overview?' + comparisonQuery.toString(), options),
        apiRequest('/staff/finance/sales-analysis?' + currentQuery.toString(), options),
        apiRequest('/staff/finance/daily-summary?' + dayQuery.toString(), options),
        apiRequest('/staff/finance/closeouts', options),
        apiRequest('/staff/finance/suppliers', options),
        apiRequest('/staff/finance/expenses', options),
        apiRequest('/staff/finance/tax-settings', options),
        apiRequest('/staff/finance/profitability?' + currentQuery.toString(), options),
        apiRequest('/staff/finance/expense-report?' + currentQuery.toString(), options),
      ]).then(([overview, comparison, salesAnalysis, summary, closeouts, suppliers, expenses, taxSettings, profitability, expenseReport]) => ({
        overview, comparison, salesAnalysis, summary, profitability, expenseReport,
        closeouts: Array.isArray(closeouts) ? closeouts : [],
        suppliers: Array.isArray(suppliers) ? suppliers : [],
        expenses: Array.isArray(expenses) ? expenses : [],
        taxSettings,
        comparisonFrom, comparisonTo,
      }));
    }
    else if (section === 'purchasing') load = Promise.all([
      apiRequest('/staff/finance/suppliers', options),
      apiRequest('/staff/purchasing/orders', options),
    ]).then(([suppliers, purchaseOrders]) => ({
      suppliers: Array.isArray(suppliers) ? suppliers : [],
      purchaseOrders: Array.isArray(purchaseOrders) ? purchaseOrders : [],
    }));
    else if (section === 'settings') load = Promise.all([
      apiRequest('/staff/orders', options),
      apiRequest('/staff/settings', options),
    ]).then(([, profile]) => profile);
    load.then(data => {
      if (!controller.signal.aborted) {
        setState({ loading: false, data, dataSection: section, error: null, refreshError: null });
        setLoginError('');
      }
    }).catch(error => {
      if (!controller.signal.aborted) setState(current => current.dataSection === section ? { ...current, loading: false, error: null, refreshError: error } : { loading: false, data: null, dataSection: section, error });
    });
    return () => controller.abort();
  }, [configured, section, refresh, financeDate, financeTimeZone, financeFromDate, financeToDate]);

  useEffect(() => {
    if (section !== 'kitchen') return undefined;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') setRefresh(value => value + 1);
    }, 15000);
    return () => window.clearInterval(timer);
  }, [section]);

  useEffect(() => {
    if (section !== 'tables') return undefined;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') setRefresh(value => value + 1);
    }, 15000);
    return () => window.clearInterval(timer);
  }, [section]);

  useEffect(() => {
    if (section !== 'overview' && section !== 'finance' && section !== 'purchasing') return undefined;
    const timer = window.setInterval(() => setRefresh(value => value + 1), 30000);
    return () => window.clearInterval(timer);
  }, [section]);

  useEffect(() => {
    if (state.error?.status !== 401 || !configured) return undefined;
    const controller = new AbortController();
    setSetupState({ loading: true, required: false, error: null });
    apiRequest('/setup/status', { signal: controller.signal, credentials: 'include' })
      .then(result => {
        if (!controller.signal.aborted) setSetupState({ loading: false, required: Boolean(result?.setupRequired), error: null });
      })
      .catch(error => {
        if (!controller.signal.aborted) setSetupState({ loading: false, required: false, error });
      });
    return () => controller.abort();
  }, [state.error, configured]);

  async function createInitialManager(username, password) {
    setSetupBusy(true);
    setLoginError('');
    try {
      const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
      await apiRequest('/setup/manager', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
        body: JSON.stringify({ username, password }),
      });
      setSetupState({ loading: false, required: false, error: null });
      await signIn(username, password);
    } catch (error) {
      setLoginError(messageFor(error));
    } finally {
      setSetupBusy(false);
    }
  }

  async function signIn(username, password) {
    setLoginBusy(true);
    setLoginError('');
    try {
      const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
      const body = new URLSearchParams({ username, password });
      try {
        await apiRootRequest('/login', {
          method: 'POST', credentials: 'include', redirect: 'manual',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded', [csrf.headerName]: csrf.token },
          body,
        });
      } catch {
        // Spring form login normally responds with a redirect. A manual cross-origin
        // redirect is opaque in browsers; the protected read below verifies the session.
      }
      const verifyPath = section === 'team' || section === 'menu' ? '/staff/users' : '/staff/orders';
      await apiRequest(verifyPath, { credentials: 'include' });
      setNotice('Signed in. Your access has been verified by the café service.');
      setRefresh(value => value + 1);
    } catch (error) {
      setLoginError(error?.status === 401 || error?.status === 403 ? 'The username or password was not accepted, or this account lacks the required role.' : messageFor(error));
    } finally {
      setLoginBusy(false);
    }
  }


  function handleTerminalEnrolled(username) {
    setNotice('This workstation is authorized as ' + username + '. The staff workspace is ready.');
    setRefresh(value => value + 1);
    navigate('orders');
  }

  async function endStaffSession() {
    try {
      const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
      try {
        await apiRequest('/staff/terminals/logout', {
          method: 'POST', credentials: 'include',
          headers: { [csrf.headerName]: csrf.token },
        });
      } catch (terminalError) {
        if (terminalError?.status !== 401) throw terminalError;
      }
      try {
        await apiRootRequest('/logout', {
          method: 'POST', credentials: 'include', redirect: 'manual',
          headers: { [csrf.headerName]: csrf.token },
        });
      } catch { /* Spring logout normally responds with a redirect. */ }
      setState({ loading: false, data: null, error: { status: 401 } });
      setSetupState({ loading: false, required: false, error: null });
      setStaffIdentity(null);
      onPublic();
    } catch (logoutError) {
      setNotice(messageFor(logoutError));
    }
  }

  async function saveCafeProfile(payload) {
    const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
    const updated = await apiRequest('/staff/settings', {
      method: 'PUT', credentials: 'include',
      headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
      body: JSON.stringify(payload),
    });
    setState(current => ({ ...current, loading: false, data: updated, dataSection: 'settings', error: null, refreshError: null }));
    setNotice('Café profile saved successfully.');
    return updated;
  }

  function openOrderCompletion(order) {
    setCompletionOrder(order);
    setCompletionPaid(order.paymentStatus === 'PAID');
    setCompletionMethod('CASH');
    setCompletionTipAmount('0.00');
    setCompletionAmount(String(Number(order.total ?? 0).toFixed(2)));
    setCompletionError('');
  }

  async function updateOrder(id, status, payment = null) {
    setBusyId(id);
    setNotice('');
    try {
      const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
      await apiRequest(`/staff/orders/${encodeURIComponent(id)}/status`, {
        method: 'PATCH', credentials: 'include',
        headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
        body: JSON.stringify({ status, ...(payment ? { payment } : {}) }),
      });
      setNotice(status === 'COMPLETED'
        ? payment?.paid ? 'Order completed and payment recorded.' : 'Order completed. The unpaid balance remains outstanding.'
        : `Order updated to ${statusLabel[status] || status}.`);
      setRefresh(value => value + 1);
      return true;
    } catch (error) {
      setNotice(messageFor(error));
      return false;
    } finally {
      setBusyId(null);
    }
  }


  async function applyOrderDiscount(id, payload) {
    setBusyId(id); setNotice('');
    try {
      const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
      await apiRequest('/staff/orders/' + encodeURIComponent(id) + '/discounts', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
        body: JSON.stringify(payload),
      });
      setNotice('Discount recorded on the order.');
      setRefresh(value => value + 1);
      return true;
    } catch (error) { setNotice(messageFor(error)); return false; }
    finally { setBusyId(null); }
  }

  async function reverseOrderDiscount(id, adjustmentId, payload) {
    setBusyId(id); setNotice('');
    try {
      const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
      await apiRequest('/staff/orders/' + encodeURIComponent(id) + '/discounts/' + encodeURIComponent(adjustmentId) + '/reversal', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
        body: JSON.stringify(payload),
      });
      setNotice('Discount reversal recorded. The original discount remains in the audit history.');
      setRefresh(value => value + 1);
      return true;
    } catch (error) { setNotice(messageFor(error)); return false; }
    finally { setBusyId(null); }
  }

  async function recordOrderRefund(id, payload) {
    setBusyId(id); setNotice('');
    try {
      const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
      await apiRequest('/staff/orders/' + encodeURIComponent(id) + '/refunds', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
        body: JSON.stringify(payload),
      });
      setNotice('Refund recorded. Return the money through the recorded tender method.');
      setRefresh(value => value + 1);
      return true;
    } catch (error) { setNotice(messageFor(error)); return false; }
    finally { setBusyId(null); }
  }

  async function retryInventoryCosting(id) {
    setBusyId(id);
    setNotice('');
    try {
      const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
      const result = await apiRequest(`/staff/orders/${encodeURIComponent(id)}/inventory-costing/retry`, {
        method: 'POST', credentials: 'include',
        headers: { [csrf.headerName]: csrf.token },
      });
      setNotice(result.inventoryCostingStatus === 'POSTED'
        ? 'Inventory costing posted successfully and stock was deducted.'
        : result.inventoryCostingStatus === 'PARTIALLY_COSTED'
          ? `Inventory costing was partially recorded: ${result.inventoryCostingNote || 'Some stock or recipe coverage is incomplete.'}`
          : `Inventory costing is still pending: ${result.inventoryCostingNote || 'Review the recipe, stock and valuation.'}`);
      setRefresh(value => value + 1);
    } catch (error) {
      setNotice(messageFor(error));
    } finally {
      setBusyId(null);
    }
  }

  async function submitOrderCompletion(event) {
    event.preventDefault();
    if (!completionOrder) return;
    const alreadyPaid = completionOrder.paymentStatus === 'PAID';
    let payment = { paid: completionPaid };
    if (completionPaid && !alreadyPaid) {
      const received = Number(completionAmount);
      const total = Number(completionOrder.total);
      const tip = Number(completionTipAmount || 0);
      if (!Number.isFinite(tip) || tip < 0) {
        setCompletionError('Enter a valid non-negative tip amount.');
        return;
      }
      const expected = total + tip;
      if (!Number.isFinite(received) || received <= 0 || !Number.isFinite(expected) || received.toFixed(2) !== expected.toFixed(2)) {
        setCompletionError('The recorded tender must equal the order total plus the tip.');
        return;
      }
      payment = { paid: true, method: completionMethod, amount: received, tipAmount: tip };
    }
    const completed = await updateOrder(completionOrder.id, 'COMPLETED', payment);
    if (completed) setCompletionOrder(null);
  }

  async function createTable(payload) {
    setBusyId('create');
    setNotice('');
    try {
      const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
      await apiRequest('/staff/tables', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
        body: JSON.stringify(payload),
      });
      setNotice('Table added to the floor plan.');
      setRefresh(value => value + 1);
      return true;
    } catch (error) {
      setNotice(messageFor(error));
      return false;
    } finally {
      setBusyId(null);
    }
  }

  async function assignOrderToTable(orderId, tableId) {
    setBusyId(orderId);
    setNotice('');
    try {
      const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
      await apiRequest('/staff/orders/' + encodeURIComponent(orderId) + '/table', {
        method: 'PATCH', credentials: 'include',
        headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
        body: JSON.stringify({ tableId }),
      });
      setNotice('Dine-in order assigned to its table.');
      setRefresh(value => value + 1);
    } catch (error) {
      setNotice(messageFor(error));
    } finally {
      setBusyId(null);
    }
  }

  async function updateTableStatus(id, status) {
    setBusyId(id);
    setNotice('');
    try {
      const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
      await apiRequest('/staff/tables/' + encodeURIComponent(id) + '/status', {
        method: 'PATCH', credentials: 'include',
        headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
        body: JSON.stringify({ status }),
      });
      setNotice('Table status updated to ' + status.toLowerCase() + '.');
      setRefresh(value => value + 1);
    } catch (error) {
      setNotice(messageFor(error));
    } finally {
      setBusyId(null);
    }
  }

  const orders = Array.isArray(state.data) ? state.data : [];
  const needsLogin = state.error?.status === 401;
  const hasCurrentData = state.data !== null && state.dataSection === section;
  const online = !state.error && hasCurrentData;
  return <div className="staff-app">
    <a className="skip-link" href="#workspace-main">Skip to workspace</a>
    <aside className="staff-sidebar">
      <button className="staff-brand" onClick={() => navigate('overview')}><span className="brand-symbol">a</span><span>ai café<small>OPERATIONS</small></span></button>
      <p className="sidebar-label">WORKSPACE</p>
      <nav className="staff-nav" aria-label="Staff workspace navigation">{sections.filter(([id]) => !['finance', 'inventory', 'purchasing'].includes(id) || staffIdentity?.role === 'MANAGER').map(([id, label, icon]) => <button key={id} className={`staff-nav-item ${section === id ? 'active' : ''}`} aria-current={section === id ? 'page' : undefined} onClick={() => navigate(id)}><span className="nav-icon" aria-hidden="true">{icon}</span>{label}</button>)}</nav>
      <div className="sidebar-bottom"><ConnectionPill configured={configured} online={online} /><button className="back-public" onClick={onPublic}>← Public café site</button><button className="back-public terminal-signout" onClick={endStaffSession}>End staff session</button></div>
    </aside>
    <div className="staff-main-column">
      <header className="staff-topbar"><div>AI CAFÉ / OPERATIONS <b>·</b> {title}</div><span>{state.loading ? 'Loading live data…' : online ? 'Connected to café API' : 'Live workspace'}</span></header>
      <main className="staff-content" id="workspace-main" tabIndex={-1}>
        <div className="page-heading"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{description}</p></div><ConnectionPill configured={configured} online={online} /></div>
        {!configured ? <section className="workspace-empty"><h2>Backend URL is not configured</h2><p>Set VITE_API_BASE_URL to your backend API base path and restart the frontend development server.</p></section>
          : state.loading && !hasCurrentData ? <section className="workspace-empty" role="status"><h2>Loading live data…</h2><p>Contacting the café API.</p></section>
          : needsLogin ? setupState.loading ? <section className="workspace-empty" role="status"><h2>Checking café setup…</h2></section> : setupState.required ? <ManagerSetup onSetup={createInitialManager} busy={setupBusy} error={loginError || (setupState.error ? messageFor(setupState.error) : '')} /> : <StaffLogin onLogin={signIn} busy={loginBusy} error={loginError || messageFor(state.error)} />
          : state.error ? <section className="workspace-empty" role="alert"><div className="empty-mark">!</div><p className="eyebrow">SERVICE RESPONSE</p><h2>We couldn’t load this workspace</h2><p>{messageFor(state.error)}</p><button className="action-button" onClick={() => setRefresh(value => value + 1)}>Try again</button></section>
          : section === 'overview' ? <Dashboard data={state.data} onNavigate={navigate} onRefresh={() => setRefresh(value => value + 1)} loading={state.loading} refreshError={state.refreshError} />
          : section === 'inventory' ? <InventoryManagement data={state.data} onRefresh={() => setRefresh(value => value + 1)} loading={state.loading} />
          : section === 'purchasing' ? <PurchasingManagement suppliers={state.data?.suppliers} purchaseOrders={state.data?.purchaseOrders} onRefresh={() => setRefresh(value => value + 1)} loading={state.loading} />
          : section === 'finance' ? <FinanceWorkspace data={state.data} businessDate={financeDate} timeZone={financeTimeZone} fromDate={financeFromDate} toDate={financeToDate} preset={financePreset} onDateChange={setFinanceDate} onFromDateChange={setFinanceFromDate} onToDateChange={value => { setFinanceToDate(value); setFinanceDate(value); }} onPresetChange={setFinancePreset} onTimeZoneChange={setFinanceTimeZone} onRefresh={() => setRefresh(value => value + 1)} loading={state.loading} canManageAccounting={staffIdentity?.role === 'MANAGER'} />
          : section === 'orders' ? <><StaffOrderEntry onCreated={() => setRefresh(value => value + 1)} /><OrderList orders={orders} tables={orderTables} onStatus={updateOrder} onComplete={openOrderCompletion} onRetryCosting={retryInventoryCosting} onDiscount={applyOrderDiscount} onRefund={recordOrderRefund} onReverseDiscount={reverseOrderDiscount} canManageDiscounts={staffIdentity?.role === 'MANAGER'} canManageCosting={staffIdentity?.role === 'MANAGER'} busyId={busyId} onRefresh={() => setRefresh(value => value + 1)} loading={state.loading} refreshError={state.refreshError} /></>
          : section === 'kitchen' ? <KitchenDisplay orders={orders} onStatus={updateOrder} onComplete={openOrderCompletion} busyId={busyId} onRefresh={() => setRefresh(value => value + 1)} loading={state.loading} refreshError={state.refreshError} />
          : section === 'tables' ? <TableManagement tables={Array.isArray(state.data?.tables) ? state.data.tables : []} orders={Array.isArray(state.data?.orders) ? state.data.orders : []} onCreate={createTable} onStatus={updateTableStatus} onAssign={assignOrderToTable} busyId={busyId} />
          : section === 'menu' ? <MenuManagement data={state.data} onRefresh={() => setRefresh(value => value + 1)} />
          : section === 'team' ? <TeamManagement users={Array.isArray(state.data?.users) ? state.data.users : []} terminals={Array.isArray(state.data?.terminals) ? state.data.terminals : []} onRefresh={() => setRefresh(value => value + 1)} onTerminalEnrolled={handleTerminalEnrolled} loading={state.loading} refreshError={state.refreshError} />
          : <CafeSettings profile={state.data} onSave={saveCafeProfile} loading={state.loading} refreshError={state.refreshError} />}
        {completionOrder && <div className="order-completion-backdrop">
          <form className="order-completion-dialog" role="dialog" aria-modal="true" aria-labelledby="order-completion-title" onSubmit={submitOrderCompletion}>
            <p className="eyebrow">ORDER HANDOVER</p>
            <h2 id="order-completion-title">Complete order #{String(completionOrder.id).slice(0, 8)}</h2>
            <p className="order-completion-total">Order total <strong>{money(completionOrder.total)}</strong></p>
            {completionOrder.paymentStatus === 'PAID'
              ? <div className="order-payment-paid"><strong>Payment already recorded</strong><span>{completionOrder.paymentMethod || 'Tender recorded'} · {money(completionOrder.paidAmount ?? completionOrder.total)} · Tip {money(completionOrder.tipAmount || 0)}</span></div>
              : <fieldset className="order-completion-fieldset">
                <legend>Has the café received the payment?</legend>
                <label><input type="radio" name="completion-payment" checked={completionPaid} onChange={() => { setCompletionPaid(true); setCompletionError(''); }} /> Yes, payment received</label>
                <label><input type="radio" name="completion-payment" checked={!completionPaid} onChange={() => { setCompletionPaid(false); setCompletionError(''); }} /> No, complete as unpaid</label>
                {completionPaid && <div className="order-completion-tender">
                  <label>Tip amount<input type="number" min="0" step="0.01" value={completionTipAmount} onChange={event => {
                    const value = event.target.value;
                    setCompletionTipAmount(value);
                    const tip = Number(value);
                    if (Number.isFinite(tip) && tip >= 0) setCompletionAmount((Number(completionOrder.total || 0) + tip).toFixed(2));
                  }} required /></label>
                  <label>Total collected (order + tip)<input type="number" value={completionAmount} readOnly /></label>
                  <label>Tender type<select value={completionMethod} onChange={event => setCompletionMethod(event.target.value)}><option value="CASH">Cash</option><option value="CARD">External card terminal</option><option value="OTHER">Other</option></select></label>
                  <p>Card payments are taken on your external terminal. This app only records the tender; it never processes card details.</p>
                  <p>One full tender is recorded for the order total plus tip. Tips are reported separately from sales; partial and split tenders remain future work.</p>
                </div>}
              </fieldset>}
            {completionError && <p className="inline-error" role="alert">{completionError}</p>}
            <div className="order-completion-actions">
              <button type="button" className="quiet-button" disabled={busyId === completionOrder.id} onClick={() => setCompletionOrder(null)}>Cancel</button>
              <button type="submit" className="action-button" disabled={busyId === completionOrder.id}>{busyId === completionOrder.id ? 'Completing…' : 'Complete order'}</button>
            </div>
          </form>
        </div>}
        {notice && <p className="notice-message" role="status">{notice}</p>}
        <footer className="staff-footer"><span>AI CAFÉ OPERATIONS</span><span>Permissions are enforced by the café backend.</span></footer>
      </main>
    </div>
  </div>;
}

const sectionIds = new Set(sections.map(([id]) => id));

function sectionFromHash() {
  if (!window.location.hash.startsWith('#staff')) return 'public';
  const requested = window.location.hash.split('/')[1] || 'overview';
  return sectionIds.has(requested) ? requested : 'overview';
}

export default function App() {
  const [section, setSection] = useState(sectionFromHash);
  useEffect(() => {
    const sync = () => setSection(sectionFromHash());
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  const navigate = next => { setSection(next); window.location.hash = next === 'public' ? 'home' : `staff/${next}`; };
  return section === 'public' ? <PublicSite onStaff={() => navigate('overview')} /> : <StaffWorkspace section={section} navigate={navigate} onPublic={() => navigate('public')} />;
}

