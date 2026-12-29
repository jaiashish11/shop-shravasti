import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../components/Icons';
import StatusChip from '../components/StatusChip';
import { useAuth } from '../context/AuthContext';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { useToast } from '../context/ToastContext';
import { store } from '../data/store';
import { useOrders } from '../hooks/useOrders';
import { formatDate, formatMoney, initials, isValidPhone } from '../lib/format';

const blankAddress = {
  label: 'Home',
  name: '',
  phone: '',
  line1: '',
  line2: '',
  landmark: '',
  area: store.areas[0],
  pincode: '271805',
};

export default function Account() {
  const { user, logout, updateProfile, addAddress, removeAddress, changePassword } = useAuth();
  const { deliveryEnabled } = useStoreSettings();
  const { notify } = useToast();
  const navigate = useNavigate();

  const allOrders = useOrders();
  const orders = allOrders.filter((order) => order.userId === user.id);
  const totalSpent = orders
    .filter((order) => order.status !== 'Cancelled')
    .reduce((sum, order) => sum + order.totals.total, 0);

  const [profile, setProfile] = useState({
    name: user.name || '',
    email: user.email || '',
    phone: user.phone || '',
  });
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });
  const [addressForm, setAddressForm] = useState({ ...blankAddress, name: user.name, phone: user.phone });
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressError, setAddressError] = useState('');

  const saveProfile = (event) => {
    event.preventDefault();
    try {
      updateProfile({
        name: profile.name.trim(),
        email: profile.email.trim(),
        phone: profile.phone.trim(),
      });
      notify('Profile updated.');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const savePassword = async (event) => {
    event.preventDefault();
    if (passwords.next !== passwords.confirm) {
      notify('The new passwords do not match.', 'error');
      return;
    }
    try {
      await changePassword(passwords.current, passwords.next);
      setPasswords({ current: '', next: '', confirm: '' });
      notify('Password changed successfully.');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const submitAddress = (event) => {
    event.preventDefault();
    setAddressError('');
    if (!addressForm.name.trim()) {
      setAddressError('Please enter the receiver’s name.');
      return;
    }
    if (!isValidPhone(addressForm.phone)) {
      setAddressError('Enter a valid 10-digit mobile number.');
      return;
    }
    if (addressForm.line1.trim().length < 5) {
      setAddressError('Please enter a complete street address.');
      return;
    }
    if (!/^\d{6}$/.test(addressForm.pincode)) {
      setAddressError('Enter a valid 6-digit pincode.');
      return;
    }
    try {
      addAddress({ ...addressForm, city: 'Shravasti' });
      setAddressForm({ ...blankAddress, name: profile.name, phone: profile.phone });
      setShowAddressForm(false);
      notify('Address saved.');
    } catch (err) {
      setAddressError(err.message);
    }
  };

  const handleLogout = () => {
    logout();
    notify('You have been logged out.');
    navigate('/');
  };

  return (
    <>
      <div className="page-banner page-banner--account">
        <div className="container account-hero">
          <div className="account-hero__identity">
            <span className="avatar avatar--lg">{initials(user.name)}</span>
            <div>
              <p className="eyebrow">My account</p>
              <h1>Namaste, {user.name.split(' ')[0]}</h1>
              <p>
                {user.identifierType === 'mobile' ? user.phone : user.email} · Member
                since {formatDate(user.createdAt).split(',')[0]}
              </p>
            </div>
          </div>
          <div className="account-hero__stats">
            <div>
              <strong>{orders.length}</strong>
              <span>orders placed</span>
            </div>
            <div>
              <strong>{formatMoney(totalSpent)}</strong>
              <span>lifetime spend</span>
            </div>
            <Link to="/orders" className="btn btn--outline">
              My orders <Icon name="arrow" size={15} />
            </Link>
          </div>
        </div>
      </div>

      <div className="container account-layout section section--flush">
        <div className="account-main">
          <section className="panel">
            <div className="panel__head">
              <h2>Profile details</h2>
              <button type="button" className="text-button text-button--danger" onClick={handleLogout}>
                <Icon name="logout" size={15} /> Log out
              </button>
            </div>
            <form className="form" onSubmit={saveProfile}>
              <div className="form-row">
                <label className="field">
                  <span>Full name</span>
                  <input
                    type="text"
                    value={profile.name}
                    onChange={(event) =>
                      setProfile((current) => ({ ...current, name: event.target.value }))
                    }
                    required
                  />
                </label>
                <label className="field">
                  <span>
                    Mobile number{' '}
                    {user.identifierType === 'mobile' && (
                      <span className="muted small">(login ID)</span>
                    )}
                  </span>
                  <input
                    type="tel"
                    value={profile.phone}
                    onChange={(event) =>
                      setProfile((current) => ({ ...current, phone: event.target.value }))
                    }
                    placeholder="10-digit mobile"
                    readOnly={user.identifierType === 'mobile'}
                  />
                </label>
              </div>
              <label className="field">
                <span>
                  Email{' '}
                  {user.identifierType === 'email' && (
                    <span className="muted small">(login ID)</span>
                  )}
                </span>
                <input
                  type="email"
                  value={profile.email}
                  onChange={(event) =>
                    setProfile((current) => ({ ...current, email: event.target.value }))
                  }
                  placeholder="you@example.com"
                  readOnly={user.identifierType === 'email'}
                />
              </label>
              <p className="fineprint">
                Your {user.identifierType === 'mobile' ? 'mobile number' : 'email'} is
                your login ID and cannot be changed here. Call the store if you need to
                update it.
              </p>
              <button type="submit" className="btn btn--primary">
                Save profile
              </button>
            </form>
          </section>

          {deliveryEnabled && (
          <section className="panel">
            <div className="panel__head">
              <h2>Delivery addresses</h2>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() => setShowAddressForm((value) => !value)}
              >
                <Icon name="plus" size={14} /> Add address
              </button>
            </div>

            {user.addresses.length === 0 ? (
              <p className="muted">
                No saved addresses yet. Add one now for a faster checkout.
              </p>
            ) : (
              <ul className="address-book">
                {user.addresses.map((address) => (
                  <li key={address.id} className="address-book__item">
                    <span className="address-book__tag">{address.label}</span>
                    <div>
                      <strong>{address.name}</strong>
                      <p>
                        {address.line1}
                        {address.line2 ? `, ${address.line2}` : ''}
                        {address.landmark ? `, near ${address.landmark}` : ''}
                      </p>
                      <p className="muted small">
                        {address.area}, {address.city} — {address.pincode} ·{' '}
                        {address.phone}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="icon-button icon-button--danger"
                      onClick={() => {
                        removeAddress(address.id);
                        notify('Address removed.');
                      }}
                      aria-label={`Remove ${address.label} address`}
                    >
                      <Icon name="trash" size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {showAddressForm && (
              <form className="address-form address-form--account" onSubmit={submitAddress}>
                <div className="form-row">
                  <label className="field">
                    <span>Label</span>
                    <select
                      value={addressForm.label}
                      onChange={(event) =>
                        setAddressForm((current) => ({ ...current, label: event.target.value }))
                      }
                    >
                      <option>Home</option>
                      <option>Work</option>
                      <option>Other</option>
                    </select>
                  </label>
                  <label className="field">
                    <span>Receiver&rsquo;s name</span>
                    <input
                      type="text"
                      value={addressForm.name}
                      onChange={(event) =>
                        setAddressForm((current) => ({ ...current, name: event.target.value }))
                      }
                      required
                    />
                  </label>
                </div>
                <div className="form-row">
                  <label className="field">
                    <span>Phone</span>
                    <input
                      type="tel"
                      value={addressForm.phone}
                      onChange={(event) =>
                        setAddressForm((current) => ({ ...current, phone: event.target.value }))
                      }
                      required
                    />
                  </label>
                  <label className="field">
                    <span>House / street</span>
                    <input
                      type="text"
                      value={addressForm.line1}
                      onChange={(event) =>
                        setAddressForm((current) => ({ ...current, line1: event.target.value }))
                      }
                      placeholder="e.g. 14, Buddha Vihar Road"
                      required
                    />
                  </label>
                </div>
                <div className="form-row form-row--three">
                  <label className="field">
                    <span>Area (optional)</span>
                    <input
                      type="text"
                      value={addressForm.line2}
                      onChange={(event) =>
                        setAddressForm((current) => ({ ...current, line2: event.target.value }))
                      }
                    />
                  </label>
                  <label className="field">
                    <span>Delivery area</span>
                    <select
                      value={addressForm.area}
                      onChange={(event) =>
                        setAddressForm((current) => ({ ...current, area: event.target.value }))
                      }
                    >
                      {store.areas.map((area) => (
                        <option key={area}>{area}</option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span>Pincode</span>
                    <input
                      type="text"
                      value={addressForm.pincode}
                      onChange={(event) =>
                        setAddressForm((current) => ({ ...current, pincode: event.target.value }))
                      }
                      maxLength={6}
                      inputMode="numeric"
                      required
                    />
                  </label>
                </div>
                {addressError && (
                  <div className="form-alert" role="alert">
                    {addressError}
                  </div>
                )}
                <button type="submit" className="btn btn--primary btn--sm">
                  Save address
                </button>
              </form>
            )}
          </section>
          )}

          <section className="panel">
            <div className="panel__head">
              <h2>Recent orders</h2>
              <Link to="/orders" className="text-link">
                View all <Icon name="arrow" size={13} />
              </Link>
            </div>
            {orders.length === 0 ? (
              <p className="muted">
                No orders yet. <Link to="/shop">Explore the store</Link> and{' '}
                {deliveryEnabled ? "we'll deliver in minutes." : 'pick up from our Katra Bazar store.'}
              </p>
            ) : (
              <ul className="mini-order-list">
                {orders.slice(0, 3).map((order) => (
                  <li key={order.id}>
                    <div>
                      <strong className="mono">{order.id}</strong>
                      <span className="muted small">{formatDate(order.createdAt)}</span>
                    </div>
                    <StatusChip status={order.status} />
                    <strong>{formatMoney(order.totals.total)}</strong>
                    <Link to={`/orders/${order.id}`} className="text-link">
                      View
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="account-aside">
          <section className="panel">
            <h2>Change password</h2>
            <form className="form" onSubmit={savePassword}>
              <label className="field">
                <span>Current password</span>
                <input
                  type="password"
                  value={passwords.current}
                  onChange={(event) =>
                    setPasswords((current) => ({ ...current, current: event.target.value }))
                  }
                  autoComplete="current-password"
                  required
                />
              </label>
              <label className="field">
                <span>New password</span>
                <input
                  type="password"
                  value={passwords.next}
                  onChange={(event) =>
                    setPasswords((current) => ({ ...current, next: event.target.value }))
                  }
                  autoComplete="new-password"
                  required
                />
              </label>
              <label className="field">
                <span>Confirm new password</span>
                <input
                  type="password"
                  value={passwords.confirm}
                  onChange={(event) =>
                    setPasswords((current) => ({ ...current, confirm: event.target.value }))
                  }
                  autoComplete="new-password"
                  required
                />
              </label>
              <button type="submit" className="btn btn--outline btn--block btn--sm">
                Update password
              </button>
            </form>
          </section>

          <section className="panel panel--help">
            <span aria-hidden="true">🪔</span>
            <h2>We&rsquo;re here to help</h2>
            <p>
              Questions about an order or a souvenir? Call the store — a real person
              will answer.
            </p>
            <a href={`tel:${store.phone.replace(/\s/g, '')}`} className="text-link">
              <Icon name="phone" size={14} /> {store.phone}
            </a>
            <a href={`mailto:${store.email}`} className="text-link">
              <Icon name="mail" size={14} /> {store.email}
            </a>
          </section>
        </aside>
      </div>
    </>
  );
}
