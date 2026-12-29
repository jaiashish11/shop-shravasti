import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/Icons';
import StatusChip from '../../components/StatusChip';
import { useToast } from '../../context/ToastContext';
import { useOrders } from '../../hooks/useOrders';
import { formatDate, formatMoney, formatPayment } from '../../lib/format';
import { computeTaxBreakdown } from '../../lib/gst';
import { locationSourceLabel } from '../../lib/location';
import { updateOrderStatus } from '../../lib/orders';

const statusFilters = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'In progress' },
  { id: 'Placed', label: 'New' },
  { id: 'Accepted', label: 'Accepted' },
  { id: 'Packed', label: 'Packed' },
  { id: 'Out for delivery', label: 'On the way' },
  { id: 'Delivered', label: 'Delivered' },
  { id: 'Cancelled', label: 'Cancelled' },
];

export default function AdminOrders() {
  const { notify } = useToast();
  const [tick, setTick] = useState(0);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('new');

  const orders = useOrders();

  const visible = useMemo(() => {
    let list = orders.filter((order) => {
      if (filter === 'active') return !['Delivered', 'Cancelled'].includes(order.status);
      if (filter !== 'all') return order.status === filter;
      return true;
    });

    const needle = query.trim().toLowerCase();
    if (needle) {
      list = list.filter(
        (order) =>
          order.id.toLowerCase().includes(needle) ||
          (order.customer.name || '').toLowerCase().includes(needle) ||
          (order.customer.phone || '').includes(needle) ||
          (order.address.area || '').toLowerCase().includes(needle),
      );
    }

    if (sort === 'old') list = [...list].reverse();
    if (sort === 'high') list = [...list].sort((a, b) => b.totals.total - a.totals.total);
    return list;
  }, [orders, filter, query, sort]);

  const accept = (order) => {
    try {
      updateOrderStatus(order.id, 'Accepted', {
        note: 'Store accepted your order. Our team is packing it now.',
      });
      notify(`Order ${order.id} accepted.`);
      setTick((value) => value + 1);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const exportCsv = () => {
    const rows = [
      [
        'Order ID',
        'Placed',
        'Customer',
        'Phone',
        'Fulfillment',
        'Pickup / Delivery area',
        'Location source',
        'Location lat',
        'Location lng',
        'Accuracy (m)',
        'Map link',
        'Items',
        'Taxable value',
        'CGST',
        'SGST',
        'IGST',
        'Total GST',
        'Total (incl. GST)',
        'Payment',
        'Status',
      ],
      ...visible.map((order) => {
        const tax =
          order.tax && Array.isArray(order.tax.byRate)
            ? order.tax
            : computeTaxBreakdown(order.items || [], order.address?.state || '');
        return [
          order.id,
          formatDate(order.createdAt),
          order.customer.name,
          order.customer.phone,
          order.fulfillment || (order.pickupStore ? 'Pickup' : 'Delivery'),
          order.pickupStore?.name || order.address?.area || '',
          locationSourceLabel(order.deliveryLocation),
          order.deliveryLocation?.lat ?? '',
          order.deliveryLocation?.lng ?? '',
          order.deliveryLocation?.accuracy ?? '',
          order.deliveryLocation?.mapsUrl || '',
          (order.items || []).reduce((sum, item) => sum + item.qty, 0),
          tax.taxableValue,
          tax.cgst,
          tax.sgst,
          tax.igst,
          tax.totalGst,
          order.totals?.total || 0,
          formatPayment(order.payment),
          order.status,
        ];
      }),
    ];
    const csv = rows
      .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `shop-shravasti-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    notify('Order list exported as CSV.');
  };

  const counts = statusFilters.reduce((accumulator, item) => {
    accumulator[item.id] =
      item.id === 'all'
        ? orders.length
        : item.id === 'active'
          ? orders.filter((order) => !['Delivered', 'Cancelled'].includes(order.status)).length
          : orders.filter((order) => order.status === item.id).length;
    return accumulator;
  }, {});

  return (
    <div className="admin-page">
      <div className="admin-page__top">
        <div>
          <p className="muted">
            {visible.length} of {orders.length} orders shown
          </p>
        </div>
        <div className="admin-page__actions">
          <button type="button" className="btn btn--outline btn--sm" onClick={() => setTick((v) => v + 1)}>
            <Icon name="refresh" size={15} /> Refresh
          </button>
          <button type="button" className="btn btn--outline btn--sm" onClick={exportCsv} disabled={!visible.length}>
            <Icon name="print" size={15} /> Export CSV
          </button>
        </div>
      </div>

      <div className="admin-panel">
        <div className="filter-tabs filter-tabs--admin" role="tablist" aria-label="Filter orders by status">
          {statusFilters.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={filter === item.id}
              className={`filter-tab${filter === item.id ? ' is-active' : ''}`}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
              <span>{counts[item.id] || 0}</span>
            </button>
          ))}
        </div>

        <div className="table-toolbar">
          <label className="table-search">
            <Icon name="search" size={16} />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search order ID, customer, phone or area…"
              aria-label="Search orders"
            />
          </label>
          <label className="sort-select sort-select--admin">
            <span>Sort</span>
            <select value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="new">Newest first</option>
              <option value="old">Oldest first</option>
              <option value="high">Highest value</option>
            </select>
          </label>
        </div>

        {visible.length === 0 ? (
          <div className="admin-empty">
            <span aria-hidden="true">🔎</span>
            <h3>No matching orders</h3>
            <p>Try clearing the search or choosing a different status filter.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table data-table--orders">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Pickup / Delivery</th>
                  <th>Exact location</th>
                  <th>Items</th>
                  <th>GST paid</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((order) => {
                  const itemCount = order.items.reduce((sum, item) => sum + item.qty, 0);
                  const tax =
                    order.tax && Array.isArray(order.tax.byRate)
                      ? order.tax
                      : computeTaxBreakdown(order.items || [], order.address?.state || '');
                  return (
                    <tr key={order.id}>
                      <td>
                        <Link to={`/admin/orders/${order.id}`} className="mono table-link">
                          {order.id}
                        </Link>
                        <small className="muted">{formatDate(order.createdAt)}</small>
                      </td>
                      <td>
                        <strong>{order.customer.name}</strong>
                        <small className="muted">{order.customer.phone}</small>
                      </td>
                      <td>
                        <strong>
                          {order.fulfillment || (order.pickupStore ? 'Pickup' : 'Delivery')}
                        </strong>
                        <small className="muted">
                          {order.pickupStore?.name || order.address.area}
                        </small>
                      </td>
                      <td>
                        {order.deliveryLocation?.mapsUrl ? (
                          <>
                            <a
                              href={order.deliveryLocation.mapsUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-link mono"
                            >
                              <Icon name="pin" size={12} />{' '}
                              {Number(order.deliveryLocation.lat).toFixed(5)},{' '}
                              {Number(order.deliveryLocation.lng).toFixed(5)}
                            </a>
                            <small className="muted">
                              {locationSourceLabel(order.deliveryLocation)}
                              {order.deliveryLocation.accuracy
                                ? ` · ±${Math.round(order.deliveryLocation.accuracy)} m`
                                : ''}
                            </small>
                          </>
                        ) : (
                          <small className="muted">Not shared</small>
                        )}
                      </td>
                      <td>
                        <span className="order-thumbs">
                          {order.items.slice(0, 3).map((item) => (
                            <span key={`${item.id}-${item.size}`} title={item.name}>
                              {item.emoji}
                            </span>
                          ))}
                        </span>
                        <small className="muted">{itemCount} items</small>
                      </td>
                      <td>
                        <small className="muted">
                          {tax.isInterState ? 'IGST' : 'CGST + SGST'}
                        </small>
                        <strong>{formatMoney(tax.totalGst)}</strong>
                      </td>
                      <td>
                        <strong>{formatMoney(order.totals.total)}</strong>
                      </td>
                      <td>
                        <span className="payment-tag">{formatPayment(order.payment)}</span>
                      </td>
                      <td>
                        <StatusChip status={order.status} size="sm" />
                      </td>
                      <td>
                        <div className="table-actions">
                          {order.status === 'Placed' && (
                            <button
                              type="button"
                              className="btn btn--primary btn--xs"
                              onClick={() => accept(order)}
                            >
                              Accept
                            </button>
                          )}
                          <Link to={`/admin/orders/${order.id}`} className="btn btn--ghost btn--xs">
                            Details
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
