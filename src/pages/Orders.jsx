import { useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icons';
import StatusChip from '../components/StatusChip';
import { useAuth } from '../context/AuthContext';
import { useOrders } from '../hooks/useOrders';
import { formatDate, formatMoney } from '../lib/format';

const filters = [
  { id: 'all', label: 'All orders' },
  { id: 'active', label: 'In progress' },
  { id: 'delivered', label: 'Delivered' },
  { id: 'cancelled', label: 'Cancelled' },
];

export default function Orders() {
  const { user } = useAuth();
  const [filter, setFilter] = useState('all');
  const allOrders = useOrders();
  const orders = allOrders.filter((order) => order.userId === user.id);

  const filtered = orders.filter((order) => {
    if (filter === 'active') {
      return !['Delivered', 'Cancelled'].includes(order.status);
    }
    if (filter === 'delivered') return order.status === 'Delivered';
    if (filter === 'cancelled') return order.status === 'Cancelled';
    return true;
  });

  return (
    <>
      <div className="page-banner page-banner--slim">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/account">Account</Link>
            <span aria-hidden="true">/</span>
            <span>My orders</span>
          </nav>
          <div className="page-banner__row">
            <div>
              <h1>My orders</h1>
              <p>Every order placed with this account, in one place.</p>
            </div>
            <span className="page-banner__count">
              {orders.length} total
            </span>
          </div>
        </div>
      </div>

      <div className="container section section--flush">
        <div className="filter-tabs" role="tablist" aria-label="Filter orders">
          {filters.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={filter === item.id}
              className={`filter-tab${filter === item.id ? ' is-active' : ''}`}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon="package"
            title={filter === 'all' ? 'No orders yet' : 'Nothing here yet'}
            text="Your Shravasti orders will appear here as soon as you place one."
            actionLabel="Start shopping"
            actionTo="/shop"
          />
        ) : (
          <ul className="order-list">
            {filtered.map((order) => {
              const itemCount = order.items.reduce((sum, item) => sum + item.qty, 0);
              return (
                <li key={order.id} className="order-card">
                  <div className="order-card__head">
                    <div>
                      <strong className="mono">{order.id}</strong>
                      <span className="muted small">{formatDate(order.createdAt)}</span>
                    </div>
                    <StatusChip status={order.status} />
                  </div>

                  <div className="order-card__body">
                    <div className="order-card__thumbs" aria-hidden="true">
                      {order.items.slice(0, 5).map((item) => (
                        <span key={`${item.id}-${item.size}`}>{item.emoji}</span>
                      ))}
                    </div>
                    <div className="order-card__summary">
                      <strong>
                        {itemCount} item{itemCount === 1 ? '' : 's'}
                      </strong>
                      <span className="muted small">
                        {order.items
                          .slice(0, 2)
                          .map((item) => item.name)
                          .join(', ')}
                        {order.items.length > 2 ? ' and more' : ''}
                      </span>
                      <span className="muted small">
                        Delivering to {order.address.area}
                      </span>
                    </div>
                    <div className="order-card__total">
                      <span className="muted small">Order total</span>
                      <strong>{formatMoney(order.totals.total)}</strong>
                      <Link to={`/orders/${order.id}`} className="text-link">
                        View details <Icon name="arrow" size={13} />
                      </Link>
                    </div>
                  </div>

                  {order.status === 'Out for delivery' && order.tracking?.eta && (
                    <div className="order-card__tracking">
                      <Icon name="truck" size={16} /> Arriving by {order.tracking.eta}
                      {order.tracking.partner ? ` via ${order.tracking.partner}` : ''}
                    </div>
                  )}
                  {order.status === 'Cancelled' && order.cancelReason && (
                    <div className="order-card__tracking order-card__tracking--danger">
                      <Icon name="alert" size={16} /> {order.cancelReason}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
