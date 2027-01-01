import { useEffect, useState } from 'react';
import { apiRequest } from './lib/api.js';

function today() {
  return new Date().toISOString().slice(0, 10);
}
function money(value, currency) {
  const amount = Number(value) || 0;
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);
  } catch {
    return amount.toFixed(2) + ' ' + currency;
  }
}
function csvCell(value) {
  let text = String(value ?? '');
  if (/^[\\s]*[=+@-]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}
function exportTrialBalanceCsv(report) {
  if (!report || !Array.isArray(report.currencies) || !report.currencies.length) return;
  const rows = [
    ['Report', 'Trial balance'],
    ['As of date', report.asOfDate],
    ['Accounting basis', report.accountingBasis || ''],
    [],
    ['Currency', 'Account code', 'Account name', 'Account type', 'Normal balance', 'Debit balance', 'Credit balance'],
  ];
  for (const currency of report.currencies) {
    for (const account of currency.accounts || []) {
      rows.push([currency.currency, account.accountCode, account.accountName, account.accountType,
        account.normalBalance, account.debitBalance, account.creditBalance]);
    }
    rows.push([currency.currency, '', 'TOTAL', '', '',
      currency.totalDebitBalances, currency.totalCreditBalances]);
    rows.push([currency.currency, '', 'Posted journals', currency.postedJournalCount, '', '', '']);
    rows.push([]);
  }
  const csv = '\\uFEFF' + rows.map(row => row.map(csvCell).join(',')).join('\\r\\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'trial-balance-' + report.asOfDate + '.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
function errorText(error) {
  return error?.body?.detail || error?.message || 'The trial balance could not be loaded.';
}

export default function AccountingTrialBalance({ enabled = false }) {
  const [asOfDate, setAsOfDate] = useState(today);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!enabled || !asOfDate) return undefined;
    const controller = new AbortController();
    setLoading(true);
    setError('');
    apiRequest('/staff/finance/accounting/trial-balance?' + new URLSearchParams({ asOfDate }), {
      credentials: 'include',
      signal: controller.signal,
    }).then(result => {
      if (!controller.signal.aborted) setReport(result);
    }).catch(requestError => {
      if (!controller.signal.aborted) {
        setReport(null);
        setError(errorText(requestError));
      }
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [enabled, asOfDate, reload]);

  if (!enabled) return null;
  const currencies = Array.isArray(report?.currencies) ? report.currencies : [];

  return <section className="accounting-trial-balance" aria-labelledby="accounting-trial-balance-title">
    <div className="panel-heading accounting-trial-balance-heading">
      <div>
        <p className="eyebrow">GENERAL LEDGER REPORT</p>
        <h3 id="accounting-trial-balance-title">Trial balance</h3>
        <p className="table-panel-subtitle">Balances from posted journals through the selected effective date. Each currency is kept separate.</p>
      </div>
      <div className="accounting-reconciliation-controls">
        <label>As of date
          <input type="date" value={asOfDate} max={today()} onChange={event => setAsOfDate(event.target.value)} />
        </label>
        <button className="quiet-button" type="button" onClick={() => setReload(value => value + 1)} disabled={loading || !asOfDate}>
          {loading ? 'Loading…' : 'Refresh'}
        </button>
        <button className="quiet-button" type="button" onClick={() => exportTrialBalanceCsv(report)} disabled={loading || !currencies.length}>
          Export CSV
        </button>
      </div>
    </div>
    {error && <p className="inline-error" role="alert">{error}</p>}
    {loading && !report && <p className="panel-empty" role="status">Loading posted ledger balances…</p>}
    {!loading && !error && !currencies.length && <p className="panel-empty">No posted journal balances exist on or before {asOfDate}.</p>}
    {currencies.length > 0 && <div className="accounting-trial-balance-currencies">
      {currencies.map(currency => {
        const max = Math.max(currency.totalDebitBalances || 0, currency.totalCreditBalances || 0, 0.01);
        const debitWidth = Math.max(0, Math.min(100, (Number(currency.totalDebitBalances || 0) / max) * 100));
        const creditWidth = Math.max(0, Math.min(100, (Number(currency.totalCreditBalances || 0) / max) * 100));
        return <article className="accounting-trial-balance-currency" key={currency.currency}>
          <div className="accounting-trial-balance-currency-title">
            <div><h4>{currency.currency}</h4><small>{currency.postedJournalCount} posted journal{currency.postedJournalCount === 1 ? '' : 's'} · {currency.accounts?.length || 0} accounts</small></div>
            <span className={currency.balanced ? 'accounting-trial-balance-status is-balanced' : 'accounting-trial-balance-status is-unbalanced'}>
              {currency.balanced ? 'Balanced' : 'Difference ' + money(currency.difference, currency.currency)}
            </span>
          </div>
          <div className="accounting-trial-balance-visual" role="img" aria-label={'Debit balances ' + money(currency.totalDebitBalances, currency.currency) + '; credit balances ' + money(currency.totalCreditBalances, currency.currency)}>
            <div><span>Debit balances</span><strong>{money(currency.totalDebitBalances, currency.currency)}</strong><div className="accounting-trial-balance-track"><i style={{ width: debitWidth + '%' }} /></div></div>
            <div><span>Credit balances</span><strong>{money(currency.totalCreditBalances, currency.currency)}</strong><div className="accounting-trial-balance-track"><i style={{ width: creditWidth + '%' }} /></div></div>
          </div>
          <div className="finance-table-wrap">
            <table className="finance-table">
              <thead><tr><th>Account</th><th>Type</th><th>Debit balance</th><th>Credit balance</th></tr></thead>
              <tbody>{(currency.accounts || []).map(account => <tr key={account.accountId}>
                <td><strong>{account.accountCode}</strong> · {account.accountName}</td>
                <td>{account.accountType}</td>
                <td>{Number(account.debitBalance) ? money(account.debitBalance, currency.currency) : '—'}</td>
                <td>{Number(account.creditBalance) ? money(account.creditBalance, currency.currency) : '—'}</td>
              </tr>)}</tbody>
              <tfoot><tr><th colSpan="2">Totals</th><th>{money(currency.totalDebitBalances, currency.currency)}</th><th>{money(currency.totalCreditBalances, currency.currency)}</th></tr></tfoot>
            </table>
          </div>
        </article>;
      })}
    </div>}
    {report?.accountingBasis && <p className="finance-footnote accounting-trial-balance-basis">{report.accountingBasis}</p>}
  </section>;
}
