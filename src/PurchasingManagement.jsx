import { useState } from 'react';
import { apiRequest } from './lib/api.js';

const today = () => new Date().toISOString().slice(0, 10);
const blankLine = () => ({ description: '', quantity: '1', unit: 'EACH', unitPrice: '0.00' });
const blankForm = () => ({ supplierId: '', orderDate: today(), expectedDeliveryDate: '', currency: 'EUR', notes: '', lines: [blankLine()] });
const amount = value => Number.isFinite(Number(value)) ? Number(value).toFixed(2) : '—';

export default function PurchasingManagement({ suppliers = [], purchaseOrders = [], onRefresh, loading = false }) {
  const [form, setForm] = useState(blankForm);
  const [editingId, setEditingId] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [cancellingId, setCancellingId] = useState('');
  const [cancelReason, setCancelReason] = useState('');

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

  const sorted = [...purchaseOrders].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const previewTotal = form.lines.reduce((sum, line) => sum + (Number(line.quantity) || 0) * (Number(line.unitPrice) || 0), 0);

  return <section className="data-panel purchasing-panel">
    <div className="panel-heading">
      <div><p className="eyebrow">SUPPLIER PROCUREMENT</p><h2>Purchase orders</h2><p className="table-panel-subtitle">Prepare supplier orders, keep drafts editable, and record when an order is submitted.</p></div>
      <span>{purchaseOrders.length} orders</span>
    </div>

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

    <div className="purchasing-order-list">
      <div className="purchasing-lines-heading"><h3>Recent purchase orders</h3><span>{sorted.length} records · latest 200</span></div>
      {sorted.length ? sorted.map(order => <article className="purchasing-order-card" key={order.id}>
        <div className="purchasing-order-head">
          <div><strong>{order.supplierName}</strong><small>PO {order.id.slice(0, 8).toUpperCase()} · Ordered {order.orderDate}{order.expectedDeliveryDate ? ' · Expected ' + order.expectedDeliveryDate : ''}</small></div>
          <span className={'purchasing-status purchasing-status-' + order.status.toLowerCase()}>{order.status}</span>
        </div>
        <div className="purchasing-order-lines">{order.lines.map(line => <div key={line.id}><span>{line.description}</span><small>{line.quantity} {line.unit} × {amount(line.unitPrice)} {order.currency}</small><strong>{amount(line.lineTotal)} {order.currency}</strong></div>)}</div>
        <div className="purchasing-order-foot"><span>{order.notes || 'No notes'}</span><strong>Total {amount(order.totalAmount)} {order.currency}</strong></div>
        {order.status === 'DRAFT' && <div className="purchasing-actions">
          <button type="button" className="quiet-button" onClick={() => editOrder(order)} disabled={Boolean(busy)}>Edit draft</button>
          <button type="button" className="action-button" onClick={() => submitOrder(order)} disabled={Boolean(busy)}>Submit order</button>
          <button type="button" className="text-button" onClick={() => { setCancellingId(order.id); setCancelReason(''); }}>Cancel</button>
        </div>}
        {order.status === 'ORDERED' && <div className="purchasing-actions"><button type="button" className="text-button" onClick={() => { setCancellingId(order.id); setCancelReason(''); }} disabled={Boolean(busy)}>Cancel order</button></div>}
        {cancellingId === order.id && <form className="purchasing-cancel-form" onSubmit={cancelOrder}>
          <label>Cancellation reason<input value={cancelReason} maxLength={500} onChange={event => setCancelReason(event.target.value)} required /></label>
          <button className="quiet-button" type="submit" disabled={Boolean(busy) || !cancelReason.trim()}>Confirm cancellation</button>
          <button className="text-button" type="button" onClick={() => setCancellingId('')}>Keep order</button>
        </form>}
        {order.cancellationReason && <p className="finance-footnote">Cancellation reason: {order.cancellationReason}</p>}
      </article>) : <p className="panel-empty">No purchase orders have been created yet.</p>}
    </div>
  </section>;
}
