import { useEffect, useState } from 'react';
import { apiRequest } from './lib/api.js';

const EMPTY_PURCHASE_ORDERS = [];
const today = () => new Date().toISOString().slice(0, 10);
const amount = value => Number.isFinite(Number(value)) ? Number(value).toFixed(2) : '—';
const blankCredit = () => ({
  supplierInvoiceId: '', creditNoteNumber: '', creditDate: today(),
  taxCreditAmount: '', notes: '', lines: [],
});

export default function SupplierCreditNoteManagement({ purchaseOrders = EMPTY_PURCHASE_ORDERS, onRefresh, loading = false }) {
  const [invoices, setInvoices] = useState([]);
  const [creditNotes, setCreditNotes] = useState([]);
  const [form, setForm] = useState(blankCredit);
  const [editingId, setEditingId] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadData() {
    try {
      const [invoiceResult, creditResult] = await Promise.all([
        apiRequest('/staff/purchasing/invoices', { credentials: 'include' }),
        apiRequest('/staff/purchasing/credit-notes', { credentials: 'include' }),
      ]);
      setInvoices(Array.isArray(invoiceResult) ? invoiceResult : []);
      setCreditNotes(Array.isArray(creditResult) ? creditResult : []);
    } catch (requestError) {
      setError(requestError?.body?.detail || requestError?.message || 'Supplier credit notes could not be loaded.');
    }
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest('/staff/purchasing/invoices', { credentials: 'include' }),
      apiRequest('/staff/purchasing/credit-notes', { credentials: 'include' }),
    ]).then(([invoiceResult, creditResult]) => {
      if (!active) return;
      setInvoices(Array.isArray(invoiceResult) ? invoiceResult : []);
      setCreditNotes(Array.isArray(creditResult) ? creditResult : []);
    }).catch(requestError => {
      if (active) setError(requestError?.body?.detail || requestError?.message || 'Supplier credit notes could not be loaded.');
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
      await loadData();
      return true;
    } catch (requestError) {
      setError(requestError?.body?.detail || requestError?.message || 'Supplier credit note could not be saved.');
      return false;
    } finally {
      setBusy('');
    }
  }

  function invoiceFor(id) {
    return invoices.find(invoice => invoice.id === id);
  }

  function selectInvoice(invoiceId) {
    const invoice = invoiceFor(invoiceId);
    setForm(current => ({
      ...current,
      supplierInvoiceId: invoiceId,
      lines: invoice ? invoice.lines.map(line => ({
        supplierInvoiceLineId: line.id,
        description: line.description,
        unit: line.unit,
        originalQuantity: line.quantity,
        originalLineAmount: line.lineTotal,
        remainingQuantity: line.remainingCreditableQuantity,
        remainingAmount: line.remainingCreditableAmount,
        creditedQuantity: '0',
        creditAmount: '0.00',
      })) : [],
    }));
  }

  function updateLine(index, field, value) {
    setForm(current => ({
      ...current,
      lines: current.lines.map((line, i) => i === index ? { ...line, [field]: value } : line),
    }));
  }

  async function saveDraft(event) {
    event.preventDefault();
    const lines = form.lines.filter(line => Number(line.creditedQuantity) > 0 || Number(line.creditAmount) > 0);
    if (Number(form.taxCreditAmount) > Number(selectedInvoice?.remainingCreditableTax ?? 0)) {
      setError('Tax credit exceeds the remaining tax amount on the supplier invoice.');
      return;
    }
    const invalidLine = lines.find(line => Number(line.creditedQuantity) > Number(line.remainingQuantity)
      || Number(line.creditAmount) > Number(line.remainingAmount)
      || (Number(line.creditedQuantity) > 0 && Number(line.creditAmount) <= 0));
    if (invalidLine) {
      setError('A credit cannot exceed the remaining invoiced quantity or line amount. A returned quantity also needs a positive credit amount.');
      return;
    }
    if (!form.supplierInvoiceId || !form.creditNoteNumber.trim() || !form.creditDate
        || form.taxCreditAmount === '' || !lines.length) {
      setError('Choose an invoice and enter a credit note number, date, explicit tax credit and at least one credited line.');
      return;
    }
    const payload = {
      supplierInvoiceId: form.supplierInvoiceId,
      creditNoteNumber: form.creditNoteNumber.trim(),
      creditDate: form.creditDate,
      taxCreditAmount: form.taxCreditAmount,
      notes: form.notes.trim() || null,
      lines: lines.map(line => ({
        supplierInvoiceLineId: line.supplierInvoiceLineId,
        creditedQuantity: line.creditedQuantity,
        creditAmount: line.creditAmount,
      })),
    };
    const path = editingId
      ? '/staff/purchasing/credit-notes/' + encodeURIComponent(editingId)
      : '/staff/purchasing/credit-notes';
    const saved = await request(path, editingId ? 'PUT' : 'POST', payload,
      editingId ? 'Supplier credit note draft updated.' : 'Supplier credit note draft created.');
    if (saved) {
      setForm(blankCredit());
      setEditingId('');
    }
  }

  function editDraft(note) {
    if (note.status !== 'DRAFT') return;
    const invoice = invoiceFor(note.supplierInvoiceId);
    setEditingId(note.id);
    setForm({
      supplierInvoiceId: note.supplierInvoiceId,
      creditNoteNumber: note.creditNoteNumber,
      creditDate: note.creditDate,
      taxCreditAmount: String(note.taxCreditAmount),
      notes: note.notes || '',
      lines: note.lines.map(line => ({
        supplierInvoiceLineId: line.supplierInvoiceLineId,
        description: line.description,
        unit: line.unit,
        originalQuantity: line.originalInvoicedQuantity,
        originalLineAmount: line.originalLineAmount,
        remainingQuantity: Math.max(0, Number(line.originalInvoicedQuantity) - Number(line.previouslyCreditedQuantity)),
        remainingAmount: Math.max(0, Number(line.originalLineAmount) - Number(line.previouslyCreditedAmount)),
        creditedQuantity: String(line.creditedQuantity),
        creditAmount: String(line.creditAmount),
      })),
    });
    setError('');
    setNotice('Editing credit note ' + note.creditNoteNumber + (invoice ? ' for ' + invoice.invoiceNumber : '') + '.');
  }

  async function recordCredit(note) {
    await request('/staff/purchasing/credit-notes/' + encodeURIComponent(note.id) + '/record',
      'POST', undefined, 'Supplier credit note recorded and invoice balance reduced.');
  }

  const eligibleInvoices = invoices.filter(invoice => !['DRAFT', 'VOID'].includes(invoice.status));
  const selectedInvoice = invoiceFor(form.supplierInvoiceId);
  const lineTotal = form.lines.reduce((sum, line) => sum + (Number(line.creditAmount) || 0), 0);
  const totalCredit = lineTotal + (Number(form.taxCreditAmount) || 0);

  return <section className="purchasing-credit-panel">
    <div className="purchasing-form-heading">
      <div><h3>Supplier credit notes</h3><p className="table-panel-subtitle">Record supplier credits for returned goods, price adjustments or other invoice corrections.</p></div>
      <span>{creditNotes.length} credit notes</span>
    </div>

    <form className="purchasing-credit-form" onSubmit={saveDraft}>
      <div className="purchasing-form-heading">
        <h4>{editingId ? 'Edit draft credit note' : 'Create supplier credit note'}</h4>
        {editingId && <button className="text-button" type="button" onClick={() => { setEditingId(''); setForm(blankCredit()); }}>Stop editing</button>}
      </div>
      <div className="purchasing-credit-fields">
        <label>Recorded supplier invoice<select value={form.supplierInvoiceId} onChange={event => selectInvoice(event.target.value)} required disabled={Boolean(editingId)}>
          <option value="">Choose recorded invoice…</option>
          {eligibleInvoices.map(invoice => <option key={invoice.id} value={invoice.id}>{invoice.supplierName} · {invoice.invoiceNumber} · {invoice.currency} {amount(invoice.netPayableAmount)} net after credits</option>)}
        </select></label>
        <label>Credit note number<input value={form.creditNoteNumber} maxLength={120} onChange={event => setForm(current => ({ ...current, creditNoteNumber: event.target.value }))} required /></label>
        <label>Credit date<input type="date" value={form.creditDate} onChange={event => setForm(current => ({ ...current, creditDate: event.target.value }))} required /></label>
        <label>Tax credit amount ({selectedInvoice?.currency || 'currency'})<input type="number" min="0" max={selectedInvoice?.remainingCreditableTax} step="0.01" value={form.taxCreditAmount} onChange={event => setForm(current => ({ ...current, taxCreditAmount: event.target.value }))} required placeholder="Enter tax credit from note" /></label>
        <label>Notes<input value={form.notes} maxLength={1000} onChange={event => setForm(current => ({ ...current, notes: event.target.value }))} placeholder="Reason for credit or return reference" /></label>
      </div>

      <div className="purchasing-lines-heading"><h4>Credited invoice lines</h4></div>
      {selectedInvoice && <p className="finance-footnote">Currency is inherited from the original invoice ({selectedInvoice.currency}). Credited quantities, line amounts and tax cannot exceed the remaining invoice balances (tax remaining: {amount(selectedInvoice.remainingCreditableTax)} {selectedInvoice.currency}). Original tax treatment: {selectedInvoice.taxTreatment || 'UNSPECIFIED'}.</p>}
      {selectedInvoice && Number(form.taxCreditAmount) > 0 && selectedInvoice.taxTreatment !== 'RECOVERABLE' && <p className="finance-footnote" role="status">This invoice's tax was not recorded as recoverable. The tax credit cannot be posted until the related inventory/COGS allocation is supported; do not classify it as recoverable.</p>}
      <div className="purchasing-credit-lines">
        {form.lines.map((line, index) => <div className="purchasing-credit-line" key={line.supplierInvoiceLineId}>
          <div><strong>{line.description}</strong><small>Original: {line.originalQuantity} {line.unit} · {amount(line.originalLineAmount)} {selectedInvoice?.currency || ''}</small><small>Remaining creditable: {line.remainingQuantity} {line.unit} · {amount(line.remainingAmount)} {selectedInvoice?.currency || ''}</small></div>
          <label>Credited quantity<input type="number" min="0" step="0.000001" max={line.remainingQuantity} value={line.creditedQuantity} onChange={event => updateLine(index, 'creditedQuantity', event.target.value)} /></label>
          <label>Credit amount<input type="number" min="0" step="0.01" max={line.remainingAmount} value={line.creditAmount} onChange={event => updateLine(index, 'creditAmount', event.target.value)} /></label>
        </div>)}
        {!form.lines.length && <p className="panel-empty">Choose a recorded supplier invoice to load its lines.</p>}
      </div>
      <div className="purchasing-total"><span>Line credits {amount(lineTotal)} · Tax credit {amount(form.taxCreditAmount || 0)}</span><strong>Total credit {amount(totalCredit)} {selectedInvoice?.currency || ''}</strong></div>
      <p className="finance-footnote">A financial credit note does not change Inventory stock. If goods physically return to the café, record the stock movement separately in Inventory.</p>
      <button className="action-button" type="submit" disabled={Boolean(busy) || loading || !selectedInvoice || !form.lines.length || form.taxCreditAmount === ''}>
        {busy ? 'Saving…' : editingId ? 'Save credit note draft' : 'Create credit note draft'}
      </button>
    </form>

    {error && <p className="inline-error" role="alert">{error}</p>}
    {notice && <p className="notice-message" role="status">{notice}</p>}

    <div className="purchasing-credit-list">
      <div className="purchasing-lines-heading"><h4>Recent supplier credit notes</h4><button type="button" className="text-button" onClick={loadData} disabled={Boolean(busy)}>Refresh</button></div>
      {creditNotes.length ? creditNotes.map(note => <article className="purchasing-credit-card" key={note.id}>
        <div className="purchasing-order-head">
          <div><strong>{note.supplierName} · {note.creditNoteNumber}</strong><small>Invoice {note.supplierInvoiceNumber} · Credit date {note.creditDate}</small></div>
          <span className={'purchasing-status purchasing-credit-status-' + note.status.toLowerCase()}>{note.status.replaceAll('_', ' ')}</span>
        </div>
        <div className="purchasing-credit-card-lines">{note.lines.map(line => <div key={line.id}>
          <span><strong>{line.description}</strong><small>{line.creditedQuantity} {line.unit} credited · {line.creditAmount} {note.currency}</small></span>
          <strong>{amount(line.creditAmount)} {note.currency}</strong>
        </div>)}</div>
        <div className="purchasing-order-foot"><span>Tax credit {amount(note.taxCreditAmount)} · Recorded credits for invoice {amount(note.recordedCreditsForInvoice)}</span><strong>Credit {amount(note.totalCreditAmount)} {note.currency}</strong></div>
        {note.status === 'DRAFT' && <div className="purchasing-actions">
          <button type="button" className="quiet-button" onClick={() => editDraft(note)} disabled={Boolean(busy)}>Edit draft</button>
          <button type="button" className="action-button" onClick={() => recordCredit(note)} disabled={Boolean(busy)}>Record credit note</button>
        </div>}
      </article>) : <p className="panel-empty">No supplier credit notes recorded yet.</p>}
    </div>
  </section>;
}
