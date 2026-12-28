import React from 'react';

const labels = { RECEIVED: 'New', ACCEPTED: 'Accepted', PREPARING: 'Preparing', READY: 'Ready', COMPLETED: 'Completed', CANCELLED: 'Cancelled' };
const money = value => { const amount = Number(value); return Number.isFinite(amount) ? amount.toFixed(2) : String(value ?? '—'); };

export default function Dashboard({ data, onNavigate, onRefresh, loading, refreshError }) {
  const orders = data?.ordersByStatus || {};
  const tables = data?.tablesByStatus || {};
  const recent = Array.isArray(data?.recentOrders) ? data.recentOrders : [];
  const available = Number(tables.AVAILABLE || 0);
  const occupied = Number(tables.OCCUPIED || 0);
  const reserved = Number(tables.RESERVED || 0);
  const occupancy = data?.totalSeats ? Math.round((Number(data.occupiedSeats || 0) / data.totalSeats) * 100) : 0;
  return <div className="dashboard">
    <div className="dashboard-toolbar">
      <div><p className="eyebrow">LIVE SERVICE SNAPSHOT</p><p>Today uses the café server’s UTC calendar day. Completed order value reflects order totals, not payment settlement.</p></div>
      <button className="quiet-button" onClick={onRefresh} disabled={loading}>{loading ? 'Refreshing…' : '↻ Refresh'}</button>
    </div>
    {refreshError && <p className="dashboard-refresh-error" role="status">Could not refresh the latest snapshot. Showing the last successful data.</p>}
    <section className="dashboard-metrics" aria-label="Today's key metrics">
      <article className="dashboard-metric"><span>Orders today</span><strong>{data.ordersToday}</strong><small>All statuses · UTC day</small></article>
      <article className="dashboard-metric"><span>Completed order value today</span><strong>{money(data.completedOrderValueToday)}</strong><small>Order totals · not payment data</small></article>
      <article className="dashboard-metric"><span>Active orders</span><strong>{data.activeOrders}</strong><small>Received through ready</small></article>
      <article className="dashboard-metric"><span>Orders all time</span><strong>{data.allTimeOrders}</strong><small>Stored orders · all dates</small></article>
    </section>
    <div className="dashboard-columns">
      <section className="dashboard-panel"><div className="panel-heading"><h2>Order flow</h2><button className="dashboard-link" onClick={() => onNavigate('orders')}>Manage orders ↗</button></div>
        <div className="dashboard-status-list">{['RECEIVED','ACCEPTED','PREPARING','READY','COMPLETED','CANCELLED'].map(status => <button key={status} className="dashboard-status-row" onClick={() => onNavigate(status === 'RECEIVED' || status === 'ACCEPTED' ? 'orders' : 'kitchen')}><span><i className={'dashboard-status-dot status-dot-' + status.toLowerCase()} />{labels[status]}</span><strong>{Number(orders[status] || 0)}</strong></button>)}</div>
      </section>
      <section className="dashboard-panel"><div className="panel-heading"><h2>Floor at a glance</h2><button className="dashboard-link" onClick={() => onNavigate('tables')}>Open tables ↗</button></div>
        <div className="table-summary"><div><strong>{available}</strong><span>Available</span></div><div><strong>{occupied}</strong><span>Occupied</span></div><div><strong>{reserved}</strong><span>Reserved</span></div></div>
        <div className="occupancy-heading"><span>Seat occupancy</span><strong>{data.occupiedSeats} / {data.totalSeats}</strong></div>
        <div className="occupancy-track" role="progressbar" aria-label="Occupied seats" aria-valuemin="0" aria-valuemax={data.totalSeats} aria-valuenow={data.occupiedSeats}><span style={{ width: occupancy + '%' }} /></div>
        <p className="dashboard-footnote">{data.totalTables} tables configured · {occupancy}% of seats marked occupied</p>
      </section>
    </div>
    <section className="dashboard-panel dashboard-recent"><div className="panel-heading"><h2>Recent orders</h2><button className="dashboard-link" onClick={() => onNavigate('orders')}>View all orders ↗</button></div>
      {recent.length ? <div className="dashboard-recent-list">{recent.map(order => <button className="dashboard-recent-row" key={order.id} onClick={() => onNavigate('orders')}><span className="dashboard-order-id">#{String(order.id).slice(0,8)}</span><span className="dashboard-order-detail"><strong>{order.customerName || (order.orderType || 'Order').replace('_',' ')}</strong><small>{order.createdAt ? new Date(order.createdAt).toLocaleString() : 'Time unavailable'}</small></span><span className={'order-status status-' + String(order.status).toLowerCase()}>{labels[order.status] || order.status}</span><strong className="dashboard-order-total">{money(order.total)}</strong></button>)}</div> : <p className="panel-empty">No orders have been submitted yet. New customer orders will appear here.</p>}
    </section>
    <div className="dashboard-meta"><span>Snapshot generated {data.generatedAt ? new Date(data.generatedAt).toLocaleString() : 'by the café service'}</span><span>Auto-refreshes every 30 seconds</span></div>
  </div>;
}
