import { useEffect, useState } from 'react';
import { apiRequest } from './lib/api.js';

function messageFor(error) {
  if (error?.status === 401) return 'Please sign in with your café staff account to view recipe costs.';
  if (error?.status === 403) return 'Your account does not have permission to view recipe costs.';
  if (error?.status === 404) return 'The selected stock location is no longer available. Refresh Inventory and choose another location.';
  return error?.body?.message || error?.message || 'Recipe cost estimates could not be loaded.';
}

function amount(value, currency) {
  if (value == null || !Number.isFinite(Number(value))) return '—';
  return new Intl.NumberFormat(undefined, { style: 'currency', currency: currency || 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 4 }).format(Number(value));
}

function quantity(value, unit) {
  const number = Number(value);
  return (Number.isFinite(number) ? number.toLocaleString(undefined, { maximumFractionDigits: 6 }) : '—') + (unit ? ' ' + unit : '');
}

export default function InventoryRecipeCostEstimates({ locations = [], menuItems = [], loading = false }) {
  const activeLocations = locations.filter(location => location.active !== false);
  const [locationId, setLocationId] = useState('');
  const [rows, setRows] = useState([]);
  const [requestState, setRequestState] = useState('idle');
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  const selectedLocationId = activeLocations.some(location => location.id === locationId)
    ? locationId : (activeLocations[0]?.id || '');

  useEffect(() => {
    if (!selectedLocationId) {
      setRows([]);
      setRequestState('idle');
      setError('');
      return undefined;
    }
    const controller = new AbortController();
    setRequestState('loading');
    setError('');
    apiRequest('/staff/inventory/valuation/recipe-costs?' + new URLSearchParams({ locationId: selectedLocationId }), {
      signal: controller.signal,
      credentials: 'include',
    }).then(result => {
      if (!controller.signal.aborted) {
        setRows(Array.isArray(result) ? result : []);
        setRequestState('ready');
      }
    }).catch(requestError => {
      if (!controller.signal.aborted) {
        setRows([]);
        setError(messageFor(requestError));
        setRequestState('error');
      }
    });
    return () => controller.abort();
  }, [selectedLocationId, reload]);

  const menuItemNames = new Map(menuItems.map(item => [item.id, item.name]));
  const statusText = status => ({
    COSTED_ESTIMATE: 'Estimated',
    INCOMPLETE_COST: 'Incomplete cost',
    NO_RECIPE: 'No recipe',
  })[status] || status || 'Unavailable';

  return <section className="data-panel inventory-recipe-cost-panel">
    <div className="panel-heading">
      <div><h2>Recipe cost estimates</h2><p className="table-panel-subtitle">Current theoretical ingredient cost using moving weighted average at each recipe line's assigned stock location. The selected fallback applies only to older recipe lines without a location.</p></div>
      <span>{rows.length} menu items</span>
    </div>
    <div className="inventory-recipe-cost-controls">
      <label>Fallback for unassigned legacy lines
        <select value={selectedLocationId} onChange={event => setLocationId(event.target.value)} disabled={loading || activeLocations.length === 0}>
          {activeLocations.length ? activeLocations.map(location => <option key={location.id} value={location.id}>{location.name}</option>) : <option value="">No active locations</option>}
        </select>
      </label>
      <button type="button" className="quiet-button" onClick={() => setReload(value => value + 1)} disabled={!selectedLocationId || requestState === 'loading' || loading}>Refresh estimates</button>
    </div>
    {!activeLocations.length ? <p className="panel-empty">Create an active stock location before calculating recipe costs.</p>
      : requestState === 'loading' ? <p className="panel-empty" role="status">Calculating current recipe costs…</p>
      : requestState === 'error' ? <p className="inline-error" role="alert">{error}</p>
      : rows.length ? <div className="inventory-recipe-cost-list">
        {rows.map(row => {
          const currency = row.currency || 'EUR';
          const complete = row.status === 'COSTED_ESTIMATE';
          const recipeLines = Array.isArray(row.lines) ? row.lines : [];
          return <article className="inventory-recipe-cost-card" key={row.menuItemId}>
            <div className="inventory-recipe-cost-heading">
              <div><strong>{row.menuItemName || menuItemNames.get(row.menuItemId) || 'Menu item'}</strong>
                <small>{row.recipeVersion == null ? 'No current recipe' : 'Recipe version ' + row.recipeVersion + ' · batch yield ' + quantity(row.yieldQuantity, row.yieldUnit || 'EACH')}</small>
              </div>
              <span className={'inventory-recipe-cost-status ' + (complete ? 'is-complete' : 'is-incomplete')}>{statusText(row.status)}</span>
            </div>
            <div className="inventory-recipe-cost-summary">
              <div><span>Batch cost</span><strong>{complete ? amount(row.estimatedBatchCost, currency) : 'Not available'}</strong></div>
              <div><span>Cost per menu unit</span><strong>{complete ? amount(row.estimatedCostPerMenuUnit, currency) : 'Not available'}</strong></div>
              <div><span>Cost coverage</span><strong>{row.status === 'NO_RECIPE' ? '—' : (Number(row.costCoveragePercentage || 0).toFixed(0) + '%')}</strong></div>
              <div><span>Valued recipe lines</span><strong>{row.valuedLineCount ?? 0} / {row.lineCount ?? 0}</strong></div>
            </div>
            {recipeLines.length > 0 && <details className="inventory-recipe-cost-details">
              <summary>Ingredient cost breakdown ({recipeLines.length})</summary>
              <div className="inventory-recipe-cost-lines">
                {recipeLines.map(line => <div className="inventory-recipe-cost-line" key={line.ingredientId}>
                  <div><strong>{line.ingredientName}</strong><small>Source: {line.stockLocationName || 'Selected fallback location'} · {quantity(line.recipeQuantityBase, line.baseUnit)} per batch · on hand {quantity(line.onHand, line.baseUnit)}</small></div>
                  <div><strong>{line.valuationStatus === 'VALUED' ? amount(line.estimatedLineCost, currency) : 'Uncosted'}</strong><small>{line.valuationStatus === 'VALUED' ? amount(line.averageUnitCost, currency) + ' / ' + line.baseUnit : line.valuationStatus}</small></div>
                </div>)}
              </div>
            </details>}
            {row.status === 'INCOMPLETE_COST' && <p className="finance-footnote">At least one ingredient at its assigned or fallback location has no synchronized moving-average cost. A batch or per-unit total is intentionally withheld.</p>}
            {row.status === 'NO_RECIPE' && <p className="finance-footnote">Add a recipe version above to calculate a theoretical ingredient cost.</p>}
          </article>;
        })}
      </div> : <p className="panel-empty">No menu items or recipe estimates were returned for the selected fallback location.</p>}
    <p className="finance-footnote">The estimate uses the latest recipe version and current stock valuation. It does not deduct stock, prove that a full batch can be produced, allocate ingredient cost to completed orders, or calculate COGS, margin or profit.</p>
  </section>;
}
