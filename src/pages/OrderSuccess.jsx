import { Link, useParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icons';
import OrderTimeline from '../components/OrderTimeline';
import StatusChip from '../components/StatusChip';
import { useAuth } from '../context/AuthContext';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { useToast } from '../context/ToastContext';
import { useOrders } from '../hooks/useOrders';
import { store } from '../data/store';
import { formatDate, formatMoney, formatPayment, landmarkText } from '../lib/format';
import { computeTaxBreakdown } from '../lib/gst';
import { locationSourceLabel } from '../lib/location';
import { printInvoice } from '../lib/invoicePrint';

export default function OrderSuccess() {
  const { id } = useParams();
  const { user } = useAuth();
  const { prepaidUpiEnabled, upiId, upiQr } = useStoreSettings();
  const { notify } = useToast();
  const orders = useOrders();
  const order =
    orders.find(
      (item) => item.id.toUpperCase() === String(id || '').trim().toUpperCase(),
    ) || null;

  if (!order) {
    return (
      <div className="container section">
        <EmptyState
          icon="search"
          title="Order not found on this device"
          text="If you placed the order on another device, use the public tracking page with your order ID and phone number."
          actionLabel="Track an order"
          actionTo="/track"
        />
      </div>
    );
  }

  const eta = new Date(new Date(order.createdAt).getTime() + 15 * 60000).toLocaleTimeString(
    'en-IN',
    { hour: 'numeric', minute: '2-digit', hour12: true },
  );
  const isPickup = order.fulfillment === 'Pickup' || Boolean(order.pickupStore);
  const location = order.deliveryLocation || null;
  const tax = order.tax || computeTaxBreakdown(order.items, order.address?.state || '');

  const handlePrintInvoice = () => {
    const result = printInvoice(order);
    if (result?.method === 'download') {
      notify('Invoice downloaded. Open the file to print or save as PDF.');
    } else if (!result?.ok) {
      notify('Could not open the invoice. Please try again.', 'error');
    }
  };

  return (
    <div className="container success-page section">
      <div className="success-hero">
        <span className="success-hero__tick" aria-hidden="true">
          <Icon name="check" size={30} />
        </span>
        <p className="eyebrow">Order confirmed</p>
        <h1>Thank you, {order.customer.name.split(' ')[0]}!</h1>
        <p className="success-hero__lede">
          {isPickup
            ? `Your order is ready to collect from ${order.pickupStore?.name || 'our nearest store'}. We’ll call you on `
            : 'Your order is with our store. We’ll call you on '}
          <strong>{order.customer.phone}</strong>{' '}
          {isPickup ? 'when it is packed.' : 'before the rider arrives.'}
        </p>

        <div className="success-meta">
          <div>
            <span>Order ID</span>
            <strong className="mono">{order.id}</strong>
          </div>
          <div>
            <span>Expected by</span>
            <strong>{eta}</strong>
          </div>
          <div>
            <span>Payment</span>
            <strong>{formatPayment(order.payment)}</strong>
          </div>
          <div>
            <span>Total</span>
            <strong>{formatMoney(order.totals.total)}</strong>
          </div>
        </div>

        {/prepaid/i.test(formatPayment(order.payment)) ? (
          <div className="upi-payment-card">
            {prepaidUpiEnabled && (
              <img src={upiQr || store.upiQr} alt={`UPI QR code for ${upiId || store.upiId}`} />
            )}
            <div>
              <strong>Prepaid UPI payment received · {formatMoney(order.paidAmount || order.totals.total)}</strong>
              <p>
                Paid to <span className="mono">{order.upiId || upiId || store.upiId}</span>.
                UTR / transaction ID: <span className="mono">{order.paymentRef || '—'}</span>.
                This payment is recorded on your GST bill.
              </p>
            </div>
          </div>
        ) : prepaidUpiEnabled ? (
          <div className="upi-payment-card">
            <img src={upiQr || store.upiQr} alt={`UPI QR code for ${upiId || store.upiId}`} />
            <div>
              <strong>Cash / UPI on {isPickup ? 'pickup' : 'delivery'}</strong>
              <p>
                Scan this QR or send {formatMoney(order.totals.total)} to{' '}
                <span className="mono">{upiId || store.upiId}</span> when you collect or receive
                your order, or pay cash. Mention order{' '}
                <span className="mono">{order.id}</span>.
              </p>
              <a href={upiQr || store.upiQr} target="_blank" rel="noreferrer" className="text-link">
                Open full QR <Icon name="arrow" size={13} />
              </a>
            </div>
          </div>
        ) : (
          <div className="upi-payment-card">
            <div>
              <strong>Cash on {isPickup ? 'pickup' : 'delivery'} · {formatMoney(order.totals.total)}</strong>
              <p>
                Pay cash when you {isPickup ? 'collect' : 'receive'} your order. Mention order{' '}
                <span className="mono">{order.id}</span>.
              </p>
            </div>
          </div>
        )}

        <div className="success-actions">
          <Link to={`/track?order=${order.id}`} className="btn btn--primary btn--lg">
            Track this order <Icon name="arrow" size={17} />
          </Link>
          {user && (
            <Link to={`/orders/${order.id}`} className="btn btn--ghost btn--lg">
              View order details
            </Link>
          )}
          <button
            type="button"
            className="btn btn--ghost btn--lg"
            onClick={handlePrintInvoice}
          >
            <Icon name="print" size={17} /> Print GST invoice
          </button>
        </div>
      </div>

      <div className="success-grid">
        <section className="panel">
          <div className="panel__head">
            <h2>Order progress</h2>
            <StatusChip status={order.status} />
          </div>
          <OrderTimeline order={order} />
          <p className="muted small">
            Placed on {formatDate(order.createdAt)}. Keep your order ID handy — you can
            track it any time with your phone number.
          </p>
        </section>

        <section className="panel">
          <div className="panel__head">
            <h2>{isPickup ? 'Pick up from' : 'Delivering to'}</h2>
          </div>
          <address className="address-display">
            <strong>{isPickup ? order.pickupStore?.name || 'Our store' : order.address.name}</strong>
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
          {isPickup && order.pickupStore?.mapsUrl && (
            <a
              className="text-link"
              href={order.pickupStore.mapsUrl}
              target="_blank"
              rel="noreferrer"
            >
              <Icon name="pin" size={13} /> View pickup store on map
            </a>
          )}
          {location?.mapsUrl && (
            <div className="order-location">
              <a
                className="btn btn--sm btn--outline"
                href={location.mapsUrl}
                target="_blank"
                rel="noreferrer"
              >
                <Icon name="pin" size={14} /> View saved location on map
              </a>
              <p className="note">
                {locationSourceLabel(location)} · {Number(location.lat).toFixed(6)},{' '}
                {Number(location.lng).toFixed(6)}
                {location.accuracy ? ` (±${Math.round(location.accuracy)} m)` : ''}
              </p>
            </div>
          )}
          {order.orderNote && (
            <p className="order-note">
              <strong>Note:</strong> {order.orderNote}
            </p>
          )}
        </section>

        <section className="panel panel--full">
          <div className="panel__head">
            <h2>Items in this order</h2>
            <span className="muted small">
              {order.items.reduce((sum, item) => sum + item.qty, 0)} items
            </span>
          </div>
          <ul className="receipt-items">
            {order.items.map((item) => (
              <li key={`${item.id}-${item.size}`}>
                <span className="receipt-items__emoji" aria-hidden="true">
                  {item.emoji}
                </span>
                <span>
                  {item.name}
                  {item.size ? <small>Size {item.size}</small> : <small>{item.unit}</small>}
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
                <dt>Coupon discount</dt>
                <dd>− {formatMoney(order.totals.couponDiscount)}</dd>
              </div>
            )}
            <div className="bill-lines__save">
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
            <div>
              <dt>Payment status</dt>
              <dd>{order.paymentStatus || (order.paymentRef ? 'Paid' : 'Pay on delivery / pickup')}</dd>
            </div>
            <div className="receipt-totals__grand">
              <dt>Total</dt>
              <dd>{formatMoney(order.totals.total)}</dd>
            </div>
          </dl>
        </section>
      </div>

      {!user && (
        <div className="success-signup">
          <div>
            <strong>Want to save this address for next time?</strong>
            <p>
              Create an account with {order.customer.phone} to reorder faster and keep
              all your Shravasti orders together.
            </p>
          </div>
          <Link to="/signup" className="btn btn--outline">
            Create an account
          </Link>
        </div>
      )}
    </div>
  );
}
