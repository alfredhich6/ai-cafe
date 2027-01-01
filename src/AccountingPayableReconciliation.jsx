import { useEffect, useState } from 'react';
import { apiRequest } from './lib/api.js';

function today() {
  return new Date().toISOString().slice(0, 10);
}
function money(value, currency) {
  if (value == null) return 'Unavailable';
  const amount = Number(value);
  if (!Number.isFinite(amount) || !/^[A-Z]{3}$/.test(String(currency || ''))) return '—';
  return new Intl.NumberFormat(undefined, { style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);
}
function errorMessage(error) {
  return error?.body?.detail || error?.message || 'Supplier payable reconciliation could not be loaded.';
}
function statusLabel(status) {
  if (status === 'RECONCILED') return 'Reconciled';
  if (status === 'DIFFERENCE') return 'Difference';
  if (status === 'UNMAPPED') return 'Mapping unavailable';
  return status || 'Unknown';
}
function sourceLabel(type) {
  if (type === 'SUPPLIER_INVOICE') return 'Supplier invoice';
  if (type === 'SUPPLIER_CREDIT_NOTE') return 'Supplier credit note';
  if (type === 'SUPPLIER_PAYMENT') return 'Supplier payment';
  return type;
}

export default function AccountingPayableReconciliation({ enabled = false }) {
  const [asOfDate, setAsOfDate] = useState(today);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!enabled || !asOfDate) return undefined;
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setData(null);
    apiRequest('/staff/finance/accounting/payables/reconciliation?' + new URLSearchParams({ asOfDate }), {
      credentials: 'include', signal: controller.signal,
    }).then(result => {
      if (!controller.signal.aborted) setData(result);
    }).catch(requestError => {
      if (!controller.signal.aborted) setError(errorMessage(requestError));
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [enabled, asOfDate, reload]);

  if (!enabled) return null;
  return <section className="data-panel accounting-payable-reconciliation">
    <div className="panel-heading">
      <div><p className="eyebrow">PURCHASING · GENERAL LEDGER CONTROL</p><h2>Supplier Payable reconciliation</h2>
        <p className="table-panel-subtitle">Compare posted supplier invoices, credit notes and payments with the effective-dated Supplier Payable control account. Pending source events are shown separately.</p>
      </div>
      <div className="accounting-reconciliation-controls">
        <label>As of date<input type="date" value={asOfDate} onChange={event => setAsOfDate(event.target.value)} /></label>
        <button className="quiet-button" type="button" onClick={() => setReload(value => value + 1)} disabled={loading || !asOfDate}>Refresh</button>
      </div>
    </div>
    {error && <p className="inline-error" role="alert">{error}</p>}
    {loading && <p className="panel-empty" role="status">Loading supplier payable reconciliation…</p>}
    {!loading && data && <>
      <p className="finance-footnote">{data.accountingBasis}</p>
      {data.currencies?.length ? <div className="accounting-reconciliation-currencies">
        {data.currencies.map(currency => <article className="accounting-reconciliation-currency" key={currency.currency}>
          <div className="accounting-reconciliation-currency-heading">
            <h3>{currency.currency}</h3>
            <span className={'status-pill ' + (currency.status === 'RECONCILED' ? 'status-configured' : 'status-offline')}>{statusLabel(currency.status)}</span>
          </div>
          <div className="accounting-insight-metrics">
            <article><span>Posted supplier subledger</span><strong>{money(currency.postedSubledgerBalance, currency.currency)}</strong><small>Invoices less posted credits and payments</small></article>
            <article><span>Posted GL control account</span><strong>{money(currency.postedGeneralLedgerBalance, currency.currency)}</strong><small>Credits less debits on mapped account</small></article>
            <article><span>Difference</span><strong>{money(currency.difference, currency.currency)}</strong><small>{currency.status === 'RECONCILED' ? 'No unexplained difference' : 'Requires review; no forced balancing'}</small></article>
          </div>
          <h4>Supplier balances</h4>
          {currency.suppliers?.length ? <div className="finance-table-wrap"><table className="finance-table">
            <thead><tr><th>Supplier</th><th>Posted payable balance</th></tr></thead>
            <tbody>{currency.suppliers.map(supplier => <tr key={supplier.supplierId}>
              <td>{supplier.supplierName}</td><td>{money(supplier.postedPayableBalance, currency.currency)}</td>
            </tr>)}</tbody>
          </table></div> : <p className="panel-empty">No posted supplier balances in this currency.</p>}
        </article>)}
      </div> : <p className="panel-empty">No posted supplier payable activity or mapped GL balance exists for this date.</p>}
      <div className="accounting-reconciliation-pending">
        <div className="panel-heading"><div><h3>Pending source postings</h3><p className="table-panel-subtitle">These operational records are not included in the posted supplier subledger until their accounting source event is POSTED.</p></div>
          <span>{data.pendingPostings?.length || 0} pending</span>
        </div>
        {data.pendingPostings?.length ? <div className="finance-table-wrap"><table className="finance-table">
          <thead><tr><th>Source</th><th>Reference</th><th>Supplier</th><th>Currency</th><th>Effective date</th><th>Status</th><th>Reason</th></tr></thead>
          <tbody>{data.pendingPostings.map(row => <tr key={row.sourceType + row.sourceId}>
            <td>{sourceLabel(row.sourceType)}</td><td>{row.sourceReference}</td><td>{row.supplierName}</td>
            <td>{row.currency}</td><td>{row.effectiveDate}</td><td><span className="status-pill status-offline">{row.status}</span></td><td>{row.detail || 'No posting detail supplied.'}</td>
          </tr>)}</tbody>
        </table></div> : <p className="panel-empty">No missing or blocked supplier source postings through this date.</p>}
      </div>
    </>}
    <p className="finance-footnote">Balances are not combined across currencies. Operational items with missing or blocked source postings are excluded from posted totals and listed above. A GL difference may also reflect manual journals or opening balances without supplier-level allocations; investigate rather than forcing the balances to match. This is a control reconciliation, not a formal financial statement.</p>
  </section>;
}
