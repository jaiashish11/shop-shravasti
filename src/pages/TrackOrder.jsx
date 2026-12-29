import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Icon from '../components/Icons';
import OrderTimeline, { TrackingCard } from '../components/OrderTimeline';
import StatusChip from '../components/StatusChip';
import { useAuth } from '../context/AuthContext';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { useOrders } from '../hooks/useOrders';
import { formatDate, formatMoney, formatPayment } from '../lib/format';
import { findGuestOrder } from '../lib/orders';
import { useSeo } from '../lib/seo';

export default function TrackOrder() {
  useSeo({
    title: 'Track Your Order in Shravasti',
    description: 'Track your Shop Shravasti order anytime with your order ID and phone number. Live order updates from our Katra Bazar store.',
    path: '/track',
  });
  const { deliveryEnabled } = useStoreSettings();
  const { user } = useAuth();
  const allOrders = useOrders();
  const [params] = useSearchParams();
  const [orderId, setOrderId] = useState(params.get('order') || '');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setResult((current) =>
      current
        ? allOrders.find((order) => order.id === current.id) || current
        : current,
    );
  }, [allOrders]);

  const submit = (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    const found = findGuestOrder(orderId.trim(), phone);
    if (!found) {
      setResult(null);
      setError(
        'No order matched that ID and phone number. Please check both and try again.',
      );
    } else {
      setResult(found);
    }
    setBusy(false);
  };

  return (
    <>
      <div className="page-banner">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>Track order</span>
          </nav>
          <div className="page-banner__row">
            <div>
              <h1>Where is my order?</h1>
              <p>
                Enter your order ID and the phone number used at checkout. No login
                needed.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="container section section--flush track-layout">
        <form className="panel track-form" onSubmit={submit}>
          <h2>{deliveryEnabled ? 'Track your delivery' : 'Track your order'}</h2>
          <p className="muted small">
            Your order ID starts with <span className="mono">SS-</span> and was shown on
            the confirmation screen.
          </p>
          <label className="field">
            <span>Order ID</span>
            <input
              type="text"
              value={orderId}
              onChange={(event) => setOrderId(event.target.value.toUpperCase())}
              placeholder="SS-ABC123"
              className="mono"
              required
            />
          </label>
          <label className="field">
            <span>Mobile number</span>
            <input
              type="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="10-digit mobile used at checkout"
              inputMode="numeric"
              required
            />
          </label>
          {error && (
            <div className="form-alert" role="alert">
              <Icon name="alert" size={16} /> {error}
            </div>
          )}
          <button type="submit" className="btn btn--primary btn--block" disabled={busy}>
            {busy ? 'Checking…' : 'Show my order'}
          </button>
          {user && (
            <p className="fineprint fineprint--center">
              Logged in? See all your orders in <Link to="/orders">My orders</Link>.
            </p>
          )}
        </form>

        <div className="track-result">
          {!result ? (
            <div className="track-placeholder">
              <span aria-hidden="true">{deliveryEnabled ? '🛵' : '🏪'}</span>
              <h2>Live updates, no login</h2>
              <p>
                {deliveryEnabled
                  ? "Once our store accepts your order, you'll see the rider partner, tracking ID and expected delivery time right here."
                  : "Once our store accepts your order, you'll see live pickup updates right here."}
              </p>
              <ul className="tick-list">
                <li>Works for guest and account orders</li>
                <li>Status updates the moment the store acts</li>
                <li>Call the store any time for help</li>
              </ul>
            </div>
          ) : (
            <section className="panel track-card">
              <div className="track-card__head">
                <div>
                  <p className="muted small">Order</p>
                  <strong className="mono">{result.id}</strong>
                </div>
                <StatusChip status={result.status} />
              </div>
              <p className="muted small">
                Placed {formatDate(result.createdAt)} · {formatMoney(result.totals.total)} ·{' '}
                {formatPayment(result.payment)}
              </p>

              <TrackingCard order={result} />

              <h3 className="track-card__subhead">Order progress</h3>
              <OrderTimeline order={result} />

              <div className="track-card__items">
                {result.items.map((item) => (
                  <span key={`${item.id}-${item.size}`} title={item.name}>
                    {item.emoji}
                  </span>
                ))}
                <span className="muted small">
                  {result.items.reduce((sum, item) => sum + item.qty, 0)}{' '}
                  {result.items.reduce((sum, item) => sum + item.qty, 0) === 1
                    ? 'item'
                    : 'items'}{' '}
                  to {result.address.area}
                </span>
              </div>

              {result.status === 'Delivered' && (
                <div className="track-card__delivered">
                  <Icon name="check" size={16} /> Delivered. Thank you for shopping
                  local!
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </>
  );
}
