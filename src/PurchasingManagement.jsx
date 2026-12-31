import { useEffect, useState } from 'react';
import { apiRequest } from './lib/api.js';
import SupplierInvoiceManagement from './SupplierInvoiceManagement.jsx';
import SupplierCreditNoteManagement from './SupplierCreditNoteManagement.jsx';
import SupplierPaymentManagement from './SupplierPaymentManagement.jsx';
import SupplierHistoryPerformance from './SupplierHistoryPerformance.jsx';

const EMPTY_SUPPLIERS = [];
const EMPTY_PURCHASE_ORDERS = [];
const today = () => new Date().toISOString().slice(0, 10);
const localDateTime = () => {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
};
const blankLine = () => ({ description: '', quantity: '1', unit: 'EACH', unitPrice: '0.00' });
const blankForm = () => ({ supplierId: '', orderDate: today(), expectedDeliveryDate: '', currency: 'EUR', notes: '', lines: [blankLine()] });
const blankPackForm = () => ({ supplierId: '', ingredientId: '', packLabel: '', packQuantity: '1', packUnit: 'KG' });
const amount = value => Number.isFinite(Number(value)) ? Number(value).toFixed(2) : '—';
const requestKey = () => globalThis.crypto?.randomUUID?.() || ('receipt-' + Date.now() + '-' + Math.random().toString(36).slice(2));

export default function PurchasingManagement({ suppliers = EMPTY_SUPPLIERS, purchaseOrders = EMPTY_PURCHASE_ORDERS, onRefresh, loading = false }) {
  const [form, setForm] = useState(blankForm);
  const [editingId, setEditingId] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [cancellingId, setCancellingId] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [receivingId, setReceivingId] = useState('');
  const [receiveQuantities, setReceiveQuantities] = useState({});
  const [receiveActualPrices, setReceiveActualPrices] = useState({});
  const [receiveDate, setReceiveDate] = useState(localDateTime);
  const [receiveReference, setReceiveReference] = useState('');
  const [receiveNotes, setReceiveNotes] = useState('');
  const [receiveKey, setReceiveKey] = useState('');
  const [receiveFxRate, setReceiveFxRate] = useState('');
  const [receiveFxDate, setReceiveFxDate] = useState(today());
  const [receiveFxSource, setReceiveFxSource] = useState('');
  const [retryFx, setRetryFx] = useState({});
  const [historyOrderId, setHistoryOrderId] = useState('');
  const [receiptHistory, setReceiptHistory] = useState([]);
  const [historyBusy, setHistoryBusy] = useState('');
  const [inventoryPacks, setInventoryPacks] = useState([]);
  const [inventoryIngredients, setInventoryIngredients] = useState([]);
  const [packForm, setPackForm] = useState(blankPackForm);
  const [inventoryLocations, setInventoryLocations] = useState([]);
  const [inventoryOptionsReady, setInventoryOptionsReady] = useState(false);
  const [inventoryOptionsError, setInventoryOptionsError] = useState(false);
  const [inventoryBaseCurrency, setInventoryBaseCurrency] = useState('EUR');
  const [mappingDrafts, setMappingDrafts] = useState({});

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest('/staff/inventory/purchase-packs', { credentials: 'include' }),
      apiRequest('/staff/inventory/locations', { credentials: 'include' }),
      apiRequest('/staff/inventory/ingredients', { credentials: 'include' }),
      apiRequest('/staff/inventory/valuation/settings', { credentials: 'include' }),
    ]).then(([packs, locations, ingredients, costingSettings]) => {
      if (!active) return;
      setInventoryPacks(Array.isArray(packs) ? packs : []);
      setInventoryLocations(Array.isArray(locations) ? locations : []);
      setInventoryIngredients(Array.isArray(ingredients) ? ingredients : []);
      if (costingSettings?.baseCurrency) setInventoryBaseCurrency(costingSettings.baseCurrency);
      setInventoryOptionsReady(true);
    }).catch(() => {
      if (!active) return;
      setInventoryOptionsError(true);
      setInventoryOptionsReady(true);
    });
    return () => { active = false; };
  }, []);

  async function request(path, method, payload, success) {
    setBusy(path);
    setError('');
    setNotice('');
    try {
      const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
      await apiRequest(path, {
        method, credentials: 'include',
        headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
        body: payload === undefined ? undefined : JSON.stringify(payload),
      });
      setNotice(success);
      onRefresh();
      return true;
    } catch (requestError) {
      setError(requestError?.body?.detail || requestError?.message || 'The purchase order could not be saved.');
      return false;
    } finally {
      setBusy('');
    }
  }

  function updateLine(index, field, value) {
    setForm(current => ({ ...current, lines: current.lines.map((line, i) => i === index ? { ...line, [field]: value } : line) }));
  }

  async function saveOrder(event) {
    event.preventDefault();
    if (!form.supplierId || !form.currency.trim() || !form.lines.length) {
      setError('Choose a supplier, currency and at least one line.');
      return;
    }
    const payload = {
      ...form,
      expectedDeliveryDate: form.expectedDeliveryDate || null,
      currency: form.currency.trim().toUpperCase(),
      lines: form.lines.map(line => ({
        description: line.description.trim(),
        quantity: line.quantity,
        unit: line.unit.trim(),
        unitPrice: line.unitPrice,
      })),
    };
    const path = editingId ? '/staff/purchasing/orders/' + encodeURIComponent(editingId) : '/staff/purchasing/orders';
    const saved = await request(path, editingId ? 'PUT' : 'POST', payload, editingId ? 'Draft purchase order updated.' : 'Draft purchase order created.');
    if (saved) {
      setForm(blankForm());
      setEditingId('');
    }
  }

  function editOrder(order) {
    if (order.status !== 'DRAFT') return;
    setEditingId(order.id);
    setForm({
      supplierId: order.supplierId,
      orderDate: order.orderDate,
      expectedDeliveryDate: order.expectedDeliveryDate || '',
      currency: order.currency,
      notes: order.notes || '',
      lines: order.lines.map(line => ({ description: line.description, quantity: String(line.quantity), unit: line.unit, unitPrice: String(line.unitPrice) })),
    });
    setError('');
    setNotice('Editing draft ' + order.id.slice(0, 8) + '.');
    window.scrollTo({ top: document.querySelector('.purchasing-panel')?.getBoundingClientRect().top + window.scrollY - 24 || 0, behavior: 'smooth' });
  }

  async function submitOrder(order) {
    const saved = await request('/staff/purchasing/orders/' + encodeURIComponent(order.id) + '/submit', 'POST', undefined, 'Purchase order submitted.');
    if (saved && editingId === order.id) { setEditingId(''); setForm(blankForm()); }
  }

  async function cancelOrder(event) {
    event.preventDefault();
    if (!cancelReason.trim()) { setError('Enter a cancellation reason.'); return; }
    const saved = await request('/staff/purchasing/orders/' + encodeURIComponent(cancellingId) + '/cancel', 'POST', { reason: cancelReason.trim() }, 'Purchase order cancelled.');
    if (saved) { setCancellingId(''); setCancelReason(''); }
  }

  function openReceiving(order) {
    setReceivingId(order.id);
    setReceiveQuantities(Object.fromEntries(order.lines.map(line => [line.id, String(line.outstandingQuantity ?? line.quantity)])));
    setReceiveActualPrices({});
    setReceiveDate(localDateTime());
    setReceiveReference('');
    setReceiveNotes('');
    setReceiveKey(requestKey());
    setReceiveFxRate('');
    setReceiveFxDate(today());
    setReceiveFxSource('');
    setError('');
  }

  async function receiveDelivery(event) {
    event.preventDefault();
    const order = purchaseOrders.find(item => item.id === receivingId);
    if (!order) return;
    const lines = order.lines.map(line => ({
      purchaseOrderLineId: line.id,
      quantity: receiveQuantities[line.id] || '0',
      actualUnitPrice: receiveActualPrices[line.id]?.trim() ? Number(receiveActualPrices[line.id]) : null,
    })).filter(line => Number(line.quantity) > 0);
    if (!lines.length) { setError('Enter a delivered quantity for at least one line.'); return; }
    const payload = {
      requestKey: receiveKey,
      receivedAt: receiveDate ? new Date(receiveDate).toISOString() : null,
      reference: receiveReference.trim() || null,
      notes: receiveNotes.trim() || null,
      lines,
      exchangeRateToBase: receiveFxRate.trim() ? Number(receiveFxRate) : null,
      exchangeRateDate: receiveFxRate.trim() ? (receiveFxDate || null) : null,
      exchangeRateSource: receiveFxRate.trim() ? (receiveFxSource.trim() || null) : null,
    };
    const saved = await request('/staff/purchasing/orders/' + encodeURIComponent(receivingId) + '/receipts', 'POST', payload, 'Delivery recorded. Received and outstanding quantities have been refreshed.');
    if (saved) {
      const completedOrderId = receivingId;
      setReceivingId('');
      setReceiveKey('');
      setReceiveQuantities({});
      setReceiveActualPrices({});
      setHistoryOrderId(completedOrderId);
      try {
        const result = await apiRequest('/staff/purchasing/orders/' + encodeURIComponent(completedOrderId) + '/receipts', { credentials: 'include' });
        setReceiptHistory(Array.isArray(result) ? result : []);
      } catch {
        setReceiptHistory([]);
      }
    }
  }

  async function retryInventoryPosting(order, receipt, line) {
    const draft = retryFx[line.id] || {};
    const payload = {
      actualUnitPrice: draft.actualUnitPrice?.trim() ? Number(draft.actualUnitPrice) : null,
      exchangeRateToBase: draft.rate?.trim() ? Number(draft.rate) : null,
      exchangeRateDate: draft.rate?.trim() ? (draft.date || null) : null,
      exchangeRateSource: draft.rate?.trim() ? (draft.source?.trim() || null) : null,
    };
    const saved = await request(
      '/staff/purchasing/orders/' + encodeURIComponent(order.id) + '/receipts/' + encodeURIComponent(receipt.id)
        + '/lines/' + encodeURIComponent(line.id) + '/inventory-posting/retry',
      'POST',
      payload,
      'Inventory posting retry completed.',
    );
    if (saved) {
      try {
        const result = await apiRequest('/staff/purchasing/orders/' + encodeURIComponent(order.id) + '/receipts', { credentials: 'include' });
        setReceiptHistory(Array.isArray(result) ? result : []);
      } catch (requestError) {
        setError(requestError?.body?.detail || requestError?.message || 'Could not refresh delivery history.');
      }
    }
  }

  async function toggleHistory(order) {
    if (historyOrderId === order.id) {
      setHistoryOrderId('');
      return;
    }
    setHistoryOrderId(order.id);
    setHistoryBusy(order.id);
    setError('');
    try {
      const result = await apiRequest('/staff/purchasing/orders/' + encodeURIComponent(order.id) + '/receipts', { credentials: 'include' });
      setReceiptHistory(Array.isArray(result) ? result : []);
    } catch (requestError) {
      setError(requestError?.body?.detail || requestError?.message || 'Receiving history could not be loaded.');
      setHistoryOrderId('');
    } finally {
      setHistoryBusy('');
    }
  }

  async function saveInventoryMapping(order, line) {
    const draft = mappingDrafts[line.id] || {};
    const purchasePackId = draft.purchasePackId ?? line.inventoryPurchasePackId ?? '';
    const locationId = draft.locationId ?? line.inventoryLocationId ?? '';
    if (Boolean(purchasePackId) !== Boolean(locationId)) {
      setError('Choose both a supplier purchase pack and a stock location, or clear both.');
      return;
    }
    await request(
      '/staff/purchasing/orders/' + encodeURIComponent(order.id) + '/lines/' + encodeURIComponent(line.id) + '/inventory-mapping',
      'PUT',
      { purchasePackId: purchasePackId || null, locationId: locationId || null },
      purchasePackId ? 'Inventory link saved. Future deliveries will add the received quantity to the selected stock location.' : 'Inventory link cleared.',
    );
  }

  async function createPurchasePack(event) {
    event.preventDefault();
    if (!packForm.supplierId || !packForm.ingredientId || !packForm.packLabel.trim() || !(Number(packForm.packQuantity) > 0)) {
      setError('Choose a supplier and ingredient, then enter a pack label and positive quantity.');
      return;
    }
    const saved = await request('/staff/inventory/purchase-packs', 'POST', {
      supplierId: packForm.supplierId,
      ingredientId: packForm.ingredientId,
      packLabel: packForm.packLabel.trim(),
      packQuantity: packForm.packQuantity,
      packUnit: packForm.packUnit,
    }, 'Supplier purchase pack created.');
    if (saved) {
      setPackForm(blankPackForm());
      try {
        const refreshed = await apiRequest('/staff/inventory/purchase-packs', { credentials: 'include' });
        setInventoryPacks(Array.isArray(refreshed) ? refreshed : []);
      } catch {
        setInventoryOptionsError(true);
      }
    }
  }

  function packUnitsFor(ingredientId) {
    const ingredient = inventoryIngredients.find(item => item.id === ingredientId);
    const unit = String(ingredient?.baseUnit || '').toUpperCase();
    if (unit === 'G' || unit === 'KG') return ['G', 'KG'];
    if (unit === 'ML' || unit === 'L') return ['ML', 'L'];
    if (unit === 'EACH') return ['EACH'];
    return [];
  }

  const sorted = [...purchaseOrders].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const previewTotal = form.lines.reduce((sum, line) => sum + (Number(line.quantity) || 0) * (Number(line.unitPrice) || 0), 0);

  return <section className="data-panel purchasing-panel">
    <div className="panel-heading">
      <div><p className="eyebrow">SUPPLIER PROCUREMENT</p><h2>Purchase orders</h2><p className="table-panel-subtitle">Prepare supplier orders, record deliveries, post mapped stock to Inventory and track outstanding quantities.</p></div>
      <span>{purchaseOrders.length} orders</span>
    </div>

    {inventoryOptionsReady && !inventoryOptionsError && <section className="purchasing-pack-panel">
      <div className="purchasing-form-heading"><div><h3>Supplier purchase packs</h3><p className="table-panel-subtitle">Define supplier pack sizes for Inventory ingredients. Mapped deliveries post stock to the selected location.</p></div><span>{inventoryPacks.length} packs</span></div>
      {inventoryIngredients.length && suppliers.some(item => item.active) ? <form className="purchasing-pack-form" onSubmit={createPurchasePack}>
        <label>Supplier<select value={packForm.supplierId} onChange={event => setPackForm(current => ({ ...current, supplierId: event.target.value }))} required>
          <option value="">Choose supplier…</option>{suppliers.filter(item => item.active).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select></label>
        <label>Inventory ingredient<select value={packForm.ingredientId} onChange={event => {
          const ingredientId = event.target.value;
          const units = packUnitsFor(ingredientId);
          setPackForm(current => ({ ...current, ingredientId, packUnit: units[0] || '' }));
        }} required>
          <option value="">Choose ingredient…</option>{inventoryIngredients.filter(item => item.active).map(item => <option key={item.id} value={item.id}>{item.name} ({item.baseUnit})</option>)}
        </select></label>
        <label>Pack label<input value={packForm.packLabel} maxLength={120} onChange={event => setPackForm(current => ({ ...current, packLabel: event.target.value }))} placeholder="e.g. 1 kg bag" required /></label>
        <label>Pack quantity<input type="number" min="0.000001" step="0.000001" value={packForm.packQuantity} onChange={event => setPackForm(current => ({ ...current, packQuantity: event.target.value }))} required /></label>
        <label>Pack unit<select value={packForm.packUnit} onChange={event => setPackForm(current => ({ ...current, packUnit: event.target.value }))} required>
          {packUnitsFor(packForm.ingredientId).map(unit => <option key={unit} value={unit}>{unit}</option>)}
        </select></label>
        <button className="quiet-button" type="submit" disabled={Boolean(busy) || !packForm.supplierId || !packForm.ingredientId || !packForm.packLabel.trim() || !packUnitsFor(packForm.ingredientId).length}>Create purchase pack</button>
      </form> : <p className="finance-footnote">Add an active supplier and at least one active Inventory ingredient to define supplier packs. Purchasing orders and receiving remain available without this setup.</p>}
    </section>}
    {inventoryOptionsReady && inventoryOptionsError && <p className="finance-footnote">Inventory purchase-pack setup is unavailable. You can still create and receive purchase orders without Inventory.</p>}

    <form className="purchasing-form" onSubmit={saveOrder}>
      <div className="purchasing-form-heading"><h3>{editingId ? 'Edit draft purchase order' : 'Create purchase order'}</h3>{editingId && <button className="text-button" type="button" onClick={() => { setEditingId(''); setForm(blankForm()); }}>Stop editing</button>}</div>
      <div className="purchasing-fields">
        <label>Supplier<select value={form.supplierId} onChange={event => setForm(current => ({ ...current, supplierId: event.target.value }))} required>
          <option value="">Choose supplier…</option>{suppliers.filter(item => item.active).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select></label>
        <label>Order date<input type="date" value={form.orderDate} onChange={event => setForm(current => ({ ...current, orderDate: event.target.value }))} required /></label>
        <label>Expected delivery<input type="date" value={form.expectedDeliveryDate} onChange={event => setForm(current => ({ ...current, expectedDeliveryDate: event.target.value }))} /></label>
        <label>Currency (ISO 4217)<input value={form.currency} onChange={event => setForm(current => ({ ...current, currency: event.target.value.toUpperCase() }))} minLength={3} maxLength={3} pattern="[A-Z]{3}" required /></label>
        <label className="purchasing-notes">Notes<textarea rows="2" maxLength={1000} value={form.notes} onChange={event => setForm(current => ({ ...current, notes: event.target.value }))} /></label>
      </div>
      <div className="purchasing-lines-heading"><h3>Order lines</h3><button className="quiet-button" type="button" onClick={() => setForm(current => ({ ...current, lines: [...current.lines, blankLine()] }))} disabled={form.lines.length >= 100}>Add line</button></div>
      <div className="purchasing-lines">
        {form.lines.map((line, index) => <div className="purchasing-line" key={index}>
          <label>Description<input value={line.description} maxLength={200} onChange={event => updateLine(index, 'description', event.target.value)} required /></label>
          <label>Quantity<input type="number" min="0.000001" step="0.000001" value={line.quantity} onChange={event => updateLine(index, 'quantity', event.target.value)} required /></label>
          <label>Unit<input value={line.unit} maxLength={30} onChange={event => updateLine(index, 'unit', event.target.value)} required placeholder="KG, BAG, EACH…" /></label>
          <label>Unit price<input type="number" min="0" step="0.01" value={line.unitPrice} onChange={event => updateLine(index, 'unitPrice', event.target.value)} required /></label>
          <strong>{amount((Number(line.quantity) || 0) * (Number(line.unitPrice) || 0))} {form.currency || ''}</strong>
          <button type="button" className="text-button" onClick={() => setForm(current => ({ ...current, lines: current.lines.filter((_, i) => i !== index) }))} disabled={form.lines.length === 1} aria-label={'Remove line ' + (index + 1)}>Remove</button>
        </div>)}
      </div>
      <div className="purchasing-total"><span>Estimated order total (server-calculated on save)</span><strong>{amount(previewTotal)} {form.currency}</strong></div>
      <p className="finance-footnote">Lines are free-description entries and do not require Inventory. Tax is not estimated here; record supplier invoice tax on the invoice/bill when received.</p>
      <button className="action-button" type="submit" disabled={Boolean(busy) || loading || !suppliers.some(item => item.id === form.supplierId && item.active)}>
        {busy ? 'Saving…' : editingId ? 'Save draft changes' : 'Create draft'}
      </button>
    </form>

    {error && <p className="inline-error" role="alert">{error}</p>}
    {notice && <p className="notice-message" role="status">{notice}</p>}

    <SupplierInvoiceManagement purchaseOrders={purchaseOrders} onRefresh={onRefresh} loading={loading} />
    <SupplierCreditNoteManagement purchaseOrders={purchaseOrders} onRefresh={onRefresh} loading={loading} />
    <SupplierPaymentManagement purchaseOrders={purchaseOrders} onRefresh={onRefresh} loading={loading} />
    <SupplierHistoryPerformance suppliers={suppliers} loading={loading} />

    <div className="purchasing-order-list">
      <div className="purchasing-lines-heading"><h3>Recent purchase orders</h3><span>{sorted.length} records · latest 200</span></div>
      {sorted.length ? sorted.map(order => {
        const receivingStatus = order.receivingStatus || 'NOT_RECEIVED';
        const outstandingTotal = order.lines.reduce((sum, line) => sum + Number(line.outstandingQuantity ?? line.quantity), 0);
        return <article className="purchasing-order-card" key={order.id}>
          <div className="purchasing-order-head">
            <div><strong>{order.supplierName}</strong><small>PO {order.id.slice(0, 8).toUpperCase()} · Ordered {order.orderDate}{order.expectedDeliveryDate ? ' · Expected ' + order.expectedDeliveryDate : ''}</small></div>
            <div className="purchasing-status-group"><span className={'purchasing-status purchasing-status-' + order.status.toLowerCase()}>{order.status}</span>{order.status === 'ORDERED' && <span className={'purchasing-status purchasing-receiving-' + receivingStatus.toLowerCase()}>{receivingStatus.replaceAll('_', ' ')}</span>}</div>
          </div>
          <div className="purchasing-order-lines">{order.lines.map(line => {
            const received = Number(line.receivedQuantity || 0);
            const outstanding = Number(line.outstandingQuantity ?? line.quantity);
            const matchingPacks = inventoryPacks.filter(pack => pack.active && pack.supplierId === order.supplierId && String(pack.packUnit).toUpperCase() === String(line.unit).toUpperCase());
            const activeLocations = inventoryLocations.filter(location => location.active);
            const draft = mappingDrafts[line.id] || {};
            const selectedPackId = draft.purchasePackId ?? line.inventoryPurchasePackId ?? '';
            const selectedLocationId = draft.locationId ?? line.inventoryLocationId ?? '';
            return <div key={line.id}>
              <span>{line.description}<small className="purchasing-received-note">Received {received} / {line.quantity} {line.unit} · Outstanding {outstanding} {line.unit}</small>
                {line.inventoryPurchasePackId && <small className="purchasing-received-note">Inventory link: {line.inventoryIngredientName} · {line.inventoryPackLabel} · {line.inventoryLocationName}</small>}
              </span><small>{line.quantity} {line.unit} × {amount(line.unitPrice)} {order.currency}</small><strong>{amount(line.lineTotal)} {order.currency}</strong>
              {inventoryOptionsReady && (order.status === 'DRAFT' || order.status === 'ORDERED') && received === 0 && <div className="purchasing-inventory-mapping">
                {inventoryOptionsError ? <small>Inventory link options are unavailable. Purchase orders and delivery records continue to work without Inventory.</small> : <>
                  <label>Inventory purchase pack
                    <select value={selectedPackId} onChange={event => setMappingDrafts(current => ({ ...current, [line.id]: { ...current[line.id], purchasePackId: event.target.value } }))}>
                      <option value="">Not linked</option>
                      {matchingPacks.map(pack => <option key={pack.id} value={pack.id}>{pack.ingredientName} · {pack.packLabel} ({pack.packQuantity} {pack.packUnit})</option>)}
                      {line.inventoryPurchasePackId && !matchingPacks.some(pack => pack.id === line.inventoryPurchasePackId) && <option value={line.inventoryPurchasePackId}>{line.inventoryIngredientName} · {line.inventoryPackLabel} (existing link)</option>}
                    </select>
                  </label>
                  <label>Stock location
                    <select value={selectedLocationId} onChange={event => setMappingDrafts(current => ({ ...current, [line.id]: { ...current[line.id], locationId: event.target.value } }))}>
                      <option value="">Not linked</option>
                      {activeLocations.map(location => <option key={location.id} value={location.id}>{location.name}</option>)}
                      {line.inventoryLocationId && !activeLocations.some(location => location.id === line.inventoryLocationId) && <option value={line.inventoryLocationId}>{line.inventoryLocationName} (existing link)</option>}
                    </select>
                  </label>
                  <button type="button" className="text-button" onClick={() => saveInventoryMapping(order, line)} disabled={Boolean(busy) || !matchingPacks.length && !line.inventoryPurchasePackId || !activeLocations.length && !line.inventoryLocationId}>Save inventory link</button>
                  <small>Optional. The pack must belong to this supplier and use the same unit as the order line. Mapped deliveries post stock to the selected location when the delivery is recorded.</small>
                </>}
              </div>}
              {inventoryOptionsReady && received > 0 && !line.inventoryPurchasePackId && <small className="purchasing-received-note">Inventory link unavailable for this line because a delivery has already been recorded.</small>}
            </div>;
          })}</div>
          <div className="purchasing-order-foot"><span>{order.notes || 'No notes'}</span><strong>Total {amount(order.totalAmount)} {order.currency}</strong></div>
          {order.status === 'DRAFT' && <div className="purchasing-actions">
            <button type="button" className="quiet-button" onClick={() => editOrder(order)} disabled={Boolean(busy)}>Edit draft</button>
            <button type="button" className="action-button" onClick={() => submitOrder(order)} disabled={Boolean(busy)}>Submit order</button>
            <button type="button" className="text-button" onClick={() => { setCancellingId(order.id); setCancelReason(''); }}>Cancel</button>
          </div>}
          {order.status === 'ORDERED' && <div className="purchasing-actions">
            {outstandingTotal > 0 && <button type="button" className="action-button" onClick={() => openReceiving(order)} disabled={Boolean(busy)}>Record delivery</button>}
            <button type="button" className="quiet-button" onClick={() => toggleHistory(order)} disabled={historyBusy === order.id}>{historyBusy === order.id ? 'Loading history…' : historyOrderId === order.id ? 'Hide receiving history' : 'Receiving history'}</button>
            {receivingStatus === 'NOT_RECEIVED' && <button type="button" className="text-button" onClick={() => { setCancellingId(order.id); setCancelReason(''); }} disabled={Boolean(busy)}>Cancel order</button>}
          </div>}
          {cancellingId === order.id && <form className="purchasing-cancel-form" onSubmit={cancelOrder}>
            <label>Cancellation reason<input value={cancelReason} maxLength={500} onChange={event => setCancelReason(event.target.value)} required /></label>
            <button className="quiet-button" type="submit" disabled={Boolean(busy) || !cancelReason.trim()}>Confirm cancellation</button>
            <button className="text-button" type="button" onClick={() => setCancellingId('')}>Keep order</button>
          </form>}
          {receivingId === order.id && <form className="purchasing-receive-form" onSubmit={receiveDelivery}>
            <div className="purchasing-form-heading"><h3>Record supplier delivery</h3><button className="text-button" type="button" onClick={() => setReceivingId('')}>Close</button></div>
            <p className="finance-footnote">Enter only the quantities physically delivered now. For Inventory valuation, enter the actual supplier unit cost, not the planned Purchase Order price. If the actual cost is not known yet, leave it blank; stock will still be received and valuation can be completed later.</p>
            <div className="purchasing-receive-fields">
              <label>Received at<input type="datetime-local" value={receiveDate} onChange={event => setReceiveDate(event.target.value)} /></label>
              <label>Delivery note / reference<input value={receiveReference} maxLength={120} onChange={event => setReceiveReference(event.target.value)} placeholder="Optional delivery note number" /></label>
              <label>Notes<input value={receiveNotes} maxLength={1000} onChange={event => setReceiveNotes(event.target.value)} placeholder="Optional condition or discrepancy notes" /></label>
            </div>
            {order.currency !== inventoryBaseCurrency && <div className="purchasing-fx-fields">
              <strong>Foreign-currency inventory valuation</strong>
              <p className="finance-footnote">Inventory base currency is {inventoryBaseCurrency}. Enter a documented rate from {order.currency} to {inventoryBaseCurrency}. If omitted, delivered stock is still recorded but remains unvalued until evidence is supplied.</p>
              <label>Exchange rate ({order.currency} → {inventoryBaseCurrency})<input type="number" min="0.000000000001" step="0.000000000001" value={receiveFxRate} onChange={event => setReceiveFxRate(event.target.value)} placeholder="e.g. 0.92" /></label>
              <label>Rate date<input type="date" value={receiveFxDate} onChange={event => setReceiveFxDate(event.target.value)} /></label>
              <label>Rate source / evidence<input value={receiveFxSource} maxLength={200} onChange={event => setReceiveFxSource(event.target.value)} placeholder="Invoice, bank rate or documented source" /></label>
            </div>}
            <div className="purchasing-receive-lines">{order.lines.filter(line => Number(line.outstandingQuantity ?? line.quantity) > 0).map(line => <div className="purchasing-receive-line" key={line.id}>
              <span><strong>{line.description}</strong><small>Outstanding: {line.outstandingQuantity ?? line.quantity} {line.unit} of {line.quantity} {line.unit}</small></span>
              <label>Delivered quantity<input aria-label={'Delivered quantity for ' + line.description} type="number" min="0" max={line.outstandingQuantity ?? line.quantity} step="0.000001" value={receiveQuantities[line.id] ?? '0'} onChange={event => setReceiveQuantities(current => ({ ...current, [line.id]: event.target.value }))} /></label>
              {line.inventoryPurchasePackId && <label>Actual unit cost ({order.currency})<input aria-label={'Actual unit cost for ' + line.description} type="number" min="0.000001" step="0.000001" value={receiveActualPrices[line.id] ?? ''} onChange={event => setReceiveActualPrices(current => ({ ...current, [line.id]: event.target.value }))} placeholder="Optional; leave blank if unknown" /></label>}
            </div>)}</div>
            <div className="purchasing-actions"><button className="action-button" type="submit" disabled={Boolean(busy) || !order.lines.some(line => Number(receiveQuantities[line.id]) > 0)}>{busy ? 'Recording…' : 'Save delivery'}</button><button className="text-button" type="button" onClick={() => setReceivingId('')}>Cancel</button></div>
            <small className="finance-footnote">A retry after a network interruption uses the same request key, preventing duplicate receiving records.</small>
          </form>}
          {historyOrderId === order.id && <div className="purchasing-history">
            <h3>Delivery history</h3>
            {receiptHistory.length ? receiptHistory.map(receipt => <article className="purchasing-history-entry" key={receipt.id}>
              <div><strong>{receipt.reference || 'Delivery receipt'}</strong><small>{new Date(receipt.receivedAt).toLocaleString()} · Recorded by {receipt.createdBy}</small>{receipt.notes && <small>{receipt.notes}</small>}</div>
              <ul>{receipt.lines.map(line => <li key={line.id || line.purchaseOrderLineId}>
                <strong>{line.description}: {line.receivedQuantity} {line.unit}</strong>
                {line.actualUnitPrice != null && <small className="purchasing-inventory-status">Actual supplier unit cost recorded: {amount(line.actualUnitPrice)} {order.currency}</small>}
                <small className="purchasing-inventory-status">Inventory: {String(line.inventoryPostingStatus || 'NOT_LINKED').replaceAll('_', ' ').toLowerCase()}</small>
                {line.inventoryPostedQuantityBase != null && <small className="purchasing-inventory-status">Stock added: {line.inventoryPostedQuantityBase} base units</small>}
                {line.inventoryBaseValue != null && <small className="purchasing-inventory-status">Valued at {amount(line.inventoryBaseValue)} {line.inventoryBaseCurrency}</small>}
                {line.inventoryPostingNote && <small className="purchasing-inventory-status">{line.inventoryPostingNote}</small>}
                {(line.inventoryPostingStatus === 'POSTED_UNVALUED' || line.inventoryPostingStatus === 'FAILED' || line.inventoryPostingStatus === 'PENDING') && <div className="purchasing-fx-retry">
                  <label>Actual unit cost ({order.currency})<input type="number" min="0.000001" step="0.000001" value={retryFx[line.id]?.actualUnitPrice || ''} onChange={event => setRetryFx(current => ({ ...current, [line.id]: { ...current[line.id], actualUnitPrice: event.target.value } }))} placeholder={line.actualUnitPrice ?? 'Enter documented cost'} /></label>
                  {order.currency !== inventoryBaseCurrency && <><label>Exchange rate ({order.currency} → {inventoryBaseCurrency})<input type="number" min="0.000000000001" step="0.000000000001" value={retryFx[line.id]?.rate || ''} onChange={event => setRetryFx(current => ({ ...current, [line.id]: { ...current[line.id], rate: event.target.value } }))} placeholder="Documented rate" /></label>
                    <label>Rate date<input type="date" value={retryFx[line.id]?.date || today()} onChange={event => setRetryFx(current => ({ ...current, [line.id]: { ...current[line.id], date: event.target.value } }))} /></label>
                    <label>Rate source<input value={retryFx[line.id]?.source || ''} maxLength={200} onChange={event => setRetryFx(current => ({ ...current, [line.id]: { ...current[line.id], source: event.target.value } }))} placeholder="Invoice or rate source" /></label></>}
                  <button type="button" className="text-button" onClick={() => retryInventoryPosting(order, receipt, line)} disabled={Boolean(busy)}>Retry Inventory posting / valuation</button>
                </div>}
              </li>)}</ul>
            </article>) : <p className="panel-empty">No deliveries recorded for this order yet.</p>}
          </div>}
          {order.cancellationReason && <p className="finance-footnote">Cancellation reason: {order.cancellationReason}</p>}
        </article>;
      }) : <p className="panel-empty">No purchase orders have been created yet.</p>}
    </div>
  </section>;
}
