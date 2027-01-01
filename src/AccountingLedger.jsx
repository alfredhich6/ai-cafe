import { useEffect, useMemo, useState } from 'react';
import { apiRequest } from './lib/api.js';
import AccountingSourcePostings from './AccountingSourcePostings.jsx';
import AccountingPayableReconciliation from './AccountingPayableReconciliation.jsx';
import AccountingTrialBalance from './AccountingTrialBalance.jsx';

function today() {
  const date = new Date();
  return date.toISOString().slice(0, 10);
}
function daysAgo(value, days) {
  const date = new Date(value + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}
function requestId() {
  return window.crypto?.randomUUID?.() || 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    return (c === 'x' ? r : (r & 3 | 8)).toString(16);
  });
}
function amountCents(value) {
  if (!/^\d+(?:\.\d{1,2})?$/.test(String(value ?? '').trim())) return null;
  const [whole, fraction = ''] = String(value).trim().split('.');
  return Number(whole) * 100 + Number((fraction + '00').slice(0, 2));
}
function errorText(error) {
  return error?.body?.detail || error?.message || 'The accounting service could not complete this request.';
}
async function sendJson(path, payload) {
  const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
  return apiRequest(path, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
    body: JSON.stringify(payload),
  });
}

const accountTypes = [
  ['ASSET', 'Asset'], ['LIABILITY', 'Liability'], ['EQUITY', 'Equity'],
  ['REVENUE', 'Revenue'], ['EXPENSE', 'Expense'],
];

export default function AccountingLedger({ enabled = false, onRefresh }) {
  const [accounts, setAccounts] = useState([]);
  const [journals, setJournals] = useState([]);
  const [mappingKeys, setMappingKeys] = useState([]);
  const [currentMappings, setCurrentMappings] = useState([]);
  const [mappingHistory, setMappingHistory] = useState([]);
  const [openingBalances, setOpeningBalances] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reload, setReload] = useState(0);
  const [accountForm, setAccountForm] = useState({ code: '', name: '', type: 'ASSET', currency: '' });
  const [journalForm, setJournalForm] = useState({
    effectiveDate: today(), currency: 'EUR', description: '',
    lines: [{ accountId: '', description: '', debit: '', credit: '' }, { accountId: '', description: '', debit: '', credit: '' }],
  });
  const [journalRequestId, setJournalRequestId] = useState(requestId);
  const [reverseTarget, setReverseTarget] = useState(null);
  const [reverseReason, setReverseReason] = useState('');
  const [reverseRequestId, setReverseRequestId] = useState(requestId);
  const [mappingForm, setMappingForm] = useState({ mappingKey: 'SALES_REVENUE', accountId: '', effectiveFrom: today(), reason: '' });
  const [mappingRequestId, setMappingRequestId] = useState(requestId);
  const [openingForm, setOpeningForm] = useState({ effectiveDate: today(), currency: 'EUR', evidence: '', offsetAccountId: '', lines: [{ accountId: '', description: '', debit: '', credit: '' }] });
  const [openingRequestId, setOpeningRequestId] = useState(requestId);

  useEffect(() => {
    if (!enabled) return undefined;
    const controller = new AbortController();
    setLoading(true);
    setError('');
    const end = today();
    const options = { credentials: 'include', signal: controller.signal };
    Promise.all([
      apiRequest('/staff/finance/accounting/accounts', options),
      apiRequest('/staff/finance/accounting/journals?' + new URLSearchParams({ fromDate: daysAgo(end, 90), toDate: end }), options),
      apiRequest('/staff/finance/accounting/mapping-keys', options),
      apiRequest('/staff/finance/accounting/mappings/current', options),
      apiRequest('/staff/finance/accounting/mappings', options),
      apiRequest('/staff/finance/accounting/opening-balances', options),
    ]).then(([accountRows, journalRows, keyRows, currentRows, historyRows, openingRows]) => {
      if (controller.signal.aborted) return;
      setAccounts(Array.isArray(accountRows) ? accountRows : []);
      setJournals(Array.isArray(journalRows) ? journalRows : []);
      setMappingKeys(Array.isArray(keyRows) ? keyRows : []);
      setCurrentMappings(Array.isArray(currentRows) ? currentRows : []);
      setMappingHistory(Array.isArray(historyRows) ? historyRows : []);
      setOpeningBalances(Array.isArray(openingRows) ? openingRows : []);
    }).catch(requestError => {
      if (!controller.signal.aborted) setError(errorText(requestError));
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [enabled, reload]);

  const activeAccounts = useMemo(() => accounts.filter(account => account.active), [accounts]);
  const journalAnalytics = useMemo(() => {
    const posted = journals.filter(journal => journal.status === 'POSTED');
    const drafts = journals.filter(journal => journal.status === 'DRAFT');
    const byCurrency = new Map();
    for (const journal of posted) {
      const currency = journal.currency || 'Unknown';
      const month = String(journal.effectiveDate || '').slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(month)) continue;
      const debit = (journal.lines || []).reduce((sum, line) => sum + (Number(line.debit) || 0), 0);
      if (!byCurrency.has(currency)) byCurrency.set(currency, new Map());
      const months = byCurrency.get(currency);
      months.set(month, (months.get(month) || 0) + debit);
    }
    const series = [...byCurrency.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([currency, months]) => {
      const values = [...months.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-6);
      return { currency, values, maximum: Math.max(1, ...values.map(([, amount]) => amount)) };
    });
    return { postedCount: posted.length, draftCount: drafts.length, series };
  }, [journals]);
  const totals = useMemo(() => journalForm.lines.reduce((result, line) => {
    result.debit += amountCents(line.debit) ?? 0;
    result.credit += amountCents(line.credit) ?? 0;
    return result;
  }, { debit: 0, credit: 0 }), [journalForm.lines]);
  const linesValid = journalForm.lines.length >= 2 && journalForm.lines.every(line => {
    const debit = amountCents(line.debit);
    const credit = amountCents(line.credit);
    return line.accountId && debit !== null && credit !== null && ((debit > 0 && credit === 0) || (credit > 0 && debit === 0));
  });
  const journalValid = journalForm.effectiveDate && /^[A-Z]{3}$/.test(journalForm.currency.trim().toUpperCase())
    && journalForm.description.trim() && linesValid && totals.debit > 0 && totals.debit === totals.credit;
  const selectedMappingKey = mappingKeys.find(item => item.mappingKey === mappingForm.mappingKey);
  const mappingAccounts = activeAccounts.filter(account => account.accountType === selectedMappingKey?.requiredAccountType);
  const mappingValid = Boolean(selectedMappingKey && mappingAccounts.some(account => account.id === mappingForm.accountId)
    && mappingForm.effectiveFrom && mappingForm.reason.trim());
  const openingTotals = useMemo(() => openingForm.lines.reduce((result, line) => {
    result.debit += amountCents(line.debit) ?? 0;
    result.credit += amountCents(line.credit) ?? 0;
    return result;
  }, { debit: 0, credit: 0 }), [openingForm.lines]);
  const openingAccountIds = openingForm.lines.map(line => line.accountId).filter(Boolean);
  const openingLinesValid = openingForm.lines.length > 0 && new Set(openingAccountIds).size === openingAccountIds.length
    && openingForm.lines.every(line => {
      const debit = amountCents(line.debit);
      const credit = amountCents(line.credit);
      const account = activeAccounts.find(item => item.id === line.accountId);
      return Boolean(account && (!account.currency || account.currency === openingForm.currency.toUpperCase())
        && debit !== null && credit !== null && ((debit > 0 && credit === 0) || (credit > 0 && debit === 0)));
    });
  const openingDifference = openingTotals.debit - openingTotals.credit;
  const offsetAccounts = activeAccounts.filter(account => account.accountType === 'EQUITY'
    && (!account.currency || account.currency === openingForm.currency.toUpperCase())
    && !openingAccountIds.includes(account.id));
  const openingCurrencyExists = openingBalances.some(batch => batch.currency === openingForm.currency.toUpperCase());
  const openingValid = Boolean(openingForm.effectiveDate && /^[A-Z]{3}$/.test(openingForm.currency.trim().toUpperCase())
    && openingForm.evidence.trim() && openingLinesValid && openingTotals.debit + openingTotals.credit > 0
    && (openingDifference === 0 || offsetAccounts.some(account => account.id === openingForm.offsetAccountId))
    && !openingCurrencyExists);

  function changeJournal(patch) {
    setJournalForm(current => ({ ...current, ...patch }));
    setJournalRequestId(requestId());
  }
  function changeLine(index, patch) {
    setJournalForm(current => ({ ...current, lines: current.lines.map((line, i) => i === index ? { ...line, ...patch } : line) }));
    setJournalRequestId(requestId());
  }
  function changeMapping(patch) {
    setMappingForm(current => ({ ...current, ...patch }));
    setMappingRequestId(requestId());
  }
  function changeOpening(patch) {
    setOpeningForm(current => ({ ...current, ...patch }));
    setOpeningRequestId(requestId());
  }
  function changeOpeningLine(index, patch) {
    setOpeningForm(current => ({ ...current, lines: current.lines.map((line, i) => i === index ? { ...line, ...patch } : line) }));
    setOpeningRequestId(requestId());
  }
  async function createMapping(event) {
    event.preventDefault();
    if (!mappingValid || busy) return;
    setBusy('mapping');
    setError('');
    setNotice('');
    try {
      await sendJson('/staff/finance/accounting/mappings', {
        mappingKey: mappingForm.mappingKey, accountId: mappingForm.accountId,
        effectiveFrom: mappingForm.effectiveFrom, reason: mappingForm.reason.trim(), requestId: mappingRequestId,
      });
      setMappingForm(current => ({ ...current, reason: '' }));
      setMappingRequestId(requestId());
      setNotice('A new effective-dated account mapping version was recorded. Earlier versions remain in history.');
      setReload(value => value + 1);
    } catch (requestError) {
      setError(errorText(requestError));
    } finally {
      setBusy('');
    }
  }
  async function createOpeningBalance(event) {
    event.preventDefault();
    if (!openingValid || busy) return;
    setBusy('opening');
    setError('');
    setNotice('');
    try {
      await sendJson('/staff/finance/accounting/opening-balances', {
        effectiveDate: openingForm.effectiveDate,
        currency: openingForm.currency.trim().toUpperCase(),
        evidence: openingForm.evidence.trim(),
        requestId: openingRequestId,
        offsetAccountId: openingDifference === 0 ? null : openingForm.offsetAccountId,
        lines: openingForm.lines.map(line => ({
          accountId: line.accountId, description: line.description.trim() || null,
          debit: Number(line.debit || 0), credit: Number(line.credit || 0),
        })),
      });
      setOpeningForm({ effectiveDate: today(), currency: 'EUR', evidence: '', offsetAccountId: '', lines: [{ accountId: '', description: '', debit: '', credit: '' }] });
      setOpeningRequestId(requestId());
      setNotice('Opening balances were posted as one balanced, linked journal. This currency is now locked against a second opening batch.');
      setReload(value => value + 1);
      onRefresh?.();
    } catch (requestError) {
      setError(errorText(requestError));
    } finally {
      setBusy('');
    }
  }
  async function createAccount(event) {
    event.preventDefault();
    setBusy('account');
    setError('');
    setNotice('');
    try {
      await sendJson('/staff/finance/accounting/accounts', {
        code: accountForm.code.trim(), name: accountForm.name.trim(), type: accountForm.type,
        currency: accountForm.currency.trim() ? accountForm.currency.trim().toUpperCase() : null,
      });
      setAccountForm({ code: '', name: '', type: 'ASSET', currency: '' });
      setNotice('Account created.');
      setReload(value => value + 1);
      onRefresh?.();
    } catch (requestError) {
      setError(errorText(requestError));
    } finally {
      setBusy('');
    }
  }
  async function deactivateAccount(account) {
    if (!window.confirm('Deactivate ' + account.accountCode + ' — ' + account.name + '? It will remain in historical journals.')) return;
    setBusy('account-' + account.id);
    setError('');
    setNotice('');
    try {
      await sendJson('/staff/finance/accounting/accounts/' + encodeURIComponent(account.id) + '/deactivate', {});
      setNotice('Account deactivated. Historical journal references are preserved.');
      setReload(value => value + 1);
    } catch (requestError) {
      setError(errorText(requestError));
    } finally {
      setBusy('');
    }
  }
  async function createDraft(event) {
    event.preventDefault();
    if (!journalValid || busy) return;
    setBusy('journal');
    setError('');
    setNotice('');
    const payload = {
      effectiveDate: journalForm.effectiveDate,
      currency: journalForm.currency.trim().toUpperCase(),
      description: journalForm.description.trim(),
      sourceType: 'MANUAL',
      sourceReference: null,
      requestId: journalRequestId,
      lines: journalForm.lines.map(line => ({
        accountId: line.accountId,
        description: line.description.trim() || null,
        debit: Number(line.debit || 0),
        credit: Number(line.credit || 0),
      })),
    };
    try {
      await sendJson('/staff/finance/accounting/journals', payload);
      setJournalForm({ effectiveDate: today(), currency: 'EUR', description: '', lines: [
        { accountId: '', description: '', debit: '', credit: '' },
        { accountId: '', description: '', debit: '', credit: '' },
      ] });
      setJournalRequestId(requestId());
      setNotice('Journal draft created. Review it in the journal history before posting.');
      setReload(value => value + 1);
      onRefresh?.();
    } catch (requestError) {
      setError(errorText(requestError));
    } finally {
      setBusy('');
    }
  }
  async function postJournal(journal) {
    if (!window.confirm('Post this balanced journal? Posted entries cannot be edited; corrections require a reversal.')) return;
    setBusy('post-' + journal.id);
    setError('');
    setNotice('');
    try {
      await sendJson('/staff/finance/accounting/journals/' + encodeURIComponent(journal.id) + '/post', {});
      setNotice('Journal posted and locked.');
      setReload(value => value + 1);
    } catch (requestError) {
      setError(errorText(requestError));
    } finally {
      setBusy('');
    }
  }
  async function reverseJournal(event) {
    event.preventDefault();
    if (!reverseTarget || !reverseReason.trim()) return;
    setBusy('reverse');
    setError('');
    setNotice('');
    try {
      await sendJson('/staff/finance/accounting/journals/' + encodeURIComponent(reverseTarget.id) + '/reverse', {
        requestId: reverseRequestId, effectiveDate: today(), reason: reverseReason.trim(),
      });
      setNotice('A linked reversal journal was posted. The original entry remains unchanged.');
      setReverseTarget(null);
      setReverseReason('');
      setReverseRequestId(requestId());
      setReload(value => value + 1);
    } catch (requestError) {
      setError(errorText(requestError));
    } finally {
      setBusy('');
    }
  }

  if (!enabled) return null;
  return <section className="data-panel accounting-ledger-panel">
    <div className="panel-heading">
      <div><p className="eyebrow">GENERAL LEDGER</p><h2>Accounting ledger</h2><p className="table-panel-subtitle">Maintain the chart of accounts and controlled manual journals. This is not yet a complete Profit & Loss or Balance Sheet.</p></div>
      <span>{accounts.length} accounts · {journals.length} journals</span>
    </div>
    {error && <p className="inline-error" role="alert">{error}</p>}
    {notice && <p className="notice-message" role="status">{notice}</p>}
    {loading && <p className="panel-empty" role="status">Loading accounting records…</p>}


    <section className="accounting-insights" aria-label="Accounting activity insights">
      <div className="panel-heading"><div><p className="eyebrow">LEDGER AT A GLANCE</p><h3>Accounting activity</h3><p className="table-panel-subtitle">Visual summary of the posted journals currently loaded for the last 90 days. These are journal movements, not account balances or formal financial statements.</p></div></div>
      <div className="accounting-insight-metrics">
        <article><span>Posted journals</span><strong>{journalAnalytics.postedCount}</strong><small>Included in the activity charts</small></article>
        <article><span>Draft journals</span><strong>{journalAnalytics.draftCount}</strong><small>Not included in posted activity</small></article>
        <article><span>Active accounts</span><strong>{activeAccounts.length}</strong><small>Available for new postings</small></article>
      </div>
      {journalAnalytics.series.length ? <div className="accounting-activity-charts">
        {journalAnalytics.series.map(series => <article className="accounting-activity-chart" key={series.currency}>
          <div className="accounting-chart-heading"><strong>Posted journal debits · {series.currency}</strong><span>{series.values.length} month{series.values.length === 1 ? '' : 's'}</span></div>
          <div className="accounting-chart-bars" role="img" aria-label={'Posted journal debit totals by month in ' + series.currency + '; values are not cash flow or account balances'}>
            {series.values.map(([month, amount]) => <div className="accounting-chart-column" key={month} title={month + ': ' + amount.toFixed(2) + ' ' + series.currency}>
              <strong>{amount.toLocaleString(undefined, { maximumFractionDigits: 0 })}</strong>
              <div className="accounting-chart-track"><span style={{ height: Math.max(3, amount / series.maximum * 100) + '%' }} /></div>
              <small>{month.slice(5)}</small>
            </div>)}
          </div>
          <p className="finance-footnote">Monthly total debits across posted journals. Each journal is balanced, so total credits equal total debits. Amounts are never combined across currencies.</p>
        </article>)}
      </div> : <p className="panel-empty">No posted journals are available for the current 90-day view. Drafts are excluded from these charts.</p>}
    </section>

    <div className="accounting-ledger-grid">
      <section className="accounting-subpanel">
        <div className="panel-heading"><div><h3>Chart of accounts</h3><p className="table-panel-subtitle">Account type determines the normal debit or credit balance.</p></div></div>
        {accounts.length ? <div className="finance-table-wrap"><table className="finance-table">
          <thead><tr><th>Code</th><th>Account</th><th>Type</th><th>Normal</th><th>Currency</th><th>Status</th><th /></tr></thead>
          <tbody>{accounts.map(account => <tr key={account.id}>
            <td><strong>{account.accountCode}</strong></td><td>{account.name}{account.systemAccount && <small className="accounting-system-label">System</small>}</td>
            <td>{account.accountType}</td><td>{account.normalBalance}</td><td>{account.currency || 'Any'}</td>
            <td>{account.active ? 'Active' : 'Inactive'}</td>
            <td>{account.active && !account.systemAccount && <button className="text-button" type="button" disabled={busy === 'account-' + account.id} onClick={() => deactivateAccount(account)}>{busy === 'account-' + account.id ? 'Saving…' : 'Deactivate'}</button>}</td>
          </tr>)}</tbody>
        </table></div> : !loading && <p className="panel-empty">No accounts have been created yet. Add the café’s accounts below before recording journals.</p>}
        <form className="accounting-form" onSubmit={createAccount}>
          <h4>Add account</h4>
          <div className="accounting-form-grid">
            <label>Account code<input required minLength={2} maxLength={32} pattern="[A-Za-z0-9._-]+" value={accountForm.code} onChange={event => setAccountForm(current => ({ ...current, code: event.target.value }))} placeholder="1000" /></label>
            <label>Account name<input required maxLength={120} value={accountForm.name} onChange={event => setAccountForm(current => ({ ...current, name: event.target.value }))} placeholder="Cash on hand" /></label>
            <label>Type<select value={accountForm.type} onChange={event => setAccountForm(current => ({ ...current, type: event.target.value }))}>{accountTypes.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
            <label>Currency restriction<input maxLength={3} minLength={3} pattern="[A-Za-z]{3}" value={accountForm.currency} onChange={event => setAccountForm(current => ({ ...current, currency: event.target.value.toUpperCase() }))} placeholder="Any currency" /></label>
          </div>
          <p className="finance-footnote">Normal balance: {['ASSET', 'EXPENSE'].includes(accountForm.type) ? 'Debit' : 'Credit'}. Leave currency blank to allow any single journal currency.</p>
          <button className="quiet-button" type="submit" disabled={busy === 'account' || !accountForm.code.trim() || !accountForm.name.trim()}>{busy === 'account' ? 'Creating…' : 'Create account'}</button>
        </form>
      </section>

      <section className="accounting-subpanel">
        <div className="panel-heading"><div><h3>Manual journal</h3><p className="table-panel-subtitle">Drafts are excluded from posted balances. Debits must equal credits.</p></div></div>
        {!activeAccounts.length ? <p className="panel-empty">Create at least two active accounts before preparing a journal.</p> : <form className="accounting-form" onSubmit={createDraft}>
          <div className="accounting-form-grid">
            <label>Effective date<input type="date" required value={journalForm.effectiveDate} onChange={event => changeJournal({ effectiveDate: event.target.value })} /></label>
            <label>Currency<input required maxLength={3} minLength={3} pattern="[A-Za-z]{3}" value={journalForm.currency} onChange={event => changeJournal({ currency: event.target.value.toUpperCase() })} /></label>
            <label className="accounting-description-field">Description<input required maxLength={500} value={journalForm.description} onChange={event => changeJournal({ description: event.target.value })} placeholder="Opening cash balance" /></label>
          </div>
          <div className="accounting-lines">
            {journalForm.lines.map((line, index) => <div className="accounting-line" key={index}>
              <label>Account<select required value={line.accountId} onChange={event => changeLine(index, { accountId: event.target.value })}><option value="">Choose account…</option>{activeAccounts.map(account => <option value={account.id} key={account.id}>{account.accountCode} · {account.name}</option>)}</select></label>
              <label>Line note<input maxLength={300} value={line.description} onChange={event => changeLine(index, { description: event.target.value })} /></label>
              <label>Debit<input inputMode="decimal" required value={line.debit} onChange={event => changeLine(index, { debit: event.target.value, credit: event.target.value ? '0' : line.credit })} placeholder="0.00" /></label>
              <label>Credit<input inputMode="decimal" required value={line.credit} onChange={event => changeLine(index, { credit: event.target.value, debit: event.target.value ? '0' : line.debit })} placeholder="0.00" /></label>
              {journalForm.lines.length > 2 && <button className="text-button accounting-remove-line" type="button" onClick={() => { changeJournal({ lines: journalForm.lines.filter((_, i) => i !== index) }); }}>Remove line</button>}
            </div>)}
          </div>
          <button className="text-button accounting-add-line" type="button" disabled={journalForm.lines.length >= 100} onClick={() => changeJournal({ lines: [...journalForm.lines, { accountId: '', description: '', debit: '', credit: '' }] })}>+ Add journal line</button>
          <div className="accounting-balance-row"><span>Debits <strong>{(totals.debit / 100).toFixed(2)} {journalForm.currency.toUpperCase()}</strong></span><span>Credits <strong>{(totals.credit / 100).toFixed(2)} {journalForm.currency.toUpperCase()}</strong></span><strong className={totals.debit === totals.credit && totals.debit > 0 ? 'accounting-balanced' : 'accounting-unbalanced'}>{totals.debit === totals.credit && totals.debit > 0 ? 'Balanced' : 'Not balanced'}</strong></div>
          <button className="action-button" type="submit" disabled={busy === 'journal' || !journalValid}>{busy === 'journal' ? 'Saving draft…' : 'Create journal draft'}</button>
        </form>}
      </section>
    </div>

    <div className="accounting-configuration-grid">
      <section className="accounting-subpanel">
        <div className="panel-heading"><div><p className="eyebrow">SOURCE ACCOUNTING</p><h3>Account mappings</h3><p className="table-panel-subtitle">Choose which ledger account will be used when each operational source is posted later. Mapping changes are effective-dated and never rewrite earlier versions.</p></div></div>
        <form className="accounting-form" onSubmit={createMapping}>
          <div className="accounting-form-grid">
            <label>Source role<select value={mappingForm.mappingKey} onChange={event => changeMapping({ mappingKey: event.target.value, accountId: '' })}>{mappingKeys.map(item => <option value={item.mappingKey} key={item.mappingKey}>{item.mappingKey} · {item.requiredAccountType}</option>)}</select></label>
            <label>Ledger account<select required value={mappingForm.accountId} onChange={event => changeMapping({ accountId: event.target.value })}><option value="">Choose {selectedMappingKey?.requiredAccountType || 'required'} account…</option>{mappingAccounts.map(account => <option value={account.id} key={account.id}>{account.accountCode} · {account.name}</option>)}</select></label>
            <label>Effective from<input type="date" required min={today()} value={mappingForm.effectiveFrom} onChange={event => changeMapping({ effectiveFrom: event.target.value })} /></label>
            <label>Reason<input required maxLength={300} value={mappingForm.reason} onChange={event => changeMapping({ reason: event.target.value })} placeholder="Why this mapping is being configured" /></label>
          </div>
          {selectedMappingKey && <p className="finance-footnote">{selectedMappingKey.description} Required account type: {selectedMappingKey.requiredAccountType}. Currency-restricted accounts can only be used for matching source currencies.</p>}
          <button className="quiet-button" type="submit" disabled={busy === 'mapping' || !mappingValid}>{busy === 'mapping' ? 'Saving mapping…' : 'Save mapping version'}</button>
        </form>
        <div className="finance-table-wrap"><table className="finance-table">
          <thead><tr><th>Source role</th><th>Account</th><th>Type</th><th>Effective from</th></tr></thead>
          <tbody>{currentMappings.map(item => <tr key={item.id}><td><strong>{item.mappingKey}</strong></td><td>{item.accountCode} · {item.accountName}</td><td>{item.accountType}</td><td>{item.effectiveFrom}</td></tr>)}</tbody>
        </table></div>
        {!currentMappings.length && !loading && <p className="panel-empty">No source-account mappings are configured yet. Mapping configuration does not post transactions automatically.</p>}
        <details className="accounting-history-details"><summary>Mapping version history ({mappingHistory.length})</summary>
          {mappingHistory.length ? <div className="finance-table-wrap"><table className="finance-table"><thead><tr><th>Role</th><th>Account</th><th>Effective from</th><th>Reason</th><th>Recorded by</th></tr></thead><tbody>{mappingHistory.map(item => <tr key={item.id}><td>{item.mappingKey}</td><td>{item.accountCode} · {item.accountName}</td><td>{item.effectiveFrom}</td><td>{item.reason}</td><td>{item.createdBy}</td></tr>)}</tbody></table></div> : <p className="panel-empty">No mapping versions have been recorded.</p>}
        </details>
      </section>

      <section className="accounting-subpanel">
        <div className="panel-heading"><div><p className="eyebrow">LEDGER SETUP</p><h3>Opening balances</h3><p className="table-panel-subtitle">Record the café’s verified starting balances. Each currency can have one opening batch.</p></div></div>
        {openingCurrencyExists
          ? <p className="notice-message" role="status">An opening balance batch already exists for {openingForm.currency}. Corrections must use a reversal and a separate adjustment journal.</p>
          : <form className="accounting-form" onSubmit={createOpeningBalance}>
            <div className="accounting-form-grid">
              <label>Effective date<input type="date" required max={today()} value={openingForm.effectiveDate} onChange={event => changeOpening({ effectiveDate: event.target.value })} /></label>
              <label>Currency<input required maxLength={3} minLength={3} pattern="[A-Za-z]{3}" value={openingForm.currency} onChange={event => changeOpening({ currency: event.target.value.toUpperCase(), offsetAccountId: '' })} /></label>
              <label className="accounting-description-field">Evidence / source<input required maxLength={500} value={openingForm.evidence} onChange={event => changeOpening({ evidence: event.target.value })} placeholder="Owner-approved opening trial balance, dated statement…" /></label>
            </div>
            <div className="accounting-lines">
              {openingForm.lines.map((line, index) => <div className="accounting-line" key={index}>
                <label>Account<select required value={line.accountId} onChange={event => changeOpeningLine(index, { accountId: event.target.value })}><option value="">Choose account…</option>{activeAccounts.filter(account => !account.currency || account.currency === openingForm.currency.toUpperCase()).map(account => <option value={account.id} key={account.id}>{account.accountCode} · {account.name}</option>)}</select></label>
                <label>Line note<input maxLength={300} value={line.description} onChange={event => changeOpeningLine(index, { description: event.target.value })} /></label>
                <label>Debit<input inputMode="decimal" required value={line.debit} onChange={event => changeOpeningLine(index, { debit: event.target.value, credit: event.target.value ? '0' : line.credit })} placeholder="0.00" /></label>
                <label>Credit<input inputMode="decimal" required value={line.credit} onChange={event => changeOpeningLine(index, { credit: event.target.value, debit: event.target.value ? '0' : line.debit })} placeholder="0.00" /></label>
                {openingForm.lines.length > 1 && <button className="text-button accounting-remove-line" type="button" onClick={() => changeOpening({ lines: openingForm.lines.filter((_, i) => i !== index) })}>Remove line</button>}
              </div>)}
            </div>
            <button className="text-button accounting-add-line" type="button" disabled={openingForm.lines.length >= 100} onClick={() => changeOpening({ lines: [...openingForm.lines, { accountId: '', description: '', debit: '', credit: '' }] })}>+ Add balance line</button>
            <div className="accounting-balance-row"><span>Debits <strong>{(openingTotals.debit / 100).toFixed(2)} {openingForm.currency.toUpperCase()}</strong></span><span>Credits <strong>{(openingTotals.credit / 100).toFixed(2)} {openingForm.currency.toUpperCase()}</strong></span><strong className={openingDifference === 0 && openingTotals.debit + openingTotals.credit > 0 ? 'accounting-balanced' : 'accounting-unbalanced'}>{openingDifference === 0 ? 'Balanced' : 'Difference ' + (Math.abs(openingDifference) / 100).toFixed(2)}</strong></div>
            {openingDifference !== 0 && <label className="accounting-offset-field">Equity offset account<select required value={openingForm.offsetAccountId} onChange={event => changeOpening({ offsetAccountId: event.target.value })}><option value="">Choose an active Equity account…</option>{offsetAccounts.map(account => <option value={account.id} key={account.id}>{account.accountCode} · {account.name}</option>)}</select><small>The system adds the balancing debit or credit to this account. It is included in the posted opening journal.</small></label>}
            <button className="action-button" type="submit" disabled={busy === 'opening' || !openingValid}>{busy === 'opening' ? 'Posting opening balances…' : 'Post opening balance batch'}</button>
            <p className="finance-footnote">This posts one immutable journal immediately. It does not import historical activity or infer missing balances. Verify the source evidence before posting.</p>
          </form>}
        <div className="accounting-opening-history"><h4>Recorded opening batches</h4>
          {openingBalances.length ? openingBalances.map(batch => <article key={batch.id}><strong>{batch.currency} · {batch.effectiveDate}</strong><span>{batch.evidence}</span><small>Journal {batch.journalEntryId} · Recorded by {batch.createdBy}</small></article>) : <p className="panel-empty">No opening balance batches have been recorded.</p>}
        </div>
      </section>
    </div>

    <section className="accounting-journal-history">
      <div className="panel-heading"><div><h3>Journal history</h3><p className="table-panel-subtitle">Latest 200 entries from the last 90 days. Posted entries are immutable.</p></div><button className="quiet-button" type="button" onClick={() => setReload(value => value + 1)} disabled={loading || Boolean(busy)}>Refresh</button></div>
      {journals.length ? journals.map(journal => <article className="accounting-journal-card" key={journal.id}>
        <div className="accounting-journal-header"><div><strong>{journal.effectiveDate} · {journal.description}</strong><small>{journal.currency} · {journal.sourceType} · Created by {journal.createdBy}</small></div><span className={journal.status === 'POSTED' ? 'status-pill status-configured' : 'status-pill status-offline'}>{journal.status}</span></div>
        <div className="finance-table-wrap"><table className="finance-table"><thead><tr><th>Account</th><th>Line note</th><th>Debit</th><th>Credit</th></tr></thead><tbody>{journal.lines.map(line => <tr key={line.id}><td>{line.accountCode} · {line.accountName}</td><td>{line.description || '—'}</td><td>{line.debit ? Number(line.debit).toFixed(2) : '—'}</td><td>{line.credit ? Number(line.credit).toFixed(2) : '—'}</td></tr>)}</tbody></table></div>
        {journal.reversalOfId && <p className="finance-footnote">Reversal of journal {journal.reversalOfId}.</p>}
        {journal.reversedById && <p className="finance-footnote">Reversed by journal {journal.reversedById}.</p>}
        <div className="accounting-journal-actions">
          {journal.status === 'DRAFT' && <button className="quiet-button" type="button" disabled={Boolean(busy)} onClick={() => postJournal(journal)}>{busy === 'post-' + journal.id ? 'Posting…' : 'Post journal'}</button>}
          {journal.status === 'POSTED' && !journal.reversedById && !journal.reversalOfId && <button className="text-button" type="button" disabled={Boolean(busy)} onClick={() => { setReverseTarget(journal); setReverseReason(''); setReverseRequestId(requestId()); }}>Reverse journal</button>}
        </div>
      </article>) : !loading && <p className="panel-empty">No journals in this date range.</p>}
      {reverseTarget && <form className="accounting-reversal-form" onSubmit={reverseJournal}>
        <h4>Reverse journal {reverseTarget.id.slice(0, 8)}</h4><label>Reason<input required maxLength={300} value={reverseReason} onChange={event => { setReverseReason(event.target.value); setReverseRequestId(requestId()); }} placeholder="Explain why this journal is being corrected" /></label>
        <div><button className="action-button" type="submit" disabled={busy === 'reverse' || !reverseReason.trim()}>{busy === 'reverse' ? 'Posting reversal…' : 'Post reversal'}</button><button className="text-button" type="button" onClick={() => setReverseTarget(null)}>Cancel</button></div>
      </form>}
    </section>
    <AccountingTrialBalance enabled={enabled} />
    <AccountingPayableReconciliation enabled={enabled} />
    <AccountingSourcePostings enabled={enabled} />
    <p className="finance-footnote">Automatic posting covers supported sales, tenders, refunds, actual Inventory COGS and valued Inventory events, supplier invoice/credit-note/payment events, and supported expense bills/payments. Blocked source events remain visible for review. Period controls, complete tax treatment, reconciliation history/export and formal financial statements are still pending. Do not treat this screen as a complete accounting report.</p>
  </section>;
}
