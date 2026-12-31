import { useEffect, useState } from 'react';
import { apiRequest } from './lib/api.js';

function messageFor(error) {
  return error?.body?.detail || error?.message || 'The tax settings could not be saved.';
}

export default function TaxSettingsPanel({ settings, onSaved, loading = false }) {
  const [configured, setConfigured] = useState(false);
  const [name, setName] = useState('Tax');
  const [rate, setRate] = useState('0');
  const [pricingMode, setPricingMode] = useState('EXCLUSIVE');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!settings || dirty) return;
    setConfigured(Boolean(settings.configured));
    setName(settings.name || 'Tax');
    setRate(String(settings.rate ?? '0'));
    setPricingMode(settings.pricingMode || 'EXCLUSIVE');
  }, [settings, dirty]);

  async function save(event) {
    event.preventDefault();
    const numericRate = Number(rate);
    if (!Number.isFinite(numericRate) || numericRate < 0 || numericRate > 100) {
      setError('Enter a tax rate between 0 and 100.');
      return;
    }
    if (!name.trim()) {
      setError('Enter a name for the tax.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
      const saved = await apiRequest('/staff/finance/tax-settings', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
        body: JSON.stringify({ configured, name: name.trim(), rate: numericRate, pricingMode }),
      });
      setNotice(saved.configured ? 'Tax settings saved. New orders will use this tax configuration.' : 'Tax is disabled. New orders will be marked not assessed.');
      setDirty(false);
      onSaved?.();
    } catch (requestError) {
      setError(messageFor(requestError));
    } finally {
      setBusy(false);
    }
  }

  return <section className="data-panel tax-settings-panel">
    <div className="data-panel-heading">
      <div><p className="eyebrow">TAX CONFIGURATION</p><h2>Sales tax</h2>
        <p>One café-wide tax rate applies to new orders in this release. Existing orders keep their saved tax snapshot.</p>
      </div>
      <span className={configured ? 'status-pill status-active' : 'status-pill'}>{configured ? 'Configured' : 'Not configured'}</span>
    </div>
    <form className="tax-settings-form" onSubmit={save}>
      <label className="tax-config-toggle"><input type="checkbox" checked={configured} onChange={event => { setConfigured(event.target.checked); setDirty(true); }} /> Enable tax for new orders</label>
      <div className="tax-settings-fields">
        <label>Tax name<input value={name} onChange={event => { setName(event.target.value); setDirty(true); }} maxLength={80} required /></label>
        <label>Rate (%)<input type="number" min="0" max="100" step="0.0001" value={rate} onChange={event => { setRate(event.target.value); setDirty(true); }} required /></label>
        <label>Menu price treatment<select value={pricingMode} onChange={event => { setPricingMode(event.target.value); setDirty(true); }}>
          <option value="INCLUSIVE">Tax included in menu prices</option>
          <option value="EXCLUSIVE">Add tax to menu prices</option>
        </select></label>
      </div>
      <p className="finance-footnote">{pricingMode === 'INCLUSIVE'
        ? 'Inclusive: the menu price already contains tax; the tax portion is extracted for reporting.'
        : 'Exclusive: tax is added to the discounted menu subtotal to calculate the amount due.'}
        {' '}A configured 0% rate is recorded as assessed; disabling tax is recorded as not configured.</p>
      {error && <p className="inline-error" role="alert">{error}</p>}
      {notice && <p className="notice-message" role="status">{notice}</p>}
      <button className="action-button" type="submit" disabled={busy || loading}>{busy ? 'Saving…' : 'Save tax settings'}</button>
    </form>
  </section>;
}
