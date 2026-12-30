import { useEffect, useState } from 'react';
import { apiRequest } from './lib/api.js';

function localToday() {
  const date = new Date();
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

function messageFor(error) {
  if (error?.status === 401) return 'Please sign in with your café staff account to access this area.';
  if (error?.status === 403) return 'Your account does not have permission to access this area.';
  if (error?.status === 409) return error?.body?.message || 'The stock changed or this valuation conflicts with the current ledger. Refresh and review the balance.';
  return error?.body?.message || error?.message || 'The valuation request could not be completed.';
}

export default function InventoryValuation({ settings, balances, onRefresh, loading }) {
  const [selectedKey, setSelectedKey] = useState('');
  const [events, setEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [eventsError, setEventsError] = useState('');
  const [reloadEvents, setReloadEvents] = useState(0);
  const [opening, setOpening] = useState({ confirmedQuantity: '', totalValue: '', reference: '', reason: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [currencyChanges, setCurrencyChanges] = useState([]);
  const [currencyHistoryLoading, setCurrencyHistoryLoading] = useState(false);
  const [currencyHistoryError, setCurrencyHistoryError] = useState('');
  const [reloadCurrencyHistory, setReloadCurrencyHistory] = useState(0);
  const [currencyForm, setCurrencyForm] = useState({ newCurrency: '', exchangeRateToNewBase: '', exchangeRateDate: localToday(), exchangeRateSource: '', reason: '' });
  const [currencyConfirmed, setCurrencyConfirmed] = useState(false);
  const [currencyBusy, setCurrencyBusy] = useState(false);
  const [currencyError, setCurrencyError] = useState('');
  const [currencyNotice, setCurrencyNotice] = useState('');
  const selected = balances.find(row => row.ingredientId + ':' + row.locationId === selectedKey) || null;
  const valued = balances.filter(row => row.valuationStatus === 'VALUED').length;
  const unvalued = balances.filter(row => row.valuationStatus === 'UNVALUED').length;
  const outOfSync = balances.filter(row => row.valuationStatus === 'OUT_OF_SYNC').length;

  useEffect(() => {
    if (!selectedKey && balances.length) {
      const row = balances.find(item => item.valuationStatus !== 'VALUED') || balances[0];
      setSelectedKey(row.ingredientId + ':' + row.locationId);
    }
  }, [selectedKey, balances]);

  useEffect(() => {
    if (!selected) {
      setEvents([]);
      return undefined;
    }
    const controller = new AbortController();
    const query = new URLSearchParams({ ingredientId: selected.ingredientId, locationId: selected.locationId });
    setEventsLoading(true);
    setEventsError('');
    apiRequest('/staff/inventory/valuation/events?' + query.toString(), {
      signal: controller.signal, credentials: 'include',
    }).then(result => {
      if (!controller.signal.aborted) setEvents(Array.isArray(result) ? result : []);
    }).catch(requestError => {
      if (!controller.signal.aborted) setEventsError(messageFor(requestError));
    }).finally(() => {
      if (!controller.signal.aborted) setEventsLoading(false);
    });
    return () => controller.abort();
  }, [selectedKey, reloadEvents, selected?.ingredientId, selected?.locationId]);

  useEffect(() => {
    const controller = new AbortController();
    setCurrencyHistoryLoading(true);
    setCurrencyHistoryError('');
    apiRequest('/staff/inventory/valuation/currency-changes', {
      signal: controller.signal, credentials: 'include',
    }).then(result => {
      if (!controller.signal.aborted) setCurrencyChanges(Array.isArray(result) ? result : []);
    }).catch(requestError => {
      if (!controller.signal.aborted) setCurrencyHistoryError(messageFor(requestError));
    }).finally(() => {
      if (!controller.signal.aborted) setCurrencyHistoryLoading(false);
    });
    return () => controller.abort();
  }, [reloadCurrencyHistory]);

  useEffect(() => {
    if (selected?.valuationStatus === 'UNVALUED') {
      setOpening(current => ({ ...current, confirmedQuantity: String(selected.onHand ?? '0') }));
    }
  }, [selected?.ingredientId, selected?.locationId, selected?.onHand, selected?.valuationStatus]);

  async function recordOpening(event) {
    event.preventDefault();
    if (!selected || selected.valuationStatus !== 'UNVALUED') return;
    if (!opening.reason.trim() || opening.totalValue === '' || opening.confirmedQuantity === '') {
      setError('Confirm the exact on-hand quantity, enter the total opening value and provide a reason.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
      await apiRequest('/staff/inventory/valuation/opening', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
        body: JSON.stringify({
          requestId: crypto.randomUUID(),
          ingredientId: selected.ingredientId,
          locationId: selected.locationId,
          confirmedQuantity: opening.confirmedQuantity,
          totalValue: opening.totalValue,
          reference: opening.reference.trim() || null,
          reason: opening.reason.trim(),
        }),
      });
      setNotice('Opening valuation recorded. Original stock movements and purchase records were not changed.');
      setOpening(current => ({ ...current, totalValue: '', reference: '', reason: '' }));
      onRefresh();
      setReloadEvents(value => value + 1);
    } catch (requestError) {
      setError(messageFor(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function changeBaseCurrency(event) {
    event.preventDefault();
    const target = currencyForm.newCurrency.trim().toUpperCase();
    const rate = Number(currencyForm.exchangeRateToNewBase);
    if (!/^[A-Z]{3}$/.test(target) || target === settings?.baseCurrency
        || !Number.isFinite(rate) || rate <= 0 || !currencyForm.exchangeRateDate
        || !currencyForm.exchangeRateSource.trim() || !currencyForm.reason.trim() || !currencyConfirmed) {
      setCurrencyError('Enter a different three-letter currency, a positive rate, rate date, source, reason and explicit confirmation.');
      return;
    }
    const blocked = balances.some(row =>
      (Number(row.onHand) > 0 && row.valuationStatus !== 'VALUED') || row.valuationStatus === 'OUT_OF_SYNC');
    if (blocked) {
      setCurrencyError('Resolve every unvalued or out-of-sync on-hand balance before changing the base currency.');
      return;
    }
    setCurrencyBusy(true);
    setCurrencyError('');
    setCurrencyNotice('');
    try {
      const csrf = await apiRequest('/security/csrf', { credentials: 'include' });
      const result = await apiRequest('/staff/inventory/valuation/base-currency', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
        body: JSON.stringify({
          requestId: crypto.randomUUID(),
          expectedCurrentCurrency: settings.baseCurrency,
          newCurrency: target,
          exchangeRateToNewBase: currencyForm.exchangeRateToNewBase,
          exchangeRateDate: currencyForm.exchangeRateDate,
          exchangeRateSource: currencyForm.exchangeRateSource.trim(),
          reason: currencyForm.reason.trim(),
        }),
      });
      setCurrencyNotice(`Base currency changed from ${result.fromCurrency} to ${result.toCurrency}. ${result.revaluedBalanceCount} stock balance(s) were revalued. Historical supplier records remain unchanged.`);
      setCurrencyForm({ newCurrency: '', exchangeRateToNewBase: '', exchangeRateDate: localToday(), exchangeRateSource: '', reason: '' });
      setCurrencyConfirmed(false);
      onRefresh();
      setReloadCurrencyHistory(value => value + 1);
      setReloadEvents(value => value + 1);
    } catch (requestError) {
      setCurrencyError(messageFor(requestError));
    } finally {
      setCurrencyBusy(false);
    }
  }

  const qty = (value, unit) => {
    const n = Number(value);
    return (Number.isFinite(n) ? n.toLocaleString(undefined, { maximumFractionDigits: 6 }) : '—') + (unit ? ' ' + unit : '');
  };
  const money = (value, code) => {
    const n = Number(value);
    return (code || settings?.baseCurrency || 'EUR') + ' ' + (Number.isFinite(n)
      ? n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—');
  };
  const eventName = type => ({
    OPENING_VALUATION: 'Opening valuation',
    RECEIPT_VALUATION: 'Priced supplier receipt',
    WASTE: 'Waste valuation',
    TRANSFER_OUT: 'Transfer out',
    TRANSFER_IN: 'Transfer in',
    COUNT_ADJUSTMENT: 'Stock-count adjustment',
    BASE_CURRENCY_REVALUATION: 'Base-currency revaluation',
  })[type] || type;

  return <section className="data-panel inventory-valuation-panel">
    <div className="panel-heading"><div><h2>Inventory valuation</h2><p className="table-panel-subtitle">Moving weighted average · separate balances for each ingredient and stock location. Values appear only when the quantity and valuation ledger are in sync.</p></div><span>{settings?.baseCurrency || '—'} base currency</span></div>
    <div className="inventory-valuation-summary">
      <div><strong>{settings?.costingMethod === 'MOVING_WEIGHTED_AVERAGE' ? 'Moving weighted average' : settings?.costingMethod || '—'}</strong><span>Costing method</span></div>
      <div><strong>{settings?.baseCurrency || '—'}</strong><span>Current base currency</span></div>
      <div><strong>{valued}</strong><span>Valued stock balances</span></div>
      <div><strong>{unvalued}</strong><span>Unvalued stock balances</span></div>
      <div><strong>{outOfSync}</strong><span>Balances needing review</span></div>
    </div>
    <section className="inventory-currency-change">
      <div><h3>Change base currency</h3><p className="table-panel-subtitle">EUR was the initial base currency, not a permanent restriction. Enter the manually verified rate as <strong>new currency units for 1 {settings?.baseCurrency || 'current base unit'}</strong>. No exchange rate is fetched automatically.</p></div>
      <p className="inventory-valuation-warning">This converts every currently valued ingredient/location balance in one transaction. Historical supplier invoices and prior valuation events keep their original currencies. The change is blocked while any on-hand stock is unvalued or out of sync.</p>
      <form className="inventory-currency-change-form" onSubmit={changeBaseCurrency}>
        <label>New base currency (ISO code)<input value={currencyForm.newCurrency} maxLength={3} autoCapitalize="characters" onChange={event => setCurrencyForm(current => ({ ...current, newCurrency: event.target.value.toUpperCase().replace(/[^A-Z]/g, '') }))} placeholder="e.g. USD" required /></label>
        <label>Rate: new currency per 1 {settings?.baseCurrency || 'current currency'}<input type="number" min="0.000000000001" step="0.000000000001" value={currencyForm.exchangeRateToNewBase} onChange={event => setCurrencyForm(current => ({ ...current, exchangeRateToNewBase: event.target.value }))} placeholder="e.g. 1.10" required /></label>
        <label>Exchange-rate date<input type="date" value={currencyForm.exchangeRateDate} max={localToday()} onChange={event => setCurrencyForm(current => ({ ...current, exchangeRateDate: event.target.value }))} required /></label>
        <label>Rate source / evidence<input value={currencyForm.exchangeRateSource} maxLength={200} onChange={event => setCurrencyForm(current => ({ ...current, exchangeRateSource: event.target.value }))} placeholder="Approved bank rate, statement or documented source" required /></label>
        <label className="currency-reason">Reason for changing the café base currency<input value={currencyForm.reason} maxLength={500} onChange={event => setCurrencyForm(current => ({ ...current, reason: event.target.value }))} placeholder="Explain why the reporting currency is changing" required /></label>
        <label className="currency-confirm"><input type="checkbox" checked={currencyConfirmed} onChange={event => setCurrencyConfirmed(event.target.checked)} /> I checked the exchange rate and understand that current valued stock will be converted.</label>
        <button className="action-button" type="submit" disabled={currencyBusy || loading || currencyHistoryLoading || !currencyConfirmed || !settings?.baseCurrency || !currencyForm.newCurrency || !currencyForm.exchangeRateToNewBase || !currencyForm.exchangeRateSource.trim() || !currencyForm.reason.trim()}>{currencyBusy ? 'Revaluing…' : 'Change base currency'}</button>
      </form>
      {currencyError && <p className="inline-error" role="alert">{currencyError}</p>}
      {currencyNotice && <p className="notice-message" role="status">{currencyNotice}</p>}
      <div className="inventory-currency-history">
        <div className="panel-heading"><div><h4>Base-currency change history</h4><p className="table-panel-subtitle">Audited changes, newest first.</p></div><button type="button" className="quiet-button" onClick={() => setReloadCurrencyHistory(value => value + 1)} disabled={currencyHistoryLoading}>Refresh</button></div>
        {currencyHistoryLoading ? <p className="panel-empty" role="status">Loading currency history…</p>
          : currencyHistoryError ? <p className="inline-error" role="alert">{currencyHistoryError}</p>
          : currencyChanges.length ? currencyChanges.map(item => <article className="inventory-currency-history-row" key={item.requestId}>
            <div><strong>{item.fromCurrency} → {item.toCurrency}</strong><small>1 {item.fromCurrency} = {item.exchangeRateToNewBase} {item.toCurrency} · rate date {item.exchangeRateDate}</small><small>{item.exchangeRateSource} · {item.reason}</small><small>Effective {new Date(item.effectiveAt).toLocaleString()} · recorded by {item.recordedBy}</small></div>
            <span>{item.revaluedBalanceCount} balance(s)</span>
          </article>) : <p className="panel-empty">No base-currency changes have been recorded.</p>}
      </div>
    </section>
    {outOfSync > 0 && <p className="inventory-valuation-warning" role="status">{outOfSync} balance(s) are out of sync. Their value and average unit cost are hidden until the discrepancy is resolved; no estimated value is shown.</p>}
    <div className="inventory-valuation-table">
      <div className="inventory-valuation-table-head"><span>Ingredient / location</span><span>On hand</span><span>Inventory value</span><span>Average unit cost</span><span>Status</span><span>History</span></div>
      {balances.length ? balances.map(row => {
        const key = row.ingredientId + ':' + row.locationId;
        const status = row.valuationStatus || 'UNVALUED';
        return <div className={'inventory-valuation-row' + (selectedKey === key ? ' selected' : '')} key={key}>
          <div><strong>{row.ingredientName}</strong><small>{row.locationName}</small></div>
          <span>{qty(row.onHand, row.baseUnit)}</span>
          <strong>{status === 'VALUED' ? money(row.inventoryValue, row.currency) : '—'}</strong>
          <span>{status === 'VALUED' ? money(row.averageUnitCost, row.currency) + ' / ' + row.baseUnit : '—'}</span>
          <span className={'inventory-valuation-status status-' + status.toLowerCase().replaceAll('_', '-')}>{status === 'OUT_OF_SYNC' ? 'Out of sync' : status === 'UNVALUED' ? 'Unvalued' : 'Valued'}</span>
          <button type="button" className="quiet-button" onClick={() => setSelectedKey(key)} aria-pressed={selectedKey === key}>View</button>
        </div>;
      }) : <p className="panel-empty">No stock balances are recorded yet. Valuation rows appear after stock is received or an opening valuation is recorded.</p>}
    </div>
    {selected && <div className="inventory-valuation-detail">
      <div className="panel-heading"><div><h3>{selected.ingredientName} · {selected.locationName}</h3><p className="table-panel-subtitle">Current stock: {qty(selected.onHand, selected.baseUnit)} · {selected.valuationStatus}</p></div><span>{selected.currency || settings?.baseCurrency}</span></div>
      {selected.valuationStatus === 'UNVALUED' ? <form className="inventory-opening-form" onSubmit={recordOpening}>
        <div><h4>Record opening stock value</h4><p className="table-panel-subtitle">Enter a documented total value for this exact on-hand quantity. The backend checks that the quantity still matches the live stock ledger.</p></div>
        <label>Confirm on-hand quantity ({selected.baseUnit})<input type="number" min="0" step="any" value={opening.confirmedQuantity} onChange={event => setOpening(current => ({ ...current, confirmedQuantity: event.target.value }))} required /></label>
        <label>Total opening value ({settings?.baseCurrency || 'EUR'})<input type="number" min="0" step="0.000000001" value={opening.totalValue} onChange={event => setOpening(current => ({ ...current, totalValue: event.target.value }))} required /></label>
        <label>Reference<input maxLength={100} value={opening.reference} onChange={event => setOpening(current => ({ ...current, reference: event.target.value }))} placeholder="Invoice, stocktake or valuation reference" /></label>
        <label>Reason / evidence<input maxLength={500} value={opening.reason} onChange={event => setOpening(current => ({ ...current, reason: event.target.value }))} required placeholder="Explain the source of the opening value" /></label>
        <button className="action-button" type="submit" disabled={busy || loading || !opening.reason.trim() || opening.totalValue === ''}>{busy ? 'Recording…' : 'Record opening valuation'}</button>
      </form> : selected.valuationStatus === 'OUT_OF_SYNC'
        ? <p className="inventory-valuation-warning">This balance cannot be valued from the current ledger state. Review its stock movements and valuation history before making any correction. Opening valuation is unavailable because a valuation record already exists.</p>
        : <div className="inventory-valuation-current"><div><span>Inventory value</span><strong>{money(selected.inventoryValue, selected.currency)}</strong></div><div><span>Moving average cost</span><strong>{money(selected.averageUnitCost, selected.currency)} / {selected.baseUnit}</strong></div></div>}
      {error && <p className="inline-error" role="alert">{error}</p>}
      {notice && <p className="notice-message" role="status">{notice}</p>}
      <div className="inventory-valuation-history">
        <div className="panel-heading"><div><h4>Valuation event history</h4><p className="table-panel-subtitle">Append-only records for this ingredient at this location; newest first, up to 200 events.</p></div><button type="button" className="quiet-button" onClick={() => setReloadEvents(value => value + 1)} disabled={eventsLoading}>Refresh history</button></div>
        {eventsLoading ? <p className="panel-empty" role="status">Loading valuation history…</p>
          : eventsError ? <p className="inline-error" role="alert">{eventsError}</p>
          : events.length ? <div className="inventory-valuation-events">{events.map(item => <article className="inventory-valuation-event" key={item.id}>
            <div><strong>{eventName(item.eventType)}</strong><small>{new Date(item.recordedAt).toLocaleString()} · by {item.recordedBy}</small><small>{item.reason}{item.reference ? ' · ' + item.reference : ''}</small>
              {item.sourceAmount != null && <small>Source: {item.sourceCurrency} {item.sourceAmount} · rate {item.exchangeRateToBase} to {item.currency} on {item.exchangeRateDate} · {item.exchangeRateSource || 'No rate source note'}</small>}
            </div>
            <div><strong>{money(item.resultingValue, item.currency)}</strong><small>{qty(item.resultingQuantity, selected.baseUnit)} after event</small><small>Value change: {money(item.valueDelta, item.currency)}</small></div>
          </article>)}</div> : <p className="panel-empty">No valuation events have been recorded for this stock balance.</p>}
      </div>
    </div>}
    <p className="finance-footnote">Inventory valuation only: recipe cost, COGS, margin and profit are not yet calculated. Foreign-currency receipt rates are manually supplied and retained with their source details; no automatic exchange rate is fetched.</p>
  </section>;
}
