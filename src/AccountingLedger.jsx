import React, { useEffect, useMemo, useState } from 'react';
import { apiRequest } from './lib/api.js';

const TYPES = ['ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE'];
const today = () => new Date().toISOString().slice(0, 10);
const startDate = () => new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
const money = value => Number.isFinite(Number(value)) ? Number(value).toFixed(2) : '—';
const explain = error => error?.body?.detail || error?.message || 'The accounting service returned an unexpected response.';
const emptyAccount = { code: '', name: '', type: 'ASSET', currency: '' };
const emptyDraft = () => ({
  effectiveDate: today(), currency: 'EUR', description: '', sourceType: 'MANUAL',
  sourceReference: '', lines: [
    { accountId: '', description: '', debit: '', credit: '' },
    { accountId: '', description: '', debit: '', credit: '' },
  ],
});

export default function AccountingLedger() {
  const [accounts, setAccounts] = useState([]);
  const [journals, setJournals] = useState([]);
  const [fromDate, setFromDate] = useState(startDate());
  const [toDate, setToDate] = useState(today());
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [accountForm, setAccountForm] = useState(emptyAccount);
  const [draft, setDraft] = useState(emptyDraft);
  const [draftRequestId, setDraftRequestId] = useState('');
  const [reversalForms, setReversalForms] = useState({});

  useEffect(() => {
    const controller = new AbortController();
    if (!fromDate || !toDate || fromDate > toDate) {
      setError('Choose a valid journal date range.');
      setLoading(false);
      return () => controller.abort();
    }
    setLoading(true); setError('');
    const query = new URLSearchParams({ fromDate, toDate });
    Promise.all([
      apiRequest('/staff/finance/accounting/accounts', { credentials: 'include', signal: controller.signal }),
      apiRequest('/staff/finance/accounting/journals?' + query.toString(), { credentials: 'include', signal: controller.signal }),
    ]).then(([accountRows, journalRows]) => {
      if (controller.signal.aborted) return;
      setAccounts(Array.isArray(accountRows) ? accountRows : []);
      setJournals(Array.isArray(journalRows) ? journalRows : []);
    }).catch(requestError => {
      if (!controller.signal.aborted) setError(explain(requestError));
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [fromDate, toDate, refresh]);

  const activeAccounts = useMemo(() => accounts.filter(account => account.active), [accounts]);
  const debitTotal = draft.lines.reduce((sum, line) => sum + Number(line.debit || 0), 0);
  const creditTotal = draft.lines.reduce((sum, line) => sum + Number(line.credit || 0), 0);
  const balanced = debitTotal > 0 && Math.round(debitTotal * 100) === Math.round(creditTotal * 100);

  async function write(path, method, payload) {
    const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
    const options = { method, credentials: 'include', headers: { [csrf.headerName]: csrf.token } };
    if (payload !== undefined) {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(payload);
    }
    return apiRequest(path, options);
  }

  async function createAccount(event) {
    event.preventDefault(); setBusy('account'); setError(''); setNotice('');
    try {
      await write('/staff/finance/accounting/accounts', 'POST', {
        code: accountForm.code.trim().toUpperCase(), name: accountForm.name.trim(),
        type: accountForm.type, currency: accountForm.currency.trim().toUpperCase() || null,
      });
      setAccountForm(emptyAccount); setNotice('Ledger account created.'); setRefresh(value => value + 1);
    } catch (requestError) { setError(explain(requestError)); }
    finally { setBusy(''); }
  }

  async function deactivateAccount(account) {
    setBusy('account-' + account.id); setError(''); setNotice('');
    try {
      await write('/staff/finance/accounting/accounts/' + encodeURIComponent(account.id) + '/deactivate', 'POST');
      setNotice('Account deactivated. Its historical journal lines are preserved.');
      setRefresh(value => value + 1);
    } catch (requestError) { setError(explain(requestError)); }
    finally { setBusy(''); }
  }

  function updateDraft(field, value) {
    setDraft(current => ({ ...current, [field]: value }));
    setDraftRequestId('');
  }

  function updateLine(index, field, value) {
    setDraft(current => ({
      ...current,
      lines: current.lines.map((line, i) => i === index ? {
        ...line, [field]: value,
        ...(field === 'debit' && Number(value) > 0 ? { credit: '' } : {}),
        ...(field === 'credit' && Number(value) > 0 ? { debit: '' } : {}),
      } : line),
    }));
    setDraftRequestId('');
  }

  async function createDraft(event) {
    event.preventDefault(); setBusy('draft'); setError(''); setNotice('');
    const requestId = draftRequestId || crypto.randomUUID();
    setDraftRequestId(requestId);
    const payload = {
      ...draft, requestId, currency: draft.currency.trim().toUpperCase(),
      description: draft.description.trim(), sourceReference: draft.sourceReference.trim() || null,
      lines: draft.lines.map(line => ({
        accountId: line.accountId, description: line.description.trim() || null,
        debit: Number(line.debit || 0), credit: Number(line.credit || 0),
      })),
    };
    try {
      await write('/staff/finance/accounting/journals', 'POST', payload);
      setDraft(emptyDraft()); setDraftRequestId('');
      setNotice('Journal draft saved. Review it in the journal list and post it when ready.');
      setRefresh(value => value + 1);
    } catch (requestError) { setError(explain(requestError)); }
    finally { setBusy(''); }
  }

  async function postDraft(journal) {
    setBusy('post-' + journal.id); setError(''); setNotice('');
    try {
      await write('/staff/finance/accounting/journals/' + encodeURIComponent(journal.id) + '/post', 'POST');
      setNotice('Journal posted and locked. Corrections must use a reversal.');
      setRefresh(value => value + 1);
    } catch (requestError) { setError(explain(requestError)); }
    finally { setBusy(''); }
  }

  function updateReversal(journalId, field, value) {
    setReversalForms(current => ({
      ...current, [journalId]: { effectiveDate: today(), reason: '', ...current[journalId], [field]: value, requestId: '' },
    }));
  }

  async function reverseJournal(event, journal) {
    event.preventDefault();
    const form = reversalForms[journal.id] || { effectiveDate: today(), reason: '', requestId: '' };
    const requestId = form.requestId || crypto.randomUUID();
    setReversalForms(current => ({ ...current, [journal.id]: { ...form, requestId } }));
    setBusy('reverse-' + journal.id); setError(''); setNotice('');
    try {
      await write('/staff/finance/accounting/journals/' + encodeURIComponent(journal.id) + '/reverse', 'POST', {
        requestId, effectiveDate: form.effectiveDate, reason: form.reason.trim(),
      });
      setNotice('Reversal posted. The original journal remains unchanged.');
      setReversalForms(current => ({ ...current, [journal.id]: { effectiveDate: today(), reason: '', requestId: '' } }));
      setRefresh(value => value + 1);
    } catch (requestError) { setError(explain(requestError)); }
    finally { setBusy(''); }
  }

  return <section className="data-panel accounting-ledger">
    <div className="panel-heading"><div><p className="eyebrow">ACCOUNTING · STAGE A</p><h2>Chart of accounts & journals</h2>
      <p className="table-panel-subtitle">Create accounts, save journal drafts, post balanced entries and reverse posted entries safely.</p></div>
      <span>{accounts.length} accounts · {journals.length} journals in range</span></div>
    <p className="finance-warning accounting-warning"><strong>Controlled first stage only.</strong> This workspace records manual journals; it does not automatically post sales, tenders, tax, tips, refunds, Purchasing, Expenses or Inventory. It is not a complete ledger or a set of financial statements.</p>
    {error && <p className="inline-error" role="alert">{error}</p>}
    {notice && <p className="notice-message" role="status">{notice}</p>}

    <div className="accounting-grid">
      <section className="accounting-subpanel">
        <div className="panel-heading"><div><h3>Chart of accounts</h3><p className="table-panel-subtitle">Optional currency restrictions prevent posting an account in a different journal currency.</p></div></div>
        <form className="accounting-form" onSubmit={createAccount}>
          <label>Account code<input value={accountForm.code} onChange={event => setAccountForm(current => ({ ...current, code: event.target.value }))} maxLength={32} pattern="[A-Za-z0-9._-]{2,32}" required /></label>
          <label>Account name<input value={accountForm.name} onChange={event => setAccountForm(current => ({ ...current, name: event.target.value }))} maxLength={120} required /></label>
          <label>Account type<select value={accountForm.type} onChange={event => setAccountForm(current => ({ ...current, type: event.target.value }))}>{TYPES.map(type => <option key={type} value={type}>{type}</option>)}</select></label>
          <label>Currency restriction (optional)<input value={accountForm.currency} onChange={event => setAccountForm(current => ({ ...current, currency: event.target.value.toUpperCase() }))} minLength={3} maxLength={3} pattern="[A-Z]{3}" placeholder="Any currency" /></label>
          <button className="action-button" type="submit" disabled={Boolean(busy) || loading || !accountForm.code.trim() || !accountForm.name.trim()}>{busy === 'account' ? 'Saving…' : 'Create account'}</button>
        </form>
        {accounts.length ? <div className="finance-table-wrap"><table className="finance-table"><thead><tr><th>Code</th><th>Account</th><th>Type</th><th>Normal balance</th><th>Currency</th><th>Status</th><th></th></tr></thead><tbody>
          {accounts.map(account => <tr key={account.id}><td>{account.accountCode}</td><td>{account.name}{account.systemAccount && <small>System account</small>}</td><td>{account.accountType}</td><td>{account.normalBalance}</td><td>{account.currency || 'Any'}</td><td>{account.active ? 'Active' : 'Inactive'}</td><td>{account.active && !account.systemAccount && <button className="quiet-button" type="button" onClick={() => deactivateAccount(account)} disabled={Boolean(busy)}>{busy === 'account-' + account.id ? 'Saving…' : 'Deactivate'}</button>}</td></tr>)}
        </tbody></table></div> : <p className="panel-empty">No ledger accounts yet. Create the accounts required for a documented journal.</p>}
      </section>

      <section className="accounting-subpanel">
        <div className="panel-heading"><div><h3>Create a journal draft</h3><p className="table-panel-subtitle">Drafts do not affect posted balances. Each journal uses exactly one currency.</p></div></div>
        <form className="accounting-form" onSubmit={createDraft}>
          <div className="accounting-form-row"><label>Effective date<input type="date" value={draft.effectiveDate} onChange={event => updateDraft('effectiveDate', event.target.value)} required /></label><label>Currency<input value={draft.currency} onChange={event => updateDraft('currency', event.target.value.toUpperCase())} minLength={3} maxLength={3} pattern="[A-Z]{3}" required /></label></div>
          <label>Description<input value={draft.description} onChange={event => updateDraft('description', event.target.value)} maxLength={500} required /></label>
          <label>Source type<select value={draft.sourceType} onChange={event => updateDraft('sourceType', event.target.value)}><option value="MANUAL">Manual adjustment</option><option value="OPENING_BALANCE">Opening balance</option><option value="CORRECTION">Correction</option><option value="OTHER">Other documented source</option></select></label>
          <label>Source / evidence reference<input value={draft.sourceReference} onChange={event => updateDraft('sourceReference', event.target.value)} maxLength={120} /></label>
          <div className="accounting-lines-heading"><h4>Journal lines</h4><button className="quiet-button" type="button" onClick={() => { setDraft(current => ({ ...current, lines: [...current.lines, { accountId: '', description: '', debit: '', credit: '' }] })); setDraftRequestId(''); }} disabled={draft.lines.length >= 100}>Add line</button></div>
          {draft.lines.map((line, index) => <div className="accounting-journal-line" key={index}>
            <label>Account<select value={line.accountId} onChange={event => updateLine(index, 'accountId', event.target.value)} required><option value="">Select account</option>{activeAccounts.map(account => <option key={account.id} value={account.id}>{account.accountCode} · {account.name}{account.currency ? ' (' + account.currency + ')' : ''}</option>)}</select></label>
            <label>Line note<input value={line.description} onChange={event => updateLine(index, 'description', event.target.value)} maxLength={300} /></label>
            <div className="accounting-form-row"><label>Debit<input type="number" min="0" step="0.01" value={line.debit} onChange={event => updateLine(index, 'debit', event.target.value)} /></label><label>Credit<input type="number" min="0" step="0.01" value={line.credit} onChange={event => updateLine(index, 'credit', event.target.value)} /></label></div>
            {draft.lines.length > 2 && <button className="quiet-button accounting-remove-line" type="button" onClick={() => { setDraft(current => ({ ...current, lines: current.lines.filter((_, i) => i !== index) })); setDraftRequestId(''); }}>Remove line</button>}
          </div>)}
          <div className="accounting-balance-check"><span>Debits <strong>{money(debitTotal)} {draft.currency.toUpperCase()}</strong></span><span>Credits <strong>{money(creditTotal)} {draft.currency.toUpperCase()}</strong></span><strong className={balanced ? 'accounting-balanced' : 'accounting-unbalanced'}>{balanced ? 'Balanced' : 'Not balanced'}</strong></div>
          <button className="action-button" type="submit" disabled={Boolean(busy) || loading || !balanced || activeAccounts.length < 2}>{busy === 'draft' ? 'Saving…' : 'Save draft'}</button>
          <p className="finance-footnote">The same request ID is reused after an unchanged submission retry. Editing the draft form creates a new request ID.</p>
        </form>
      </section>
    </div>

    <section className="accounting-subpanel accounting-journal-history">
      <div className="panel-heading"><div><h3>Journal history</h3><p className="table-panel-subtitle">Drafts can be posted; posted entries are immutable and can only be corrected by reversal.</p></div><div className="accounting-date-filter"><label>From<input type="date" value={fromDate} onChange={event => setFromDate(event.target.value)} /></label><label>To<input type="date" value={toDate} onChange={event => setToDate(event.target.value)} /></label></div></div>
      {loading ? <p className="panel-empty">Loading journals…</p> : journals.length ? <div className="accounting-journal-list">{journals.map(journal => {
        const form = reversalForms[journal.id] || { effectiveDate: today(), reason: '', requestId: '' };
        return <article className="accounting-journal-card" key={journal.id}>
          <div className="accounting-journal-card-heading"><div><strong>{journal.effectiveDate} · {journal.description}</strong><span>{journal.currency} · {journal.sourceType}{journal.sourceReference ? ' · ' + journal.sourceReference : ''} · Created by {journal.createdBy}</span></div><span>{journal.status}{journal.reversalOfId ? ' · REVERSAL' : journal.reversedById ? ' · REVERSED' : ''}</span></div>
          <details><summary>View {journal.lines.length} journal lines</summary><div className="finance-table-wrap"><table className="finance-table"><thead><tr><th>Account</th><th>Note</th><th>Debit</th><th>Credit</th></tr></thead><tbody>
            {journal.lines.map(line => <tr key={line.id}><td>{line.accountCode} · {line.accountName}</td><td>{line.description || '—'}</td><td>{money(line.debit)} {journal.currency}</td><td>{money(line.credit)} {journal.currency}</td></tr>)}
          </tbody></table></div>{journal.postedAt && <p className="finance-footnote">Posted by {journal.postedBy} at {new Date(journal.postedAt).toLocaleString()}</p>}</details>
          {journal.status === 'DRAFT' && <button className="action-button" type="button" onClick={() => postDraft(journal)} disabled={Boolean(busy)}>{busy === 'post-' + journal.id ? 'Posting…' : 'Post journal'}</button>}
          {journal.status === 'POSTED' && !journal.reversedById && !journal.reversalOfId && <details className="accounting-reversal"><summary>Reverse this journal</summary><form className="accounting-form" onSubmit={event => reverseJournal(event, journal)}>
            <label>Effective date<input type="date" value={form.effectiveDate} min={journal.effectiveDate} onChange={event => updateReversal(journal.id, 'effectiveDate', event.target.value)} required /></label>
            <label>Reason<input value={form.reason} onChange={event => updateReversal(journal.id, 'reason', event.target.value)} maxLength={300} required /></label>
            <button className="quiet-button" type="submit" disabled={Boolean(busy) || !form.reason.trim()}>{busy === 'reverse-' + journal.id ? 'Reversing…' : 'Post reversal'}</button>
          </form></details>}
        </article>;
      })}</div> : <p className="panel-empty">No journal entries in this date range.</p>}
    </section>
  </section>;
}
