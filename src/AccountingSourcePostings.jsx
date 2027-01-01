import { useEffect, useState } from 'react';
import { apiRequest } from './lib/api.js';

function errorMessage(error) {
  return error?.body?.detail || error?.message || 'The source posting request could not be completed.';
}
function sourceLabel(type) {
  if (type === 'ORDER_SALE') return 'Order sale';
  if (type === 'ORDER_REFUND') return 'Order refund';
  if (type === 'INVENTORY_COGS') return 'Inventory COGS';
  if (type === 'INVENTORY_ADJUSTMENT') return 'Inventory valuation';
  if (type === 'SUPPLIER_INVOICE') return 'Supplier invoice';
  if (type === 'SUPPLIER_CREDIT_NOTE') return 'Supplier credit note';
  if (type === 'SUPPLIER_PAYMENT') return 'Supplier payment';
  if (type === 'EXPENSE_BILL') return 'Expense bill';
  if (type === 'EXPENSE_PAYMENT') return 'Expense payment';
  return type || 'Accounting source';
}
function dateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}
async function postJson(path) {
  const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
  return apiRequest(path, {
    method: 'POST', credentials: 'include',
    headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
    body: '{}',
  });
}

export default function AccountingSourcePostings({ enabled = false }) {
  const [rows, setRows] = useState([]);
  const [expandedId, setExpandedId] = useState('');
  const [attemptRows, setAttemptRows] = useState({});
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!enabled) return undefined;
    const controller = new AbortController();
    setLoading(true);
    setError('');
    apiRequest('/staff/finance/accounting/source-postings', {
      credentials: 'include', signal: controller.signal,
    }).then(data => {
      if (!controller.signal.aborted) setRows(Array.isArray(data) ? data : []);
    }).catch(requestError => {
      if (!controller.signal.aborted) setError(errorMessage(requestError));
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [enabled, reload]);

  async function toggleAttempts(id) {
    if (expandedId === id) {
      setExpandedId('');
      return;
    }
    setExpandedId(id);
    if (attemptRows[id]) return;
    setBusy('attempts-' + id);
    setError('');
    try {
      const data = await apiRequest('/staff/finance/accounting/source-postings/' + encodeURIComponent(id) + '/attempts', { credentials: 'include' });
      setAttemptRows(current => ({ ...current, [id]: Array.isArray(data) ? data : [] }));
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy('');
    }
  }

  async function retry(id) {
    setBusy('retry-' + id);
    setError('');
    setNotice('');
    try {
      const result = await postJson('/staff/finance/accounting/source-postings/' + encodeURIComponent(id) + '/retry');
      setNotice(result.status === 'POSTED'
        ? 'The source event has now been posted. Repeated retries will not create another journal.'
        : 'The source event remains blocked. Review the latest reason and correct the configuration.');
      setAttemptRows(current => { const next = { ...current }; delete next[id]; return next; });
      setReload(value => value + 1);
      if (expandedId === id) {
        const data = await apiRequest('/staff/finance/accounting/source-postings/' + encodeURIComponent(id) + '/attempts', { credentials: 'include' });
        setAttemptRows(current => ({ ...current, [id]: Array.isArray(data) ? data : [] }));
      }
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy('');
    }
  }

  const statusCounts = rows.reduce((counts, row) => {
    const status = ['POSTED', 'BLOCKED', 'EXCLUDED'].includes(row.status) ? row.status : 'OTHER';
    counts[status] += 1;
    return counts;
  }, { POSTED: 0, BLOCKED: 0, EXCLUDED: 0, OTHER: 0 });
  const sampleTotal = rows.length;

  if (!enabled) return null;
  return <section className="data-panel accounting-source-postings">
    <div className="panel-heading"><div><p className="eyebrow">AUTOMATIC ACCOUNTING</p><h2>Source posting activity</h2><p className="table-panel-subtitle">Sales, refunds, inventory valuation events, supplier invoices/payments and expense bills/payments are posted only when source evidence and effective account mappings are complete. Blocked events do not stop the operational workflow.</p></div><button className="quiet-button" type="button" onClick={() => setReload(value => value + 1)} disabled={loading || Boolean(busy)}>Refresh</button></div>
    {error && <p className="inline-error" role="alert">{error}</p>}
    {notice && <p className="notice-message" role="status">{notice}</p>}
    {loading && <p className="panel-empty" role="status">Loading source posting activity…</p>}
    {!loading && rows.length > 0 && <div className="accounting-source-health" aria-label="Source posting health for the latest loaded events">
      <div className="accounting-source-health-metrics">
        <article><span>Posted</span><strong>{statusCounts.POSTED}</strong></article>
        <article><span>Blocked</span><strong>{statusCounts.BLOCKED}</strong></article>
        <article><span>Excluded</span><strong>{statusCounts.EXCLUDED}</strong></article>
        <article><span>Other</span><strong>{statusCounts.OTHER}</strong></article>
      </div>
      <div className="accounting-source-health-bar" role="img" aria-label={statusCounts.POSTED + ' posted, ' + statusCounts.BLOCKED + ' blocked, ' + statusCounts.EXCLUDED + ' excluded, ' + statusCounts.OTHER + ' other out of ' + sampleTotal + ' latest source events'}>
        {statusCounts.POSTED > 0 && <span className="posted" style={{ width: (statusCounts.POSTED / sampleTotal * 100) + '%' }} />}
        {statusCounts.BLOCKED > 0 && <span className="blocked" style={{ width: (statusCounts.BLOCKED / sampleTotal * 100) + '%' }} />}
        {statusCounts.EXCLUDED > 0 && <span className="excluded" style={{ width: (statusCounts.EXCLUDED / sampleTotal * 100) + '%' }} />}
        {statusCounts.OTHER > 0 && <span className="other" style={{ width: (statusCounts.OTHER / sampleTotal * 100) + '%' }} />}
      </div>
      <p className="finance-footnote">Status distribution for the latest {sampleTotal} source events returned by the ledger. Excluded events are intentionally not journaled; blocked events need review. This is not a measure of financial value.</p>
    </div>}
    {rows.length ? <div className="accounting-source-list">{rows.map(row => <article className="accounting-source-card" key={row.id}>
      <div className="accounting-source-header">
        <div><strong>{sourceLabel(row.sourceType)} · {row.sourceReference}</strong><small>{row.eventType} · {row.currency || 'Currency unavailable'} · Recorded by {row.createdBy}</small></div>
        <span className={'status-pill ' + (row.status === 'POSTED' ? 'status-configured' : row.status === 'BLOCKED' ? 'status-offline' : '')}>{row.status}</span>
      </div>
      {row.detail && <p className="accounting-source-detail">{row.detail}</p>}
      <div className="accounting-source-meta"><span>{row.attemptCount} attempt{row.attemptCount === 1 ? '' : 's'}</span><span>Last attempt: {dateTime(row.lastAttemptAt)} by {row.lastAttemptBy || '—'}</span>{row.journalEntryId && <span>Journal: {row.journalEntryId}</span>}</div>
      <div className="accounting-source-actions">
        <button className="text-button" type="button" onClick={() => toggleAttempts(row.id)} disabled={busy === 'attempts-' + row.id}>{expandedId === row.id ? 'Hide attempts' : 'View attempts'}</button>
        {row.status === 'BLOCKED' && <button className="quiet-button" type="button" onClick={() => retry(row.id)} disabled={Boolean(busy)}>{busy === 'retry-' + row.id ? 'Retrying…' : 'Retry posting'}</button>}
      </div>
      {expandedId === row.id && <div className="accounting-source-attempts">
        {attemptRows[row.id]?.length ? attemptRows[row.id].map(attempt => <div key={attempt.attemptNumber}>
          <strong>Attempt {attempt.attemptNumber} · {attempt.outcome}</strong><small>{dateTime(attempt.attemptedAt)} · {attempt.attemptedBy}</small>{attempt.detail && <p>{attempt.detail}</p>}
        </div>) : <p className="panel-empty">{busy === 'attempts-' + row.id ? 'Loading attempt history…' : 'No attempt details are available.'}</p>}
      </div>}
    </article>)}</div> : !loading && <p className="panel-empty">No source posting events have been recorded yet.</p>}
    <p className="finance-footnote">This activity covers order completion, refunds, actual valued inventory issues, priced receipts, waste, count reductions and evidence-backed count gains, plus supplier invoice recognition/settlement and expense bill/payment postings. Estimated shortage costs are excluded from Inventory asset postings. Opening valuations belong in opening balances, transfers do not change total inventory value, and base-currency revaluations are not auto-posted. The chart summarizes event counts, not money values.</p>
  </section>;
}
