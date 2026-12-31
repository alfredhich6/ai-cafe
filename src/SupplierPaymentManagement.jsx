import { useEffect, useMemo, useState } from 'react';
import { apiRequest } from './lib/api.js';

const today = () => {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
};
const money = value => Number.isFinite(Number(value)) ? Number(value).toFixed(2) : '—';
const newRequestKey = () => globalThis.crypto?.randomUUID?.() || ('supplier-payment-' + Date.now() + '-' + Math.random().toString(36).slice(2));
const blankAllocation = () => ({ supplierInvoiceId: '', amount: '' });

export default function SupplierPaymentManagement({ purchaseOrders = [], onRefresh, loading = false }) {
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [payables, setPayables] = useState(null);
  const [asOfDate, setAsOfDate] = useState(today());
  const [supplierId, setSupplierId] = useState('');
  const [paymentDate, setPaymentDate] = useState(today());
  const [method, setMethod] = useState('BANK_TRANSFER');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [allocations, setAllocations] = useState([blankAllocation()]);
  const [requestKey, setRequestKey] = useState(newRequestKey);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadData(date = asOfDate) {
    const [invoiceResult, paymentResult, payableResult] = await Promise.all([
      apiRequest('/staff/purchasing/invoices', { credentials: 'include' }),
      apiRequest('/staff/purchasing/payments', { credentials: 'include' }),
      apiRequest('/staff/purchasing/payables?asOf=' + encodeURIComponent(date), { credentials: 'include' }),
    ]);
    setInvoices(Array.isArray(invoiceResult) ? invoiceResult : []);
    setPayments(Array.isArray(paymentResult) ? paymentResult : []);
    setPayables(payableResult || null);
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest('/staff/purchasing/invoices', { credentials: 'include' }),
      apiRequest('/staff/purchasing/payments', { credentials: 'include' }),
      apiRequest('/staff/purchasing/payables?asOf=' + encodeURIComponent(asOfDate), { credentials: 'include' }),
    ]).then(([invoiceResult, paymentResult, payableResult]) => {
      if (!active) return;
      setInvoices(Array.isArray(invoiceResult) ? invoiceResult : []);
      setPayments(Array.isArray(paymentResult) ? paymentResult : []);
      setPayables(payableResult || null);
    }).catch(requestError => {
      if (active) setError(requestError?.body?.detail || requestError?.message || 'Supplier payment information could not be loaded.');
    });
    return () => { active = false; };
  }, [purchaseOrders]);

  const suppliers = useMemo(() => {
    const map = new Map();
    invoices.forEach(invoice => map.set(invoice.supplierId, invoice.supplierName));
    return [...map.entries()].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [invoices]);
  const chosenInvoices = allocations.map(line => invoices.find(invoice => invoice.id === line.supplierInvoiceId)).filter(Boolean);
  const paymentCurrency = chosenInvoices[0]?.currency || '';
  const availableInvoices = invoices.filter(invoice => invoice.supplierId === supplierId
    && Number(invoice.outstandingAmount) > 0
    && (!paymentCurrency || invoice.currency === paymentCurrency));
  const paymentTotal = allocations.reduce((sum, line) => sum + (Number(line.amount) || 0), 0);

  async function refresh(date = asOfDate) {
    try {
      await loadData(date);
      setError('');
    } catch (requestError) {
      setError(requestError?.body?.detail || requestError?.message || 'Supplier payment information could not be refreshed.');
    }
  }

  function updateAllocation(index, field, value) {
    setAllocations(current => current.map((line, i) => i === index ? { ...line, [field]: value } : line));
  }

  function changeSupplier(id) {
    setSupplierId(id);
    setAllocations([blankAllocation()]);
  }

  async function recordPayment(event) {
    event.preventDefault();
    const cleanAllocations = allocations.filter(line => line.supplierInvoiceId && Number(line.amount) > 0);
    if (!supplierId || !paymentDate || !cleanAllocations.length) {
      setError('Choose a supplier, payment date and at least one invoice allocation.');
      return;
    }
    const selected = cleanAllocations.map(line => invoices.find(invoice => invoice.id === line.supplierInvoiceId));
    if (selected.some(invoice => !invoice || invoice.supplierId !== supplierId)
        || selected.some(invoice => invoice.currency !== selected[0].currency)) {
      setError('A payment must be allocated to invoices from one supplier and one currency.');
      return;
    }
    const payload = {
      requestKey,
      paymentDate, method, reference: reference.trim() || null, notes: notes.trim() || null,
      allocations: cleanAllocations.map(line => ({
        supplierInvoiceId: line.supplierInvoiceId,
        amount: line.amount,
      })),
    };
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
      await apiRequest('/staff/purchasing/payments', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
        body: JSON.stringify(payload),
      });
      setNotice('Supplier payment recorded and allocated to the selected invoices.');
      setSupplierId('');
      setPaymentDate(today());
      setMethod('BANK_TRANSFER');
      setReference('');
      setNotes('');
      setAllocations([blankAllocation()]);
      setRequestKey(newRequestKey());
      onRefresh?.();
      await refresh();
    } catch (requestError) {
      setError(requestError?.body?.detail || requestError?.message || 'Supplier payment could not be recorded.');
    } finally {
      setBusy(false);
    }
  }

  async function changeAsOfDate(value) {
    setAsOfDate(value);
    if (!value) return;
    setBusy(true);
    try {
      await loadData(value);
      setError('');
    } catch (requestError) {
      setError(requestError?.body?.detail || requestError?.message || 'Accounts-payable aging could not be refreshed.');
    } finally {
      setBusy(false);
    }
  }

  return <section className="purchasing-payment-panel">
    <div className="purchasing-form-heading">
      <div><h3>Supplier payments</h3><p className="table-panel-subtitle">Record payments made outside the café system and allocate them to supplier invoices.</p></div>
      <span>{payments.length} recorded payments</span>
    </div>

    <form className="purchasing-payment-form" onSubmit={recordPayment}>
      <div className="purchasing-form-heading"><h4>Record supplier payment</h4></div>
      <div className="purchasing-payment-fields">
        <label>Supplier<select value={supplierId} onChange={event => changeSupplier(event.target.value)} required>
          <option value="">Choose supplier…</option>
          {suppliers.map(supplier => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}
        </select></label>
        <label>Payment date<input type="date" value={paymentDate} onChange={event => setPaymentDate(event.target.value)} required /></label>
        <label>Payment method<select value={method} onChange={event => setMethod(event.target.value)}>
          <option value="BANK_TRANSFER">Bank transfer</option>
          <option value="CASH">Cash</option>
          <option value="CARD">Card</option>
          <option value="DIRECT_DEBIT">Direct debit</option>
          <option value="OTHER">Other</option>
        </select></label>
        <label>Bank / payment reference<input value={reference} maxLength={120} onChange={event => setReference(event.target.value)} placeholder="Optional transaction reference" /></label>
        <label>Notes<input value={notes} maxLength={1000} onChange={event => setNotes(event.target.value)} placeholder="Optional payment note" /></label>
      </div>
      <div className="purchasing-lines-heading"><h4>Invoice allocations</h4><button type="button" className="quiet-button" onClick={() => setAllocations(current => [...current, blankAllocation()])} disabled={!supplierId || allocations.length >= 100}>Add invoice</button></div>
      <div className="purchasing-payment-allocations">
        {allocations.map((line, index) => {
          const selected = invoices.find(invoice => invoice.id === line.supplierInvoiceId);
          const choices = invoices.filter(invoice => invoice.supplierId === supplierId && Number(invoice.outstandingAmount) > 0
            && (!paymentCurrency || invoice.currency === paymentCurrency)
            && (invoice.id === line.supplierInvoiceId || !allocations.some((other, otherIndex) => otherIndex !== index && other.supplierInvoiceId === invoice.id)));
          return <div className="purchasing-payment-allocation" key={index}>
            <label>Supplier invoice<select value={line.supplierInvoiceId} onChange={event => updateAllocation(index, 'supplierInvoiceId', event.target.value)} required disabled={!supplierId}>
              <option value="">Choose invoice…</option>
              {choices.map(invoice => <option key={invoice.id} value={invoice.id}>{invoice.invoiceNumber} · Due {invoice.dueDate || 'not set'} · {invoice.currency} {money(invoice.outstandingAmount)} outstanding</option>)}
            </select></label>
            <label>Amount allocated<input type="number" min="0.01" step="0.01" max={selected?.outstandingAmount || undefined} value={line.amount} onChange={event => updateAllocation(index, 'amount', event.target.value)} required /></label>
            {selected && <small>{selected.supplierName} · {selected.currency} · outstanding {money(selected.outstandingAmount)}</small>}
            <button type="button" className="text-button" onClick={() => setAllocations(current => current.filter((_, i) => i !== index))} disabled={allocations.length === 1} aria-label={'Remove allocation ' + (index + 1)}>Remove</button>
          </div>;
        })}
        {!supplierId && <p className="panel-empty">Choose a supplier to select invoices with an outstanding balance.</p>}
        {supplierId && !availableInvoices.length && <p className="panel-empty">This supplier has no positive outstanding invoice balance available for payment.</p>}
      </div>
      <div className="purchasing-total"><span>{allocations.filter(line => line.supplierInvoiceId).length} invoice allocations · {paymentCurrency || 'Currency selected from invoices'}</span><strong>Payment total {money(paymentTotal)} {paymentCurrency}</strong></div>
      <p className="finance-footnote">The payment currency is inherited from the allocated invoices. One payment cannot mix suppliers or currencies; exchange rates are never inferred. Recorded payments are immutable audit entries.</p>
      <button className="action-button" type="submit" disabled={busy || loading || !supplierId || !allocations.some(line => line.supplierInvoiceId && Number(line.amount) > 0)}>
        {busy ? 'Recording…' : 'Record supplier payment'}
      </button>
    </form>

    {error && <p className="inline-error" role="alert">{error}</p>}
    {notice && <p className="notice-message" role="status">{notice}</p>}

    <section className="purchasing-payables">
      <div className="purchasing-form-heading"><div><h3>Accounts payable aging</h3><p className="table-panel-subtitle">Outstanding supplier invoice balances grouped by due date. Each currency is reported separately.</p></div>
        <label className="purchasing-asof">As of date<input type="date" value={asOfDate} onChange={event => changeAsOfDate(event.target.value)} /></label>
      </div>
      {payables?.currencies?.length ? payables.currencies.map(group => <article className="purchasing-payables-currency" key={group.currency}>
        <div className="purchasing-order-head"><strong>{group.currency} payables</strong><strong>{money(group.totalPayable)} outstanding</strong></div>
        <div className="purchasing-aging-grid">
          {[
            ['Current', group.current],
            ['1–30 days', group.days1To30],
            ['31–60 days', group.days31To60],
            ['61–90 days', group.days61To90],
            ['Over 90 days', group.over90Days],
            ['No due date', group.noDueDate],
            ['Supplier credit', group.supplierCredit],
          ].map(([label, value]) => <div key={label}><small>{label}</small><strong>{money(value)} {group.currency}</strong></div>)}
        </div>
        <div className="purchasing-payables-list">
          {group.invoices.map(invoice => <div className="purchasing-payable-row" key={invoice.supplierInvoiceId}>
            <span><strong>{invoice.supplierName} · {invoice.invoiceNumber}</strong><small>Invoice {invoice.invoiceDate} · Due {invoice.dueDate || 'not set'} · {invoice.agingBucket.replaceAll('_', ' ')}</small></span>
            <span><small>Paid {money(invoice.paidAmount)} · Credits {money(invoice.creditedAmount)}</small><strong className={Number(invoice.outstandingAmount) < 0 ? 'purchasing-credit-balance' : ''}>{money(invoice.outstandingAmount)} {invoice.currency}</strong></span>
          </div>)}
        </div>
      </article>) : <p className="panel-empty">No outstanding supplier invoice balances for this date.</p>}
      <p className="finance-footnote">Invoices without a due date are shown separately; their due dates are not guessed. Supplier credits are shown separately from payable totals. No currency conversion is applied.</p>
    </section>

    <section className="purchasing-payment-history">
      <div className="purchasing-lines-heading"><h4>Recent supplier payments</h4><button type="button" className="text-button" onClick={() => refresh()} disabled={busy}>Refresh</button></div>
      {payments.length ? payments.map(payment => <article className="purchasing-payment-card" key={payment.id}>
        <div className="purchasing-order-head"><div><strong>{payment.supplierName} · {payment.currency} {money(payment.amount)}</strong><small>{payment.paymentDate} · {payment.method.replaceAll('_', ' ')}{payment.reference ? ' · ' + payment.reference : ''}</small></div><span className="purchasing-status purchasing-credit-status-recorded">RECORDED</span></div>
        <div className="purchasing-payment-card-lines">{payment.allocations.map(line => <div key={line.supplierInvoiceId}><span>{line.invoiceNumber}</span><strong>{money(line.amount)} {payment.currency}</strong></div>)}</div>
        {payment.notes && <small>{payment.notes}</small>}
      </article>) : <p className="panel-empty">No supplier payments recorded yet.</p>}
    </section>
  </section>;
}
