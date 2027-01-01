import { useEffect, useState } from 'react';
import { apiRequest } from './lib/api.js';

const EMPTY_PURCHASE_ORDERS = [];
const today = () => new Date().toISOString().slice(0, 10);
const amount = value => Number.isFinite(Number(value)) ? Number(value).toFixed(2) : '—';
const blankInvoice = () => ({
  purchaseOrderId: '', invoiceNumber: '', invoiceDate: today(), dueDate: '',
  taxAmount: '', taxTreatment: 'NONE', notes: '', lines: [],
});

export default function SupplierInvoiceManagement({ purchaseOrders = EMPTY_PURCHASE_ORDERS, onRefresh, loading = false }) {
  const [invoices, setInvoices] = useState([]);
  const [form, setForm] = useState(blankInvoice);
  const [editingId, setEditingId] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadInvoices() {
    try {
      const result = await apiRequest('/staff/purchasing/invoices', { credentials: 'include' });
      setInvoices(Array.isArray(result) ? result : []);
    } catch (requestError) {
      setError(requestError?.body?.detail || requestError?.message || 'Supplier invoices could not be loaded.');
    }
  }

  useEffect(() => {
    let active = true;
    apiRequest('/staff/purchasing/invoices', { credentials: 'include' })
      .then(result => { if (active) setInvoices(Array.isArray(result) ? result : []); })
      .catch(requestError => {
        if (active) setError(requestError?.body?.detail || requestError?.message || 'Supplier invoices could not be loaded.');
      });
    return () => { active = false; };
  }, [purchaseOrders]);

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
      onRefresh?.();
      await loadInvoices();
      return true;
    } catch (requestError) {
      setError(requestError?.body?.detail || requestError?.message || 'Supplier invoice could not be saved.');
      return false;
    } finally {
      setBusy('');
    }
  }

  function orderFor(id) {
    return purchaseOrders.find(order => order.id === id);
  }

  function selectOrder(orderId) {
    const order = orderFor(orderId);
    setForm(current => ({
      ...current,
      purchaseOrderId: orderId,
      lines: order ? order.lines.map(line => ({
        purchaseOrderLineId: line.id,
        description: line.description,
        unit: line.unit,
        quantity: String(Number(line.receivedQuantity) > 0 ? line.receivedQuantity : line.quantity),
        unitPrice: String(line.unitPrice),
      })) : [],
    }));
  }

  function updateLine(index, field, value) {
    setForm(current => ({
      ...current,
      lines: current.lines.map((line, i) => i === index ? { ...line, [field]: value } : line),
    }));
  }

  function addOrderLine() {
    const order = orderFor(form.purchaseOrderId);
    if (!order) return;
    const available = order.lines.find(line => !form.lines.some(existing => existing.purchaseOrderLineId === line.id));
    if (!available) return;
    setForm(current => ({
      ...current,
      lines: [...current.lines, {
        purchaseOrderLineId: available.id,
        description: available.description,
        unit: available.unit,
        quantity: String(Number(available.receivedQuantity) > 0 ? available.receivedQuantity : available.quantity),
        unitPrice: String(available.unitPrice),
      }],
    }));
  }

  async function saveDraft(event) {
    event.preventDefault();
    if (!form.purchaseOrderId || !form.invoiceNumber.trim() || !form.invoiceDate || form.taxAmount === '' || !form.lines.length
        || (Number(form.taxAmount) > 0 && !['RECOVERABLE', 'NON_RECOVERABLE'].includes(form.taxTreatment))) {
      setError('Choose a purchase order and enter the invoice number, date, tax amount and at least one line.');
      return;
    }
    const payload = {
      purchaseOrderId: form.purchaseOrderId,
      invoiceNumber: form.invoiceNumber.trim(),
      invoiceDate: form.invoiceDate,
      dueDate: form.dueDate || null,
      taxAmount: form.taxAmount,
      taxTreatment: Number(form.taxAmount) > 0 ? form.taxTreatment : 'NONE',
      notes: form.notes.trim() || null,
      lines: form.lines.map(line => ({
        purchaseOrderLineId: line.purchaseOrderLineId,
        quantity: line.quantity,
        unitPrice: line.unitPrice,
      })),
    };
    const path = editingId
      ? '/staff/purchasing/invoices/' + encodeURIComponent(editingId)
      : '/staff/purchasing/invoices';
    const saved = await request(path, editingId ? 'PUT' : 'POST', payload,
      editingId ? 'Supplier invoice draft updated.' : 'Supplier invoice draft created.');
    if (saved) {
      setForm(blankInvoice());
      setEditingId('');
    }
  }

  function editDraft(invoice) {
    if (invoice.status !== 'DRAFT') return;
    setEditingId(invoice.id);
    setForm({
      purchaseOrderId: invoice.purchaseOrderId,
      invoiceNumber: invoice.invoiceNumber,
      invoiceDate: invoice.invoiceDate,
      dueDate: invoice.dueDate || '',
      taxAmount: String(invoice.taxAmount),
      taxTreatment: invoice.taxTreatment || (Number(invoice.taxAmount) > 0 ? '' : 'NONE'),
      notes: invoice.notes || '',
      lines: invoice.lines.map(line => ({
        purchaseOrderLineId: line.purchaseOrderLineId,
        description: line.description,
        unit: line.unit,
        quantity: String(line.quantity),
        unitPrice: String(line.unitPrice),
      })),
    });
    setError('');
    setNotice('Editing supplier invoice ' + invoice.invoiceNumber + '.');
  }

  async function recordInvoice(invoice) {
    await request('/staff/purchasing/invoices/' + encodeURIComponent(invoice.id) + '/record',
      'POST', undefined, 'Supplier invoice recorded and matched against deliveries.');
  }

  const eligibleOrders = purchaseOrders.filter(order => order.status === 'ORDERED');
  const selectedOrder = orderFor(form.purchaseOrderId);
  const subtotal = form.lines.reduce((sum, line) => sum + (Number(line.quantity) || 0) * (Number(line.unitPrice) || 0), 0);
  const total = subtotal + (Number(form.taxAmount) || 0);

  return <section className="purchasing-invoice-panel">
    <div className="purchasing-form-heading">
      <div><h3>Supplier invoices</h3><p className="table-panel-subtitle">Record supplier bills and compare invoiced quantities and prices with purchase orders and deliveries.</p></div>
      <span>{invoices.length} invoices</span>
    </div>

    <form className="purchasing-invoice-form" onSubmit={saveDraft}>
      <div className="purchasing-form-heading">
        <h4>{editingId ? 'Edit draft invoice' : 'Create supplier invoice'}</h4>
        {editingId && <button className="text-button" type="button" onClick={() => { setEditingId(''); setForm(blankInvoice()); }}>Stop editing</button>}
      </div>
      <div className="purchasing-invoice-fields">
        <label>Purchase order<select value={form.purchaseOrderId} onChange={event => selectOrder(event.target.value)} required disabled={Boolean(editingId)}>
          <option value="">Choose submitted purchase order…</option>
          {eligibleOrders.map(order => <option key={order.id} value={order.id}>{order.supplierName} · PO {order.id.slice(0, 8).toUpperCase()} · {order.currency}</option>)}
        </select></label>
        <label>Supplier invoice number<input value={form.invoiceNumber} maxLength={120} onChange={event => setForm(current => ({ ...current, invoiceNumber: event.target.value }))} required /></label>
        <label>Invoice date<input type="date" value={form.invoiceDate} onChange={event => setForm(current => ({ ...current, invoiceDate: event.target.value }))} required /></label>
        <label>Due date<input type="date" value={form.dueDate} onChange={event => setForm(current => ({ ...current, dueDate: event.target.value }))} /></label>
        <label>Tax amount ({selectedOrder?.currency || 'currency'})<input type="number" min="0" step="0.01" value={form.taxAmount} onChange={event => setForm(current => ({ ...current, taxAmount: event.target.value, taxTreatment: Number(event.target.value) > 0 ? (current.taxTreatment === 'NONE' ? '' : current.taxTreatment) : 'NONE' }))} required placeholder="Enter tax shown on invoice" /></label>
        <label>Tax treatment<select value={form.taxTreatment} disabled={Number(form.taxAmount) <= 0} onChange={event => setForm(current => ({ ...current, taxTreatment: event.target.value }))}><option value="NONE">No tax / not applicable</option><option value="">Choose treatment</option><option value="RECOVERABLE">Recoverable — separate tax asset</option><option value="NON_RECOVERABLE">Non-recoverable — inventory cost allocation pending</option></select></label>
        <label>Notes<input value={form.notes} maxLength={1000} onChange={event => setForm(current => ({ ...current, notes: event.target.value }))} placeholder="Optional invoice notes" /></label>
      </div>

      <div className="purchasing-lines-heading">
        <h4>Invoice lines</h4>
        <button className="quiet-button" type="button" onClick={addOrderLine} disabled={!selectedOrder || form.lines.length >= selectedOrder.lines.length}>Add PO line</button>
      </div>
      {selectedOrder && <p className="finance-footnote">Currency is inherited from the purchase order ({selectedOrder.currency}); no exchange rate is inferred. Default quantities use received quantities when available.</p>}
      <div className="purchasing-invoice-lines">
        {form.lines.map((line, index) => <div className="purchasing-invoice-line" key={line.purchaseOrderLineId}>
          <div><strong>{line.description}</strong><small>PO unit: {line.unit}</small></div>
          <label>Invoice quantity<input type="number" min="0.000001" step="0.000001" value={line.quantity} onChange={event => updateLine(index, 'quantity', event.target.value)} required /></label>
          <label>Invoice unit price<input type="number" min="0" step="0.01" value={line.unitPrice} onChange={event => updateLine(index, 'unitPrice', event.target.value)} required /></label>
          <strong>{amount((Number(line.quantity) || 0) * (Number(line.unitPrice) || 0))} {selectedOrder?.currency || ''}</strong>
          <button type="button" className="text-button" onClick={() => setForm(current => ({ ...current, lines: current.lines.filter((_, i) => i !== index) }))} aria-label={'Remove invoice line ' + (index + 1)}>Remove</button>
        </div>)}
        {!form.lines.length && <p className="panel-empty">Choose a purchase order and add one or more lines.</p>}
      </div>
      <div className="purchasing-total"><span>Subtotal {amount(subtotal)} · Tax {amount(form.taxAmount || 0)}</span><strong>Total {amount(total)} {selectedOrder?.currency || ''}</strong></div>
      <p className="finance-footnote">Tax is entered exactly as shown on the supplier invoice. Recoverable tax posts to a separate mapped input-tax asset. Non-recoverable tax remains blocked in accounting until it can be allocated across receipt valuation and already-consumed stock; the app does not guess this allocation.</p>
      <button className="action-button" type="submit" disabled={Boolean(busy) || loading || !selectedOrder || !form.lines.length || form.taxAmount === '' || (Number(form.taxAmount) > 0 && !['RECOVERABLE', 'NON_RECOVERABLE'].includes(form.taxTreatment))}>
        {busy ? 'Saving…' : editingId ? 'Save invoice draft' : 'Create invoice draft'}
      </button>
    </form>

    {error && <p className="inline-error" role="alert">{error}</p>}
    {notice && <p className="notice-message" role="status">{notice}</p>}

    <div className="purchasing-invoice-list">
      <div className="purchasing-lines-heading"><h4>Recent supplier invoices</h4><button type="button" className="text-button" onClick={loadInvoices} disabled={Boolean(busy)}>Refresh</button></div>
      {invoices.length ? invoices.map(invoice => <article className="purchasing-invoice-card" key={invoice.id}>
        <div className="purchasing-order-head">
          <div><strong>{invoice.supplierName} · {invoice.invoiceNumber}</strong><small>PO {invoice.purchaseOrderId.slice(0, 8).toUpperCase()} · Invoice date {invoice.invoiceDate}{invoice.dueDate ? ' · Due ' + invoice.dueDate : ''}</small></div>
          <span className={'purchasing-status purchasing-invoice-status-' + invoice.status.toLowerCase()}>{invoice.status.replaceAll('_', ' ')}</span>
        </div>
        <div className="purchasing-invoice-card-lines">{invoice.lines.map(line => <div key={line.id}>
          <span><strong>{line.description}</strong><small className="purchasing-invoice-match-status">{String(line.matchStatus || 'NOT_RECORDED').replaceAll('_', ' ')}</small><small>{line.quantity} {line.unit} invoiced · {line.currentlyReceivedQuantity} {line.unit} received now · {line.cumulativeInvoicedQuantity} {line.unit} cumulatively invoiced</small>
            {line.receivedQuantityAtRecord != null && <small>Received when invoice was recorded: {line.receivedQuantityAtRecord} {line.unit}</small>}
            {Number(line.previouslyInvoicedQuantity) > 0 && <small>Previously invoiced: {line.previouslyInvoicedQuantity} {line.unit}</small>}
            {line.matchNote && <small>{line.matchNote}</small>}
          </span>
          <small>{amount(line.unitPrice)} × {line.quantity} {line.unit}</small>
          <strong>{amount(line.lineTotal)} {invoice.currency}</strong>
        </div>)}</div>
        <div className="purchasing-order-foot"><span>Subtotal {amount(invoice.subtotal)} · Tax {amount(invoice.taxAmount)} ({invoice.taxTreatment === 'RECOVERABLE' ? 'recoverable' : invoice.taxTreatment === 'NON_RECOVERABLE' ? 'non-recoverable' : invoice.taxTreatment === 'UNSPECIFIED' ? 'treatment not recorded' : 'none'}) · Credits {amount(invoice.creditedAmount)} · Paid {amount(invoice.paidAmount)}</span><strong>{Number(invoice.outstandingAmount) < 0 ? 'Supplier credit balance' : 'Outstanding'} {amount(Math.abs(Number(invoice.outstandingAmount || 0)))} {invoice.currency}</strong></div>
        {invoice.status === 'DRAFT' && <div className="purchasing-actions">
          <button type="button" className="quiet-button" onClick={() => editDraft(invoice)} disabled={Boolean(busy)}>Edit draft</button>
          <button type="button" className="action-button" onClick={() => recordInvoice(invoice)} disabled={Boolean(busy)}>Record and match invoice</button>
        </div>}
      </article>) : <p className="panel-empty">No supplier invoices recorded yet.</p>}
    </div>
  </section>;
}
