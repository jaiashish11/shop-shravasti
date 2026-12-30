import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import DeliveryServiceToggle from '../../components/DeliveryServiceToggle';
import PrepaidUpiToggle from '../../components/PrepaidUpiToggle';
import UpiPaymentSettings from '../../components/UpiPaymentSettings';
import Icon from '../../components/Icons';
import StatusChip from '../../components/StatusChip';
import { useProducts } from '../../context/ProductsContext';
import { useToast } from '../../context/ToastContext';
import { useOrders } from '../../hooks/useOrders';
import { formatMoney, formatShortDate, timeAgo } from '../../lib/format';
import { STATUS_META } from '../../lib/orders';
import { getStoreGstin, saveStoreGstin } from '../../lib/storeSettings';

const isSameDay = (a, b) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

export default function AdminDashboard() {
  const { products } = useProducts();
  const { notify } = useToast();
  const [tick, setTick] = useState(0);
  const [gstin, setGstin] = useState(getStoreGstin);
  const [savingGstin, setSavingGstin] = useState(false);

  const saveGstin = async (event) => {
    event.preventDefault();
    setSavingGstin(true);
    try {
      const saved = await saveStoreGstin(gstin);
      setGstin(saved);
      notify(saved ? 'GSTIN saved. New invoices will show it.' : 'GSTIN cleared.');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSavingGstin(false);
    }
  };

  const orders = useOrders();
  const now = new Date();

  const todayOrders = orders.filter((order) =>
    isSameDay(new Date(order.createdAt), now),
  );
  const activeOrders = orders.filter(
    (order) => !['Delivered', 'Cancelled'].includes(order.status),
  );
  const delivered = orders.filter((order) => order.status === 'Delivered');
  const revenue = orders
    .filter((order) => order.status !== 'Cancelled')
    .reduce((sum, order) => sum + order.totals.total, 0);
  const todayRevenue = todayOrders
    .filter((order) => order.status !== 'Cancelled')
    .reduce((sum, order) => sum + order.totals.total, 0);
  const avgOrder = orders.length ? Math.round(revenue / orders.length) : 0;

  const chart = useMemo(() => {
    const days = Array.from({ length: 7 }).map((_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - index));
      date.setHours(0, 0, 0, 0);
      const dayOrders = orders.filter((order) =>
        isSameDay(new Date(order.createdAt), date),
      );
      return {
        label: date.toLocaleDateString('en-IN', { weekday: 'short' }),
        date: formatShortDate(date.toISOString()),
        count: dayOrders.length,
        revenue: dayOrders
          .filter((order) => order.status !== 'Cancelled')
          .reduce((sum, order) => sum + order.totals.total, 0),
      };
    });
    const max = Math.max(...days.map((day) => day.count), 1);
    return { days, max };
  }, [orders]);

  const lowStock = products
    .filter((product) => product.stock <= 5)
    .sort((a, b) => a.stock - b.stock)
    .slice(0, 6);
  const outOfStock = products.filter((product) => product.stock <= 0).length;

  const statusCounts = ['Placed', 'Accepted', 'Packed', 'Out for delivery', 'Delivered', 'Cancelled'].map(
    (status) => ({
      status,
      count: orders.filter((order) => order.status === status).length,
    }),
  );

  return (
    <div className="admin-page">
      <div className="admin-page__top">
        <div>
          <p className="muted">
            {now.toLocaleDateString('en-IN', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
            {' · '}
            {activeOrders.length} order{activeOrders.length === 1 ? '' : 's'} need
            attention
          </p>
        </div>
        <div className="admin-page__actions">
          <button type="button" className="btn btn--outline btn--sm" onClick={() => setTick((v) => v + 1)}>
            <Icon name="refresh" size={15} /> Refresh
          </button>
          <Link to="/admin/orders" className="btn btn--primary btn--sm">
            Manage orders <Icon name="arrow" size={15} />
          </Link>
        </div>
      </div>

      <DeliveryServiceToggle />
      <PrepaidUpiToggle />
      <UpiPaymentSettings />

      <div className="stat-grid">
        <article className="stat-card">
          <span className="stat-card__icon stat-card__icon--wine">
            <Icon name="package" size={20} />
          </span>
          <div>
            <p>Orders today</p>
            <strong>{todayOrders.length}</strong>
            <span>{formatMoney(todayRevenue)} collected today</span>
          </div>
        </article>
        <article className="stat-card">
          <span className="stat-card__icon stat-card__icon--amber">
            <Icon name="clock" size={20} />
          </span>
          <div>
            <p>Waiting action</p>
            <strong>{activeOrders.length}</strong>
            <span>
              {orders.filter((order) => order.status === 'Placed').length} new to accept
            </span>
          </div>
        </article>
        <article className="stat-card">
          <span className="stat-card__icon stat-card__icon--green">
            <Icon name="check" size={20} />
          </span>
          <div>
            <p>Delivered</p>
            <strong>{delivered.length}</strong>
            <span>Lifetime completed orders</span>
          </div>
        </article>
        <article className="stat-card">
          <span className="stat-card__icon stat-card__icon--ink">
            <Icon name="chart" size={20} />
          </span>
          <div>
            <p>Total revenue</p>
            <strong>{formatMoney(revenue)}</strong>
            <span>Avg. {formatMoney(avgOrder)} per order</span>
          </div>
        </article>
      </div>

      <div className="admin-grid">
        <section className="admin-panel admin-panel--chart">
          <div className="admin-panel__head">
            <div>
              <h2>Orders this week</h2>
              <p className="muted small">Last 7 days, updated live from this device</p>
            </div>
            <span className="tag">{orders.length} lifetime</span>
          </div>

          <div className="bar-chart" role="img" aria-label="Orders per day for the last 7 days">
            {chart.days.map((day) => (
              <div key={day.date} className="bar-chart__col">
                <span className="bar-chart__value">{day.count || ''}</span>
                <div className="bar-chart__track">
                  <span
                    className="bar-chart__bar"
                    style={{ height: `${Math.max((day.count / chart.max) * 100, day.count ? 8 : 2)}%` }}
                    title={`${day.count} orders · ${formatMoney(day.revenue)}`}
                  />
                </div>
                <span className="bar-chart__label">{day.label}</span>
              </div>
            ))}
          </div>

          <div className="status-breakdown">
            {statusCounts.map(({ status, count }) => (
              <span key={status} className={`status-breakdown__item status-breakdown__item--${STATUS_META[status].tone}`}>
                <span aria-hidden="true">{STATUS_META[status].icon}</span>
                {STATUS_META[status].label}
                <strong>{count}</strong>
              </span>
            ))}
          </div>
        </section>

        <section className="admin-panel">
          <div className="admin-panel__head">
            <div>
              <h2>Stock watch</h2>
              <p className="muted small">
                {outOfStock} out of stock · {products.length} products in catalogue
              </p>
            </div>
            <Link to="/admin/products" className="text-link">
              Manage <Icon name="arrow" size={13} />
            </Link>
          </div>

          {lowStock.length === 0 ? (
            <p className="muted small">Every product is comfortably stocked. Nicely done.</p>
          ) : (
            <ul className="stock-list">
              {lowStock.map((product) => (
                <li key={product.id}>
                  <span className="stock-list__emoji" aria-hidden="true">
                    {product.emoji}
                  </span>
                  <div>
                    <strong>{product.name}</strong>
                    <span className="muted small">{product.unit}</span>
                  </div>
                  <span className={`stock-pill${product.stock <= 0 ? ' stock-pill--out' : ''}`}>
                    {product.stock <= 0 ? 'Out' : `${product.stock} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="admin-panel">
        <div className="admin-panel__head">
          <div>
            <h2>GST invoice settings</h2>
            <p className="muted small">
              GST is calculated per product slab (0% / 5% / 18% / 40%) under GST 2.0,
              split as CGST + SGST for Uttar Pradesh orders.
            </p>
          </div>
        </div>
        <form className="admin-inline-form" onSubmit={saveGstin}>
          <label className="field field--sm">
            <span>Registered supplier GSTIN (optional)</span>
            <input
              type="text"
              value={gstin}
              onChange={(event) => setGstin(event.target.value.toUpperCase())}
              placeholder="09ABCDE1234F1Z5"
              maxLength={15}
            />
          </label>
          <button type="submit" className="btn btn--primary btn--sm" disabled={savingGstin}>
            {savingGstin ? 'Saving…' : 'Save GSTIN'}
          </button>
        </form>
      </section>

      <section className="admin-panel">
        <div className="admin-panel__head">
          <div>
            <h2>Latest orders</h2>
            <p className="muted small">Newest first — open an order to accept or dispatch.</p>
          </div>
          <Link to="/admin/orders" className="text-link">
            All orders <Icon name="arrow" size={13} />
          </Link>
        </div>

        {orders.length === 0 ? (
          <div className="admin-empty">
            <span aria-hidden="true">🧾</span>
            <h3>No orders yet</h3>
            <p>
              As soon as a customer places an order, it will appear here with all the
              delivery details.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Placed</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {orders.slice(0, 6).map((order) => (
                  <tr key={order.id}>
                    <td>
                      <Link to={`/admin/orders/${order.id}`} className="mono table-link">
                        {order.id}
                      </Link>
                    </td>
                    <td>
                      <strong>{order.customer.name}</strong>
                      <small className="muted">{order.customer.phone}</small>
                    </td>
                    <td>{order.items.reduce((sum, item) => sum + item.qty, 0)}</td>
                    <td>{formatMoney(order.totals.total)}</td>
                    <td>
                      <StatusChip status={order.status} size="sm" />
                    </td>
                    <td className="muted">{timeAgo(order.createdAt)}</td>
                    <td>
                      <Link to={`/admin/orders/${order.id}`} className="btn btn--ghost btn--xs">
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
