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

function csvCell(value) {
  const text = value == null ? '' : String(value);
  return '"' + text.replace(/"/g, '""') + '"';
}
function exportReconciliationCsv(data, snapshot) {
  if (!data) return;
  const rows = [[
    'record_type', 'as_of_date', 'captured_at', 'captured_by', 'currency', 'status',
    'supplier_name', 'posted_subledger_balance', 'posted_gl_balance', 'difference',
    'source_type', 'source_reference', 'source_status', 'effective_date', 'detail',
  ]];
  for (const currency of data.currencies || []) {
    rows.push(['CURRENCY_TOTAL', data.asOfDate, snapshot?.capturedAt, snapshot?.capturedBy,
      currency.currency, currency.status, '', currency.postedSubledgerBalance,
      currency.postedGeneralLedgerBalance, currency.difference, '', '', '', '', '']);
    for (const supplier of currency.suppliers || []) {
      rows.push(['SUPPLIER_BALANCE', data.asOfDate, snapshot?.capturedAt, snapshot?.capturedBy,
        currency.currency, currency.status, supplier.supplierName,
        supplier.postedPayableBalance, '', '', '', '', '', '', '']);
    }
  }
  for (const pending of data.pendingPostings || []) {
    rows.push(['PENDING_POSTING', data.asOfDate, snapshot?.capturedAt, snapshot?.capturedBy,
      pending.currency, pending.status, pending.supplierName, '', '', '',
      pending.sourceType, pending.sourceReference, pending.status, pending.effectiveDate, pending.detail]);
  }
  rows.push(['ACCOUNTING_BASIS', data.asOfDate, snapshot?.capturedAt, snapshot?.capturedBy,
    '', '', '', '', '', '', '', '', '', '', data.accountingBasis]);
  const csv = '\uFEFF' + rows.map(row => row.map(csvCell).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'supplier-payable-reconciliation-' + data.asOfDate +
    (snapshot ? '-snapshot' : '') + '.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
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
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [snapshotBusy, setSnapshotBusy] = useState(false);
  const [selectedSnapshot, setSelectedSnapshot] = useState(null);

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


  useEffect(() => {
    if (!enabled) return undefined;
    const controller = new AbortController();
    setHistoryLoading(true);
    setHistoryError('');
    apiRequest('/staff/finance/accounting/payables/reconciliation/snapshots', {
      credentials: 'include', signal: controller.signal,
    }).then(rows => {
      if (!controller.signal.aborted) setHistory(Array.isArray(rows) ? rows : []);
    }).catch(requestError => {
      if (!controller.signal.aborted) setHistoryError(errorMessage(requestError));
    }).finally(() => {
      if (!controller.signal.aborted) setHistoryLoading(false);
    });
    return () => controller.abort();
  }, [enabled, reload]);

  async function captureSnapshot() {
    if (!asOfDate || snapshotBusy) return;
    setSnapshotBusy(true);
    setHistoryError('');
    try {
      const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
      const saved = await apiRequest('/staff/finance/accounting/payables/reconciliation/snapshots?' +
        new URLSearchParams({ asOfDate }), {
        method: 'POST', credentials: 'include',
        headers: { [csrf.headerName]: csrf.token },
      });
      setSelectedSnapshot(saved);
      setData(saved.reconciliation);
      setHistory(current => [saved, ...current.filter(item => item.id !== saved.id)].slice(0, 100));
    } catch (requestError) {
      setHistoryError(errorMessage(requestError));
    } finally {
      setSnapshotBusy(false);
    }
  }

  async function openSnapshot(id) {
    setHistoryError('');
    try {
      const snapshot = await apiRequest('/staff/finance/accounting/payables/reconciliation/snapshots/' + encodeURIComponent(id), {
        credentials: 'include',
      });
      setSelectedSnapshot(snapshot);
      setAsOfDate(snapshot.asOfDate);
    } catch (requestError) {
      setHistoryError(errorMessage(requestError));
    }
  }

  const displayData = selectedSnapshot ? selectedSnapshot.reconciliation : data;

  if (!enabled) return null;
  return <section className="data-panel accounting-payable-reconciliation">
    <div className="panel-heading">
      <div><p className="eyebrow">PURCHASING · GENERAL LEDGER CONTROL</p><h2>Supplier Payable reconciliation</h2>
        <p className="table-panel-subtitle">Compare posted supplier invoices, credit notes and payments with the effective-dated Supplier Payable control account. Pending source events are shown separately.</p>
      </div>
      <div className="accounting-reconciliation-controls">
        <label>As of date<input type="date" value={asOfDate} onChange={event => { setAsOfDate(event.target.value); setSelectedSnapshot(null); }} /></label>
        <button className="quiet-button" type="button" onClick={() => { setSelectedSnapshot(null); setReload(value => value + 1); }} disabled={loading || !asOfDate}>Refresh</button>
        <button className="quiet-button" type="button" onClick={captureSnapshot} disabled={snapshotBusy || loading || !data || !asOfDate}>{snapshotBusy ? "Saving…" : "Save snapshot"}</button>\n        <button className="quiet-button" type="button" onClick={() => exportReconciliationCsv(displayData, selectedSnapshot)} disabled={!displayData}>Export CSV</button>
      </div>
    </div>
    <div className="accounting-reconciliation-history">
      <div className="panel-heading">
        <div><h3>Saved reconciliation history</h3><p className="table-panel-subtitle">Snapshots preserve the result and pending-posting evidence as it was recorded. Later changes do not rewrite earlier captures.</p></div>
        <span>{history.length} saved</span>
      </div>
      {historyError && <p className="inline-error" role="alert">{historyError}</p>}
      {historyLoading && <p className="panel-empty" role="status">Loading saved snapshots…</p>}
      {!historyLoading && history.length > 0 && <div className="finance-table-wrap"><table className="finance-table">
        <thead><tr><th>As-of date</th><th>Captured</th><th>Captured by</th><th>Action</th></tr></thead>
        <tbody>{history.map(item => <tr key={item.id}>
          <td>{item.asOfDate}</td><td>{item.capturedAt ? new Date(item.capturedAt).toLocaleString() : "—"}</td>
          <td>{item.capturedBy}</td><td><button className="text-button" type="button" onClick={() => openSnapshot(item.id)}>View snapshot</button></td>
        </tr>)}</tbody>
      </table></div>}
      {!historyLoading && history.length === 0 && <p className="panel-empty">No saved snapshots yet. Load a reconciliation and save it to establish an audit point.</p>}
      {selectedSnapshot && <p className="finance-footnote">Viewing saved snapshot captured {new Date(selectedSnapshot.capturedAt).toLocaleString()} by {selectedSnapshot.capturedBy}. This is a frozen historical result, not a live recalculation.</p>}
    </div>
    {error && <p className="inline-error" role="alert">{error}</p>}
    {loading && <p className="panel-empty" role="status">Loading supplier payable reconciliation…</p>}
    {!loading && displayData && <>
      <p className="finance-footnote">{displayData.accountingBasis}</p>
      {displayData.currencies?.length ? <div className="accounting-reconciliation-currencies">
        {displayData.currencies.map(currency => <article className="accounting-reconciliation-currency" key={currency.currency}>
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
          <span>{displayData.pendingPostings?.length || 0} pending</span>
        </div>
        {displayData.pendingPostings?.length ? <div className="finance-table-wrap"><table className="finance-table">
          <thead><tr><th>Source</th><th>Reference</th><th>Supplier</th><th>Currency</th><th>Effective date</th><th>Status</th><th>Reason</th></tr></thead>
          <tbody>{displayData.pendingPostings.map(row => <tr key={row.sourceType + row.sourceId}>
            <td>{sourceLabel(row.sourceType)}</td><td>{row.sourceReference}</td><td>{row.supplierName}</td>
            <td>{row.currency}</td><td>{row.effectiveDate}</td><td><span className="status-pill status-offline">{row.status}</span></td><td>{row.detail || 'No posting detail supplied.'}</td>
          </tr>)}</tbody>
        </table></div> : <p className="panel-empty">No missing or blocked supplier source postings through this date.</p>}
      </div>
    </>}
    <p className="finance-footnote">Balances are not combined across currencies. Operational items with missing or blocked source postings are excluded from posted totals and listed above. A GL difference may also reflect manual journals or opening balances without supplier-level allocations; investigate rather than forcing the balances to match. This is a control reconciliation, not a formal financial statement.</p>
  </section>;
}
