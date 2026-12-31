import { useState } from 'react';
import { apiRequest } from './lib/api.js';

const money = value => Number.isFinite(Number(value)) ? Number(value).toFixed(2) : '—';

export default function SupplierHistoryPerformance({ suppliers = [], loading = false }) {
  const [supplierId, setSupplierId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [search, setSearch] = useState('');
  const [history, setHistory] = useState([]);
  const [performance, setPerformance] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);

  async function searchHistory(event) {
    event?.preventDefault();
    if (from && to && to < from) {
      setError('The end date cannot be before the start date.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (supplierId) params.set('supplierId', supplierId);
      if (from) params.set('from', from);
      if (to) params.set('to', to);
      if (search.trim()) params.set('search', search.trim());
      const query = params.toString();
      const historyUrl = '/staff/purchasing/history' + (query ? '?' + query : '');
      const [historyResult, performanceResult] = await Promise.all([
        apiRequest(historyUrl, { credentials: 'include' }),
        supplierId
          ? apiRequest('/staff/purchasing/suppliers/' + encodeURIComponent(supplierId)
              + '/performance' + (from || to ? '?' + new URLSearchParams({ ...(from ? { from } : {}), ...(to ? { to } : {}) }).toString() : ''),
              { credentials: 'include' })
          : Promise.resolve(null),
      ]);
      setHistory(Array.isArray(historyResult) ? historyResult : []);
      setPerformance(performanceResult);
      setLoaded(true);
    } catch (requestError) {
      setError(requestError?.body?.detail || requestError?.message || 'Supplier history could not be loaded.');
    } finally {
      setBusy(false);
    }
  }

  return <section className="purchasing-history-performance">
    <div className="purchasing-form-heading">
      <div><h3>Purchase history and supplier performance</h3><p className="table-panel-subtitle">Review delivery reliability, invoice matching and the complete purchase trail for each supplier.</p></div>
      <span>{history.length} purchase orders</span>
    </div>

    <form className="purchasing-history-filters" onSubmit={searchHistory}>
      <label>Supplier<select value={supplierId} onChange={event => setSupplierId(event.target.value)}>
        <option value="">All suppliers</option>
        {suppliers.map(supplier => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}
      </select></label>
      <label>From date<input type="date" value={from} onChange={event => setFrom(event.target.value)} /></label>
      <label>To date<input type="date" value={to} onChange={event => setTo(event.target.value)} /></label>
      <label>Search supplier, PO, line, delivery or invoice<input value={search} onChange={event => setSearch(event.target.value)} maxLength={120} placeholder="Search purchase history…" /></label>
      <button className="action-button" type="submit" disabled={busy || loading}>{busy ? 'Searching…' : 'Search history'}</button>
    </form>

    {error && <p className="inline-error" role="alert">{error}</p>}

    {performance && <section className="purchasing-supplier-performance">
      <div className="purchasing-lines-heading"><h4>{performance.supplierName} · Performance summary</h4><small>{performance.from || 'All dates'} to {performance.to || 'Present'}</small></div>
      <div className="purchasing-performance-grid">
        <div><small>Submitted orders</small><strong>{performance.submittedOrders}</strong><span>{performance.cancelledOrders} cancelled</span></div>
        <div><small>Fully received</small><strong>{performance.fullyReceivedOrders}</strong><span>{performance.partiallyReceivedOrders} partial · {performance.notReceivedOrders} not received</span></div>
        <div><small>On-time delivery rate</small><strong>{money(performance.onTimeRatePercent)}%</strong><span>{performance.onTimeDeliveries} / {performance.deliveriesWithExpectedDate} eligible deliveries</span></div>
        <div><small>Average lead time</small><strong>{money(performance.averageLeadTimeDays)} days</strong><span>{performance.leadTimeSampleCount} completed deliveries</span></div>
        <div><small>Recorded invoices</small><strong>{performance.recordedInvoices}</strong><span>{performance.matchedInvoices} matched · {performance.pendingReceiptInvoices} pending · {performance.discrepancyInvoices} discrepancies</span></div>
      </div>
      {performance.spendByCurrency?.length > 0 && <div className="purchasing-performance-spend">
        <h5>Invoice spend by currency</h5>
        {performance.spendByCurrency.map(item => <div key={item.currency}>
          <strong>{item.currency}</strong>
          <span>Invoiced {money(item.invoiced)}</span>
          <span>Credits {money(item.credits)}</span>
          <span>Net {money(item.netInvoiced)}</span>
          <span>Paid {money(item.paid)}</span>
          <span>Outstanding {money(item.outstanding)}</span>
        </div>)}
        <p className="finance-footnote">Currencies are not converted or combined. Spend reflects recorded invoices, recorded supplier credits and allocated payments.</p>
      </div>}
    </section>}

    <div className="purchasing-history-results">
      <div className="purchasing-lines-heading"><h4>Purchase history</h4><span>{loaded ? 'Latest 500 matching records' : 'Run a search to load history'}</span></div>
      {history.length ? history.map(order => <article className="purchasing-history-order" key={order.id}>
        <div className="purchasing-order-head">
          <div><strong>{order.supplierName}</strong><small>PO {order.id.slice(0, 8).toUpperCase()} · Ordered {order.orderDate}{order.expectedDeliveryDate ? ' · Expected ' + order.expectedDeliveryDate : ''}</small></div>
          <div className="purchasing-status-group"><span className={'purchasing-status purchasing-status-' + order.status.toLowerCase()}>{order.status}</span><span className={'purchasing-status purchasing-receiving-' + order.receivingStatus.toLowerCase()}>{order.receivingStatus.replaceAll('_', ' ')}</span></div>
        </div>
        <div className="purchasing-history-lines">{order.lines.map(line => <div key={line.id}>
          <span><strong>{line.description}</strong><small>Ordered {line.orderedQuantity} {line.unit} · Received {line.receivedQuantity} · Outstanding {line.outstandingQuantity}</small></span>
          <span>{money(line.unitPrice)} × {line.orderedQuantity}</span><strong>{money(line.lineTotal)} {order.currency}</strong>
        </div>)}</div>
        <div className="purchasing-order-foot"><span>{order.notes || 'No order notes'}</span><strong>Total {money(order.totalAmount)} {order.currency}</strong></div>

        {order.receipts.length > 0 && <div className="purchasing-history-section">
          <h5>Delivery receipts</h5>
          {order.receipts.map(receipt => <div className="purchasing-history-receipt" key={receipt.id}>
            <span><strong>{receipt.reference || 'Delivery receipt'}</strong><small>{new Date(receipt.receivedAt).toLocaleString()} · Recorded by {receipt.createdBy}</small>{receipt.notes && <small>{receipt.notes}</small>}</span>
            <div>{receipt.lines.map((line, index) => <small key={index}>{line.description}: {line.receivedQuantity} {line.unit} · Inventory {line.inventoryPostingStatus.replaceAll('_', ' ').toLowerCase()}{line.inventoryBaseValue != null ? ' · ' + money(line.inventoryBaseValue) + ' ' + line.inventoryBaseCurrency : ''}</small>)}</div>
          </div>)}
        </div>}

        {order.invoices.length > 0 && <div className="purchasing-history-section">
          <h5>Supplier invoices</h5>
          {order.invoices.map(invoice => <div className="purchasing-history-invoice" key={invoice.id}>
            <span><strong>{invoice.invoiceNumber}</strong><small>{invoice.invoiceDate} · Due {invoice.dueDate || 'not set'} · {invoice.status}</small></span>
            <span><small>Invoice {money(invoice.invoiceTotal)} · Credits {money(invoice.creditedAmount)} · Paid {money(invoice.paidAmount)}</small><strong>Outstanding {money(invoice.outstandingAmount)} {invoice.currency}</strong></span>
            {(invoice.credits?.length > 0 || invoice.payments?.length > 0) && <div className="purchasing-history-financial-events">
              {invoice.credits?.map((credit, index) => <small key={'credit-' + index}>Credit {credit.creditNoteNumber} · {credit.creditDate} · {money(credit.amount)} {credit.currency} · {credit.status}</small>)}
              {invoice.payments?.map((payment, index) => <small key={'payment-' + index}>Payment {payment.paymentDate} · {payment.method.replaceAll('_', ' ')} · {money(payment.amount)} {invoice.currency}{payment.reference ? ' · ' + payment.reference : ''}</small>)}
            </div>}
          </div>)}
        </div>}
      </article>) : <p className="panel-empty">{loaded ? 'No purchase history matches these filters.' : 'Select filters and search to view supplier purchase history.'}</p>}
    </div>
  </section>;
}
