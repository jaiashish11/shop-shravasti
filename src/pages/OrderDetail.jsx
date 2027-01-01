import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icons';
import OrderTimeline, { TrackingCard } from '../components/OrderTimeline';
import StatusChip from '../components/StatusChip';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useProducts } from '../context/ProductsContext';
import { useToast } from '../context/ToastContext';
import { useOrders } from '../hooks/useOrders';
import { formatDate, formatMoney, formatPayment, landmarkText } from '../lib/format';
import { computeTaxBreakdown } from '../lib/gst';
import { printInvoice } from '../lib/invoicePrint';
import { CANCELLABLE, cancelOrder } from '../lib/orders';

export default function OrderDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addItem } = useCart();
  const { products } = useProducts();
  const { notify } = useToast();
  const [version, setVersion] = useState(0);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const orders = useOrders();

  const order =
    orders.find(
      (item) => item.id.toUpperCase() === String(id || '').trim().toUpperCase(),
    ) || null;
  void version;
  const tax = order ? order.tax || computeTaxBreakdown(order.items, order.address?.state || '') : null;

  if (!order || order.userId !== user.id) {
    return (
      <div className="container section">
        <EmptyState
          icon="package"
          title="We couldn't find this order"
          text="This order may belong to another account or was placed as a guest."
          actionLabel="Go to my orders"
          actionTo="/orders"
        />
      </div>
    );
  }

  const canCancel = CANCELLABLE.includes(order.status);

  const handleCancel = () => {
    try {
      cancelOrder(order.id, 'Cancelled by the customer.', 'Customer');
      notify('Your order has been cancelled.');
      setConfirmCancel(false);
      setVersion((value) => value + 1);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleReorder = () => {
    let added = 0;
    order.items.forEach((item) => {
      const product = products.find((p) => p.id === item.id);
      if (product && !product.hidden && product.stock > 0) {
        addItem(product, item.size || '', item.qty);
        added += 1;
      }
    });
    if (added === 0) notify('Those items are currently out of stock.', 'error');
  };

  return (
    <>
      <div className="page-banner page-banner--slim">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/orders">My orders</Link>
            <span aria-hidden="true">/</span>
            <span className="mono">{order.id}</span>
          </nav>
          <div className="page-banner__row">
            <div>
              <h1>Order {order.id}</h1>
              <p>Placed on {formatDate(order.createdAt)}</p>
            </div>
            <StatusChip status={order.status} size="lg" />
          </div>
        </div>
      </div>

      <div className="container order-detail section section--flush">
        <div className="order-detail__main">
          <section className="panel">
            <div className="panel__head">
              <h2>Live progress</h2>
              {order.status === 'Cancelled' && <span className="tag tag--red">Cancelled</span>}
            </div>
            <OrderTimeline order={order} />
          </section>

          <TrackingCard order={order} />

          <section className="panel">
            <div className="panel__head">
              <h2>Items ordered</h2>
              <span className="muted small">
                {order.items.reduce((sum, item) => sum + item.qty, 0)}{' '}
                {order.items.reduce((sum, item) => sum + item.qty, 0) === 1
                  ? 'item'
                  : 'items'}
              </span>
            </div>
            <ul className="receipt-items">
              {order.items.map((item) => (
                <li key={`${item.id}-${item.size}`}>
                  <span className="receipt-items__emoji" aria-hidden="true">
                    {item.emoji}
                  </span>
                  <span>
                    <Link to={`/product/${item.id}`}>{item.name}</Link>
                    <small>
                      {item.size ? `Size ${item.size}` : item.unit} · {formatMoney(item.price)}
                    </small>
                  </span>
                  <span className="muted">× {item.qty}</span>
                  <strong>{formatMoney(item.price * item.qty)}</strong>
                </li>
              ))}
            </ul>
            <dl className="receipt-totals">
              <div>
                <dt>Subtotal</dt>
                <dd>{formatMoney(order.totals.subtotal)}</dd>
              </div>
              {order.totals.couponDiscount > 0 && (
                <div>
                  <dt>Coupon</dt>
                  <dd>− {formatMoney(order.totals.couponDiscount)}</dd>
                </div>
              )}
              <div>
                <dt>Inclusive of GST ({tax.isInterState ? 'IGST' : 'CGST + SGST'})</dt>
                <dd>{formatMoney(tax.totalGst)}</dd>
              </div>
              {tax.byRate.map((bucket) => (
                <div key={bucket.rate}>
                  <dt>GST {bucket.rate}% (HSN {bucket.hsn})</dt>
                  <dd>{formatMoney(bucket.taxAmount)}</dd>
                </div>
              ))}
              <div>
                <dt>Delivery</dt>
                <dd>
                  {order.totals.deliveryFee === 0
                    ? 'FREE'
                    : formatMoney(order.totals.deliveryFee)}
                </dd>
              </div>
              <div className="receipt-totals__grand">
                <dt>Total ({formatPayment(order.payment)})</dt>
                <dd>{formatMoney(order.totals.total)}</dd>
              </div>
            </dl>
          </section>
        </div>

        <aside className="order-detail__aside">
          <section className="panel">
            <h2>Delivery address</h2>
            <address className="address-display">
              <strong>{order.address.name}</strong>
              <span>
                {order.address.line1}
                {order.address.line2 ? `, ${order.address.line2}` : ''}
              </span>
              {order.address.landmark && <span>{landmarkText(order.address.landmark)}</span>}
              <span>
                {order.address.area}, {order.address.city} — {order.address.pincode}
              </span>
              <span className="muted">{order.customer.phone}</span>
            </address>
            {order.orderNote && (
              <p className="order-note">
                <strong>Note:</strong> {order.orderNote}
              </p>
            )}
          </section>

          <section className="panel">
            <h2>Need help?</h2>
            <p className="muted small">
              Quote order <strong>{order.id}</strong> when you call. Our team is at the
              Katra Bazar store from 7 AM to 10 PM.
            </p>
            <div className="panel__actions">
              <a href="tel:+917895678378" className="btn btn--outline btn--sm">
                <Icon name="phone" size={15} /> Call store
              </a>
              <a
                href={`https://wa.me/917895678378?text=${encodeURIComponent(
                  `Hello Shop Shravasti, I need help with order ${order.id}.`,
                )}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn--outline btn--sm"
              >
                <Icon name="whatsapp" size={15} /> WhatsApp
              </a>
            </div>
          </section>

          <section className="panel panel--actions">
            <button
              type="button"
              className="btn btn--outline btn--block"
              onClick={() => printInvoice(order)}
            >
              <Icon name="print" size={16} /> Print GST invoice
            </button>
            <button type="button" className="btn btn--primary btn--block" onClick={handleReorder}>
              <Icon name="refresh" size={16} /> Reorder these items
            </button>
            {canCancel && !confirmCancel && (
              <button
                type="button"
                className="btn btn--danger-ghost btn--block"
                onClick={() => setConfirmCancel(true)}
              >
                Cancel this order
              </button>
            )}
            {canCancel && confirmCancel && (
              <div className="confirm-box">
                <p>Cancel order {order.id}? This cannot be undone.</p>
                <div>
                  <button type="button" className="btn btn--danger btn--sm" onClick={handleCancel}>
                    Yes, cancel
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() => setConfirmCancel(false)}
                  >
                    Keep order
                  </button>
                </div>
              </div>
            )}
            <Link to="/orders" className="text-link">
              Back to all orders
            </Link>
          </section>
        </aside>
      </div>
    </>
  );
}
