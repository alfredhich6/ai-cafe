import React, { useEffect, useMemo, useState } from 'react';
import { apiRequest } from './lib/api.js';

const ACCOUNT_TYPES = ['ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'COST_OF_SALES', 'EXPENSE'];
const today = () => new Date().toISOString().slice(0, 10);
const money = value => {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount.toFixed(2) : '—';
};
const explain = error => error?.body?.detail || error?.message || 'The accounting service returned an unexpected response.';
const emptyAccount = { accountCode: '', name: '', description: '', accountType: 'ASSET' };
const emptyJournal = () => ({
  entryDate: today(), currency: 'EUR', description: '', reason: '', reference: '',
  lines: [{ accountId: '', description: '', debitAmount: '', creditAmount: '' },
    { accountId: '', description: '', debitAmount: '', creditAmount: '' }],
});

export default function AccountingLedger() {
  const [accounts, setAccounts] = useState([]);
  const [journals, setJournals] = useState([]);
  const [trialBalance, setTrialBalance] = useState(null);
  const [asOfDate, setAsOfDate] = useState(today());
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [accountForm, setAccountForm] = useState(emptyAccount);
  const [editingAccount, setEditingAccount] = useState(null);
  const [journalForm, setJournalForm] = useState(emptyJournal);
  const [journalRequestKey, setJournalRequestKey] = useState('');
  const [reversalForms, setReversalForms] = useState({});

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    const query = new URLSearchParams({ asOfDate });
    Promise.all([
      apiRequest('/staff/accounting/accounts', { signal: controller.signal, credentials: 'include' }),
      apiRequest('/staff/accounting/journals', { signal: controller.signal, credentials: 'include' }),
      apiRequest('/staff/accounting/trial-balance?' + query.toString(), { signal: controller.signal, credentials: 'include' }),
    ]).then(([accountRows, journalRows, balance]) => {
      if (controller.signal.aborted) return;
      setAccounts(Array.isArray(accountRows) ? accountRows : []);
      setJournals(Array.isArray(journalRows) ? journalRows : []);
      setTrialBalance(balance);
    }).catch(requestError => {
      if (!controller.signal.aborted) setError(explain(requestError));
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [asOfDate, refresh]);

  const activeAccounts = useMemo(() => accounts.filter(account => account.active), [accounts]);
  const debitTotal = journalForm.lines.reduce((sum, line) => sum + Number(line.debitAmount || 0), 0);
  const creditTotal = journalForm.lines.reduce((sum, line) => sum + Number(line.creditAmount || 0), 0);
  const balanced = debitTotal > 0 && Math.round(debitTotal * 100) === Math.round(creditTotal * 100);

  async function write(path, method, payload) {
    const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
    return apiRequest(path, {
      method, credentials: 'include',
      headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
      body: JSON.stringify(payload),
    });
  }

  async function saveAccount(event) {
    event.preventDefault();
    setBusy('account'); setError(''); setNotice('');
    try {
      await write(editingAccount ? '/staff/accounting/accounts/' + encodeURIComponent(editingAccount.id) : '/staff/accounting/accounts',
        editingAccount ? 'PUT' : 'POST', {
          ...accountForm, accountCode: accountForm.accountCode.trim().toUpperCase(),
          name: accountForm.name.trim(), description: accountForm.description.trim() || null,
        });
      setNotice(editingAccount ? 'Account updated.' : 'Account created.');
      setAccountForm(emptyAccount); setEditingAccount(null); setRefresh(value => value + 1);
    } catch (requestError) { setError(explain(requestError)); }
    finally { setBusy(''); }
  }

  function editAccount(account) {
    setEditingAccount(account);
    setAccountForm({ accountCode: account.accountCode, name: account.name,
      description: account.description || '', accountType: account.accountType });
  }

  async function toggleAccount(account) {
    setBusy('account-' + account.id); setError(''); setNotice('');
    try {
      await write('/staff/accounting/accounts/' + encodeURIComponent(account.id) + '/active', 'PATCH', { active: !account.active });
      setNotice(account.active ? 'Account deactivated. Its history remains available.' : 'Account reactivated.');
      setRefresh(value => value + 1);
    } catch (requestError) { setError(explain(requestError)); }
    finally { setBusy(''); }
  }

  function updateJournalField(field, value) {
    setJournalForm(current => ({ ...current, [field]: value }));
    setJournalRequestKey('');
  }

  function updateJournalLine(index, field, value) {
    setJournalForm(current => ({
      ...current,
      lines: current.lines.map((line, i) => i === index ? {
        ...line, [field]: value,
        ...(field === 'debitAmount' && Number(value) > 0 ? { creditAmount: '' } : {}),
        ...(field === 'creditAmount' && Number(value) > 0 ? { debitAmount: '' } : {}),
      } : line),
    }));
    setJournalRequestKey('');
  }

  async function postJournal(event) {
    event.preventDefault();
    setBusy('journal'); setError(''); setNotice('');
    const requestKey = journalRequestKey || crypto.randomUUID();
    setJournalRequestKey(requestKey);
    const payload = {
      ...journalForm, requestKey, currency: journalForm.currency.trim().toUpperCase(),
      description: journalForm.description.trim(), reason: journalForm.reason.trim(),
      reference: journalForm.reference.trim() || null,
      lines: journalForm.lines.map(line => ({
        accountId: line.accountId, description: line.description.trim() || null,
        debitAmount: Number(line.debitAmount || 0), creditAmount: Number(line.creditAmount || 0),
      })),
    };
    try {
      await write('/staff/accounting/journals', 'POST', payload);
      setNotice('Journal posted. Posted entries are immutable; use a reversal to correct them.');
      setJournalForm(emptyJournal()); setJournalRequestKey(''); setRefresh(value => value + 1);
    } catch (requestError) { setError(explain(requestError)); }
    finally { setBusy(''); }
  }

  function updateReversal(journalId, field, value) {
    setReversalForms(current => ({
      ...current, [journalId]: { reversalDate: today(), reason: '', ...current[journalId], [field]: value, requestKey: '' },
    }));
  }

  async function reverseJournal(event, journal) {
    event.preventDefault();
    const form = reversalForms[journal.id] || { reversalDate: today(), reason: '', requestKey: '' };
    const requestKey = form.requestKey || crypto.randomUUID();
    setReversalForms(current => ({ ...current, [journal.id]: { ...form, requestKey } }));
    setBusy('reverse-' + journal.id); setError(''); setNotice('');
    try {
      await write('/staff/accounting/journals/' + encodeURIComponent(journal.id) + '/reverse', 'POST', {
        requestKey, reversalDate: form.reversalDate, reason: form.reason.trim(),
      });
      setNotice('Reversal journal posted. The original journal was preserved.');
      setReversalForms(current => ({ ...current, [journal.id]: { reversalDate: today(), reason: '', requestKey: '' } }));
      setRefresh(value => value + 1);
    } catch (requestError) { setError(explain(requestError)); }
    finally { setBusy(''); }
  }

  return <section className="data-panel accounting-ledger">
    <div className="panel-heading">
      <div><p className="eyebrow">ACCOUNTING FOUNDATION</p><h2>General ledger</h2>
        <p className="table-panel-subtitle">Create accounts, post balanced manual journals and review the trial balance.</p></div>
      <span>{accounts.length} accounts · {journals.length} recent journals</span>
    </div>
    <p className="finance-warning accounting-warning"><strong>Manual journals only.</strong> Orders, payments, tax, tips, refunds, Purchasing, Expenses and Inventory are not automatically posted. This is not yet a complete accounting ledger or a set of financial statements.</p>
    {error && <p className="inline-error" role="alert">{error}</p>}
    {notice && <p className="notice-message" role="status">{notice}</p>}

    <div className="accounting-grid">
      <section className="accounting-subpanel">
        <div className="panel-heading"><div><h3>{editingAccount ? 'Edit account' : 'Chart of accounts'}</h3><p className="table-panel-subtitle">Account codes and types define the ledger structure.</p></div></div>
        <form className="accounting-form" onSubmit={saveAccount}>
          <label>Account code<input value={accountForm.accountCode} onChange={event => setAccountForm(current => ({ ...current, accountCode: event.target.value }))} maxLength={32} required disabled={Boolean(editingAccount?.hasPostings)} /></label>
          <label>Account name<input value={accountForm.name} onChange={event => setAccountForm(current => ({ ...current, name: event.target.value }))} maxLength={120} required /></label>
          <label>Account type<select value={accountForm.accountType} onChange={event => setAccountForm(current => ({ ...current, accountType: event.target.value }))} disabled={Boolean(editingAccount?.hasPostings)}>{ACCOUNT_TYPES.map(type => <option key={type} value={type}>{type.replaceAll('_', ' ')}</option>)}</select></label>
          <label>Description<input value={accountForm.description} onChange={event => setAccountForm(current => ({ ...current, description: event.target.value }))} maxLength={500} /></label>
          <div className="accounting-form-actions"><button className="action-button" type="submit" disabled={Boolean(busy) || loading || !accountForm.accountCode.trim() || !accountForm.name.trim()}>{busy === 'account' ? 'Saving…' : editingAccount ? 'Save changes' : 'Create account'}</button>
            {editingAccount && <button className="quiet-button" type="button" onClick={() => { setEditingAccount(null); setAccountForm(emptyAccount); }}>Cancel edit</button>}</div>
          {editingAccount?.hasPostings && <p className="finance-footnote">Account code and type are locked after postings exist. The account name and description can still be updated.</p>}
        </form>
        {accounts.length ? <div className="finance-table-wrap"><table className="finance-table"><thead><tr><th>Code</th><th>Account</th><th>Type</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          {accounts.map(account => <tr key={account.id}><td>{account.accountCode}</td><td>{account.name}<small>{account.hasPostings ? 'Has posted entries' : 'No postings yet'}</small></td><td>{account.accountType.replaceAll('_', ' ')}</td><td>{account.active ? 'Active' : 'Inactive'}</td><td><div className="accounting-row-actions"><button className="quiet-button" type="button" onClick={() => editAccount(account)} disabled={Boolean(busy)}>Edit</button><button className="quiet-button" type="button" onClick={() => toggleAccount(account)} disabled={Boolean(busy)}>{account.active ? 'Deactivate' : 'Reactivate'}</button></div></td></tr>)}
        </tbody></table></div> : <p className="panel-empty">No ledger accounts yet. Create the accounts required for your first manual journal.</p>}
      </section>

      <section className="accounting-subpanel">
        <div className="panel-heading"><div><h3>Post a manual journal</h3><p className="table-panel-subtitle">Each journal uses one currency and must balance before it can be posted.</p></div></div>
        <form className="accounting-form" onSubmit={postJournal}>
          <div className="accounting-form-row"><label>Entry date<input type="date" value={journalForm.entryDate} onChange={event => updateJournalField('entryDate', event.target.value)} required /></label><label>Currency<input value={journalForm.currency} onChange={event => updateJournalField('currency', event.target.value.toUpperCase())} minLength={3} maxLength={3} pattern="[A-Z]{3}" required /></label></div>
          <label>Description<input value={journalForm.description} onChange={event => updateJournalField('description', event.target.value)} maxLength={500} required /></label>
          <label>Reason / supporting explanation<input value={journalForm.reason} onChange={event => updateJournalField('reason', event.target.value)} maxLength={500} required /></label>
          <label>Reference (optional)<input value={journalForm.reference} onChange={event => updateJournalField('reference', event.target.value)} maxLength={120} /></label>
          <div className="accounting-lines-heading"><h4>Journal lines</h4><button className="quiet-button" type="button" onClick={() => { setJournalForm(current => ({ ...current, lines: [...current.lines, { accountId: '', description: '', debitAmount: '', creditAmount: '' }] })); setJournalRequestKey(''); }} disabled={journalForm.lines.length >= 100}>Add line</button></div>
          {journalForm.lines.map((line, index) => <div className="accounting-journal-line" key={index}>
            <label>Account<select value={line.accountId} onChange={event => updateJournalLine(index, 'accountId', event.target.value)} required><option value="">Select account</option>{activeAccounts.map(account => <option key={account.id} value={account.id}>{account.accountCode} · {account.name}</option>)}</select></label>
            <label>Line note<input value={line.description} onChange={event => updateJournalLine(index, 'description', event.target.value)} maxLength={300} /></label>
            <div className="accounting-form-row"><label>Debit<input type="number" min="0" step="0.01" value={line.debitAmount} onChange={event => updateJournalLine(index, 'debitAmount', event.target.value)} /></label><label>Credit<input type="number" min="0" step="0.01" value={line.creditAmount} onChange={event => updateJournalLine(index, 'creditAmount', event.target.value)} /></label></div>
            {journalForm.lines.length > 2 && <button className="quiet-button accounting-remove-line" type="button" onClick={() => { setJournalForm(current => ({ ...current, lines: current.lines.filter((_, i) => i !== index) })); setJournalRequestKey(''); }}>Remove line</button>}
          </div>)}
          <div className="accounting-balance-check"><span>Debits <strong>{money(debitTotal)} {journalForm.currency.toUpperCase()}</strong></span><span>Credits <strong>{money(creditTotal)} {journalForm.currency.toUpperCase()}</strong></span><strong className={balanced ? 'accounting-balanced' : 'accounting-unbalanced'}>{balanced ? 'Balanced' : 'Not balanced'}</strong></div>
          <button className="action-button" type="submit" disabled={Boolean(busy) || loading || !balanced || activeAccounts.length < 2}>{busy === 'journal' ? 'Posting…' : 'Post journal'}</button>
          <p className="finance-footnote">The same request key is reused if you retry an unchanged submission after a network error. Editing the form generates a new key.</p>
        </form>
      </section>
    </div>

    <section className="accounting-subpanel accounting-trial-balance">
      <div className="panel-heading"><div><h3>Trial balance</h3><p className="table-panel-subtitle">Posted manual journals through the selected date, shown separately by currency.</p></div><label className="accounting-date-filter">As of<input type="date" value={asOfDate} onChange={event => setAsOfDate(event.target.value)} /></label></div>
      {loading ? <p className="panel-empty">Loading ledger…</p> : trialBalance?.currencies?.length ? trialBalance.currencies.map(row => <div className="accounting-currency-balance" key={row.currency}>
        <div className="panel-heading"><h4>{row.currency}</h4><span>{row.balanced ? 'Balanced' : 'Out of balance'}</span></div>
        <div className="finance-table-wrap"><table className="finance-table"><thead><tr><th>Code</th><th>Account</th><th>Type</th><th>Debit balance</th><th>Credit balance</th></tr></thead><tbody>
          {row.accounts.map(account => <tr key={account.accountId}><td>{account.accountCode}</td><td>{account.accountName}</td><td>{account.accountType.replaceAll('_', ' ')}</td><td>{money(account.debitBalance)} {row.currency}</td><td>{money(account.creditBalance)} {row.currency}</td></tr>)}
        </tbody><tfoot><tr><th colSpan="3">Totals</th><th>{money(row.totalDebitBalances)} {row.currency}</th><th>{money(row.totalCreditBalances)} {row.currency}</th></tr></tfoot></table></div>
      </div>) : <p className="panel-empty">No posted journals exist on or before {asOfDate}.</p>}
      {trialBalance?.reportingNotes && <p className="finance-footnote">{trialBalance.reportingNotes}</p>}
      {trialBalance?.completenessWarning && <p className="finance-footnote">{trialBalance.completenessWarning}</p>}
    </section>

    <section className="accounting-subpanel accounting-journal-history">
      <div className="panel-heading"><div><h3>Recent journal history</h3><p className="table-panel-subtitle">Latest 200 posted journals. Entries are immutable; corrections use reversals.</p></div><span>{journals.length} entries</span></div>
      {journals.length ? <div className="accounting-journal-list">{journals.map(journal => {
        const form = reversalForms[journal.id] || { reversalDate: today(), reason: '', requestKey: '' };
        return <article className="accounting-journal-card" key={journal.id}>
          <div className="accounting-journal-card-heading"><div><strong>{journal.entryDate} · {journal.description}</strong><span>{journal.currency} · {journal.createdBy} · {journal.postedAt ? new Date(journal.postedAt).toLocaleString() : '—'}</span></div><span>{journal.reversalOfId ? 'REVERSAL' : journal.reversed ? 'REVERSED' : 'POSTED'}</span></div>
          <div className="accounting-journal-totals"><span>Debits {money(journal.totalDebits)} {journal.currency}</span><span>Credits {money(journal.totalCredits)} {journal.currency}</span></div>
          <details><summary>View {journal.lines.length} journal lines</summary><div className="finance-table-wrap"><table className="finance-table"><thead><tr><th>Account</th><th>Note</th><th>Debit</th><th>Credit</th></tr></thead><tbody>
            {journal.lines.map(line => <tr key={line.id}><td>{line.accountCode} · {line.accountName}</td><td>{line.description || '—'}</td><td>{money(line.debitAmount)} {journal.currency}</td><td>{money(line.creditAmount)} {journal.currency}</td></tr>)}
          </tbody></table></div><p className="finance-footnote">Reason: {journal.reason}{journal.reference ? ' · Reference: ' + journal.reference : ''}{journal.reversalOfId ? ' · Reverses ' + journal.reversalOfId : ''}</p></details>
          {!journal.reversed && !journal.reversalOfId && <details className="accounting-reversal"><summary>Reverse this journal</summary><form className="accounting-form" onSubmit={event => reverseJournal(event, journal)}>
            <label>Reversal date<input type="date" value={form.reversalDate} min={journal.entryDate} onChange={event => updateReversal(journal.id, 'reversalDate', event.target.value)} required /></label>
            <label>Reason<input value={form.reason} onChange={event => updateReversal(journal.id, 'reason', event.target.value)} maxLength={500} required /></label>
            <button className="quiet-button" type="submit" disabled={Boolean(busy) || !form.reason.trim()}>{busy === 'reverse-' + journal.id ? 'Reversing…' : 'Post reversal'}</button>
          </form></details>}
        </article>;
      })}</div> : <p className="panel-empty">No journals have been posted yet.</p>}
    </section>
  </section>;
}
