import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/Icons';
import { formatDate, formatMoney, initials } from '../../lib/format';
import { readUsers } from '../../lib/auth';
import { readOrders } from '../../lib/orders';

export default function AdminCustomers() {
  const [query, setQuery] = useState('');
  const users = useMemo(() => readUsers(), []);
  const orders = useMemo(() => readOrders(), []);

  const rows = useMemo(() => {
    return users
      .map((user) => {
        const userOrders = orders.filter((order) => order.userId === user.id);
        const spend = userOrders
          .filter((order) => order.status !== 'Cancelled')
          .reduce((sum, order) => sum + order.totals.total, 0);
        return {
          ...user,
          orderCount: userOrders.length,
          spend,
          lastOrder: userOrders[0]?.createdAt || null,
        };
      })
      .sort((a, b) => b.orderCount - a.orderCount || b.spend - a.spend);
  }, [users, orders]);

  const visible = rows.filter((row) => {
    const needle = query.trim().toLowerCase();
    if (!needle) return true;
    return (
      row.name.toLowerCase().includes(needle) ||
      row.identifier.toLowerCase().includes(needle) ||
      (row.phone || '').includes(needle) ||
      (row.email || '').toLowerCase().includes(needle)
    );
  });

  const guestOrders = orders.filter((order) => !order.userId);
  const guestValue = guestOrders
    .filter((order) => order.status !== 'Cancelled')
    .reduce((sum, order) => sum + order.totals.total, 0);

  return (
    <div className="admin-page">
      <div className="admin-page__top">
        <p className="muted">
          {users.length} registered account{users.length === 1 ? '' : 's'} on this device
          · {guestOrders.length} guest orders
        </p>
      </div>

      <div className="stat-grid stat-grid--three">
        <article className="stat-card">
          <span className="stat-card__icon stat-card__icon--wine">
            <Icon name="users" size={20} />
          </span>
          <div>
            <p>Registered customers</p>
            <strong>{users.length}</strong>
            <span>{rows.filter((row) => row.orderCount > 0).length} have ordered</span>
          </div>
        </article>
        <article className="stat-card">
          <span className="stat-card__icon stat-card__icon--amber">
            <Icon name="cart" size={20} />
          </span>
          <div>
            <p>Guest checkouts</p>
            <strong>{guestOrders.length}</strong>
            <span>{formatMoney(guestValue)} in guest orders</span>
          </div>
        </article>
        <article className="stat-card">
          <span className="stat-card__icon stat-card__icon--green">
            <Icon name="sparkle" size={20} />
          </span>
          <div>
            <p>Repeat customers</p>
            <strong>{rows.filter((row) => row.orderCount > 1).length}</strong>
            <span>More than one order placed</span>
          </div>
        </article>
      </div>

      <div className="admin-panel">
        <div className="table-toolbar">
          <label className="table-search">
            <Icon name="search" size={16} />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name, mobile or email…"
              aria-label="Search customers"
            />
          </label>
          <Link to="/admin/orders" className="text-link">
            View all orders <Icon name="arrow" size={14} />
          </Link>
        </div>

        {visible.length === 0 ? (
          <div className="admin-empty">
            <span aria-hidden="true">👥</span>
            <h3>No customer accounts found</h3>
            <p>
              Accounts created on this device will appear here. Guest buyers are not
              listed, but their orders are visible in the Orders section.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table data-table--customers">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Login ID</th>
                  <th>Addresses</th>
                  <th>Orders</th>
                  <th>Spend</th>
                  <th>Last order</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((customer) => (
                  <tr key={customer.id}>
                    <td>
                      <div className="customer-cell">
                        <span className="avatar avatar--sm">{initials(customer.name)}</span>
                        <div>
                          <strong>{customer.name}</strong>
                          <small className="muted">
                            {customer.identifierType === 'mobile' ? 'Mobile account' : 'Email account'}
                          </small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="mono">{customer.identifier}</span>
                      <div className="contact-actions">
                        {customer.phone && (
                          <a href={`tel:${customer.phone}`} className="text-link">
                            Call
                          </a>
                        )}
                        {customer.email && (
                          <a href={`mailto:${customer.email}`} className="text-link">
                            Email
                          </a>
                        )}
                      </div>
                    </td>
                    <td>{customer.addresses?.length || 0}</td>
                    <td>
                      <strong>{customer.orderCount}</strong>
                    </td>
                    <td>{formatMoney(customer.spend)}</td>
                    <td className="muted">
                      {customer.lastOrder ? formatDate(customer.lastOrder) : '—'}
                    </td>
                    <td className="muted">{formatDate(customer.createdAt).split(',')[0]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="fineprint">
          Customer accounts are stored locally in this browser (passwords as salted
          hashes). For production, move accounts to Firebase Authentication or a
          secure backend.
        </p>
      </div>
    </div>
  );
}
