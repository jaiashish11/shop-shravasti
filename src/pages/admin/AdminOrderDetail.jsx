import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import EmptyState from '../../components/EmptyState';
import Icon from '../../components/Icons';
import OrderTimeline from '../../components/OrderTimeline';
import StatusChip from '../../components/StatusChip';
import { useToast } from '../../context/ToastContext';
import { useOrders } from '../../hooks/useOrders';
import { DELIVERY_PARTNERS } from '../../data/store';
import { formatDate, formatMoney, formatPayment, landmarkText, makeId } from '../../lib/format';
import { computeTaxBreakdown } from '../../lib/gst';
import { locationSourceLabel } from '../../lib/location';
import { printInvoice } from '../../lib/invoicePrint';
import {
  buildTrackingMessage,
  emailCustomerTracking,
  mailtoLink,
  smsLink,
  whatsappLink,
} from '../../lib/notify';
import {
  CANCELLABLE,
  cancelOrder,
  updateOrderStatus,
} from '../../lib/orders';

const cancelReasons = [
  'Out of stock at the store',
  'Delivery area temporarily unavailable',
  'Customer requested cancellation',
  'Unable to reach the customer',
  'Store closing early today',
];

const suggestEta = () =>
  new Date(Date.now() + 20 * 60000).toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

export default function AdminOrderDetail() {
  const { id } = useParams();
  const [tick, setTick] = useState(0);
  const orders = useOrders();
  const order = useMemo(
    () =>
      orders.find(
        (item) =>
          item.id.toUpperCase() === String(id || '').trim().toUpperCase(),
      ) || null,
    [orders, id, tick],
  );

  if (!order) {
    return (
      <EmptyState
        icon="search"
        title="Order not found"
        text="This order may have been placed on another device or browser."
        actionLabel="Back to orders"
        actionTo="/admin/orders"
      />
    );
  }

  return (
    <OrderAdminView
      key={`${order.id}-${order.updatedAt}`}
      order={order}
      onChanged={() => setTick((value) => value + 1)}
    />
  );
}

function OrderAdminView({ order, onChanged }) {
  const { notify } = useToast();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [dispatchOpen, setDispatchOpen] = useState(order.status === 'Packed');
  const [trackingEdit, setTrackingEdit] = useState(false);
  const [emailSending, setEmailSending] = useState(false);
  const [tracking, setTracking] = useState({
    partner: order.tracking?.partner || DELIVERY_PARTNERS[0],
    trackingId: order.tracking?.trackingId || '',
    eta: order.tracking?.eta || suggestEta(),
    riderPhone: order.tracking?.riderPhone || '',
    note: order.tracking?.note || '',
  });

  const itemCount = order.items.reduce((sum, item) => sum + item.qty, 0);
  const tax =
    order.tax && Array.isArray(order.tax.byRate)
      ? order.tax
      : computeTaxBreakdown(order.items, order.address?.state || '');
  const taxLines = Array.isArray(tax.lines) ? tax.lines : [];

  const shareMessage = buildTrackingMessage(order);

  const advance = (status, options = {}, silent = false) => {
    try {
      const updated = updateOrderStatus(order.id, status, options);
      if (!silent) notify(`Order ${order.id} moved to “${status}”.`);
      onChanged();
      return updated;
    } catch (err) {
      notify(err.message, 'error');
      return null;
    }
  };

  const dispatch = (event) => {
    event.preventDefault();
    if (!tracking.partner.trim()) {
      notify('Choose a delivery partner.', 'error');
      return;
    }
    if (!tracking.trackingId.trim()) {
      notify('Add a tracking ID to share with the customer.', 'error');
      return;
    }
    if (!tracking.eta.trim()) {
      notify('Add an expected delivery time.', 'error');
      return;
    }
    const updated = advance(
      'Out for delivery',
      {
        tracking: {
          partner: tracking.partner.trim(),
          trackingId: tracking.trackingId.trim(),
          eta: tracking.eta.trim(),
          riderPhone: tracking.riderPhone.trim(),
          note: tracking.note.trim(),
        },
        note: `Out for delivery with ${tracking.partner.trim()}. Tracking ID ${tracking.trackingId.trim()}. Expected by ${tracking.eta.trim()}.`,
      },
      true,
    );
    if (!updated) return;
    notify(`Order ${updated.id} dispatched.`);
    if (updated.customer.email) {
      void emailCustomerTracking(updated, 'tracking').then((result) => {
        notify(
          result.ok
            ? `Tracking details emailed to ${updated.customer.email}.`
            : `Tracking saved, but email could not be sent: ${result.message}`,
          result.ok ? 'success' : 'error',
        );
      });
    } else {
      notify('Customer has no email — share tracking by WhatsApp or SMS.');
    }
  };

  const updateTracking = (event) => {
    event.preventDefault();
    try {
      updateOrderStatus(order.id, order.status, {
        tracking: {
          partner: tracking.partner.trim(),
          trackingId: tracking.trackingId.trim(),
          eta: tracking.eta.trim(),
          riderPhone: tracking.riderPhone.trim(),
          note: tracking.note.trim(),
        },
        note: 'Delivery tracking details updated.',
      });
      setTrackingEdit(false);
      notify('Tracking details updated for the customer.');
      onChanged();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleCancel = () => {
    if (!reason.trim()) {
      notify('Please add a reason before cancelling.', 'error');
      return;
    }
    try {
      const cancelled = cancelOrder(order.id, reason.trim(), 'Admin');
      setCancelOpen(false);
      notify(`Order ${order.id} cancelled.`);
      onChanged();
      if (cancelled.customer?.email) {
        void emailCustomerTracking(cancelled, 'cancelled').then((result) => {
          notify(
            result.ok
              ? `Cancellation emailed to ${cancelled.customer.email}.`
              : `Cancelled, but the email failed: ${result.message}`,
            result.ok ? 'success' : 'error',
          );
        });
      }
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const copyTracking = async () => {
    try {
      await navigator.clipboard.writeText(shareMessage);
      notify('Tracking message copied. Paste it into WhatsApp or SMS.');
    } catch {
      notify('Could not access the clipboard on this browser.', 'error');
    }
  };

  const sendTrackingEmail = async () => {
    setEmailSending(true);
    const result = await emailCustomerTracking(order, 'tracking');
    setEmailSending(false);
    notify(
      result.ok
        ? `Tracking email sent to ${order.customer.email}.`
        : result.message || 'Could not send the tracking email.',
      result.ok ? 'success' : 'error',
    );
  };

  const waLink = whatsappLink(order, shareMessage);
  const smsHref = smsLink(order, shareMessage);
  const mailLink = mailtoLink(order, undefined, shareMessage);

  return (
    <div className="admin-page">
      <div className="admin-page__top admin-order-top">
        <div>
          <Link to="/admin/orders" className="text-link">
            <Icon name="back" size={14} /> All orders
          </Link>
          <div className="admin-order-title">
            <h2 className="mono">{order.id}</h2>
            <StatusChip status={order.status} />
          </div>
          <p className="muted small">
            Placed {formatDate(order.createdAt)} · {itemCount} items ·{' '}
            {formatPayment(order.payment)}
          </p>
        </div>
        <div className="admin-page__actions">
          <button
            type="button"
            className="btn btn--outline btn--sm"
            onClick={() => {
              const result = printInvoice(order);
              if (result?.method === 'download') {
                notify('Invoice downloaded. Open the file to print or save as PDF.');
              } else if (!result?.ok) {
                notify('Could not open the invoice. Please try again.', 'error');
              }
            }}
          >
            <Icon name="print" size={15} /> Print GST invoice
          </button>
        </div>
      </div>

      <div className="admin-order-layout">
        <div className="admin-order-main">
          <section className="admin-panel">
            <div className="admin-panel__head">
              <div>
                <h2>Customer &amp; delivery</h2>
                <p className="muted small">
                  {order.userId ? 'Registered account' : 'Guest checkout'}
                </p>
              </div>
              <div className="contact-actions">
                <a href={`tel:${order.customer.phone}`} className="btn btn--ghost btn--xs">
                  <Icon name="phone" size={13} /> Call
                </a>
                <a href={waLink} target="_blank" rel="noreferrer" className="btn btn--ghost btn--xs">
                  <Icon name="whatsapp" size={13} /> WhatsApp
                </a>
                {mailLink && (
                  <a href={mailLink} className="btn btn--ghost btn--xs">
                    <Icon name="mail" size={13} /> Email
                  </a>
                )}
              </div>
            </div>

            <div className="admin-info-grid">
              <div>
                <span className="admin-label">Customer</span>
                <strong>{order.customer.name}</strong>
                <p>{order.customer.phone}</p>
                <p className="muted">{order.customer.email || 'No email provided'}</p>
              </div>
              <div>
                <span className="admin-label">
                  {order.fulfillment === 'Pickup' || order.pickupStore
                    ? 'Pickup store & exact customer location'
                    : 'Delivery address & exact location'}
                </span>
                {order.pickupStore?.name && (
                  <strong>{order.pickupStore.name}</strong>
                )}
                <address className="address-display address-display--compact">
                  <span>{order.address.line1}</span>
                  {order.address.line2 && <span>{order.address.line2}</span>}
                  {order.address.landmark && (
                    <span>{landmarkText(order.address.landmark)}</span>
                  )}
                  <span>
                    {order.address.area}, {order.address.city} — {order.address.pincode}
                  </span>
                </address>
                {order.deliveryLocation?.mapsUrl ? (
                  <div className="order-location">
                    <a
                      className="btn btn--sm btn--outline"
                      href={order.deliveryLocation.mapsUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Icon name="pin" size={13} /> Open exact location on map
                    </a>
                    <p className="note">
                      {locationSourceLabel(order.deliveryLocation)} · Coordinates:{' '}
                      {Number(order.deliveryLocation.lat).toFixed(6)},{' '}
                      {Number(order.deliveryLocation.lng).toFixed(6)}
                      {order.deliveryLocation.accuracy
                        ? ` (±${Math.round(order.deliveryLocation.accuracy)} m)`
                        : ''}
                    </p>
                  </div>
                ) : (
                  <p className="muted small">Exact location not shared by customer.</p>
                )}
              </div>
              <div>
                <span className="admin-label">Payment</span>
                <strong>{formatPayment(order.payment)}</strong>
                <p>
                  {formatMoney(order.totals.total)}{' '}
                  {order.paymentStatus === 'Paid' || /prepaid/i.test(formatPayment(order.payment))
                    ? 'paid upfront'
                    : 'to collect'}
                </p>
                {order.paymentRef && (
                  <p className="muted small mono">UTR / Ref: {order.paymentRef}</p>
                )}
                <span className="tag tag--green">
                  {order.paymentStatus === 'Paid' || /prepaid/i.test(formatPayment(order.payment))
                    ? 'Paid (UPI)'
                    : 'Pay on delivery / pickup'}
                </span>
              </div>
            </div>

            {order.orderNote && (
              <div className="order-note">
                <strong>Customer note:</strong> {order.orderNote}
              </div>
            )}
          </section>

          <section className="admin-panel">
            <div className="admin-panel__head">
              <div>
                <h2>Items</h2>
                <p className="muted small">{itemCount} units in this order</p>
              </div>
            </div>

            <div className="table-wrap">
              <table className="data-table data-table--items">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>HSN / SAC</th>
                    <th>GST slab</th>
                    <th>Unit price</th>
                    <th>Qty</th>
                    <th>GST amount</th>
                    <th>Line total</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item, index) => {
                    const lineTax = taxLines[index] || {};
                    return (
                      <tr key={`${item.id}-${item.size}`}>
                        <td>
                          <span className="order-thumbs order-thumbs--single">
                            <span aria-hidden="true">{item.emoji}</span>
                          </span>
                          <span>
                            <strong>{item.name}</strong>
                            <small className="muted">
                              {item.size ? `Size ${item.size}` : item.unit}
                            </small>
                          </span>
                        </td>
                        <td className="muted small">{lineTax.hsn || item.hsn || '—'}</td>
                        <td>{Number(lineTax.rate ?? item.gstRate ?? 0)}%</td>
                        <td>{formatMoney(item.price)}</td>
                        <td>× {item.qty}</td>
                        <td>{formatMoney(lineTax.taxAmount ?? 0)}</td>
                        <td>
                          <strong>{formatMoney(item.price * item.qty)}</strong>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <dl className="receipt-totals receipt-totals--admin">
              <div>
                <dt>Subtotal</dt>
                <dd>{formatMoney(order.totals.subtotal)}</dd>
              </div>
              {order.totals.couponDiscount > 0 && (
                <div>
                  <dt>Coupon {order.totals.coupon?.code}</dt>
                  <dd>− {formatMoney(order.totals.couponDiscount)}</dd>
                </div>
              )}
              <div>
                <dt>Taxable value (before GST)</dt>
                <dd>{formatMoney(tax.taxableValue)}</dd>
              </div>
              <div>
                <dt>CGST</dt>
                <dd>{formatMoney(tax.cgst)}</dd>
              </div>
              <div>
                <dt>SGST</dt>
                <dd>{formatMoney(tax.sgst)}</dd>
              </div>
              {tax.igst > 0 && (
                <div>
                  <dt>IGST</dt>
                  <dd>{formatMoney(tax.igst)}</dd>
                </div>
              )}
              <div>
                <dt>Total GST paid (included)</dt>
                <dd>{formatMoney(tax.totalGst)}</dd>
              </div>
              <div>
                <dt>Delivery fee</dt>
                <dd>
                  {order.totals.deliveryFee === 0
                    ? 'FREE'
                    : formatMoney(order.totals.deliveryFee)}
                </dd>
              </div>
              <div className="receipt-totals__grand">
                <dt>Total collectable</dt>
                <dd>{formatMoney(order.totals.total)}</dd>
              </div>
            </dl>
          </section>

          <section className="admin-panel">
            <div className="admin-panel__head">
              <h2>Timeline</h2>
              <span className="muted small">Visible to the customer</span>
            </div>
            <OrderTimeline order={order} />
          </section>
        </div>

        <aside className="admin-order-aside">
          <section className="admin-panel admin-panel--actions">
            <div className="admin-panel__head">
              <h2>Next action</h2>
            </div>

            {order.status === 'Placed' && (
              <>
                <p className="muted small">
                  Accepting confirms the order to the customer and starts the packing
                  clock.
                </p>
                <button
                  type="button"
                  className="btn btn--primary btn--block"
                  onClick={() =>
                    advance('Accepted', {
                      note: 'Store accepted your order. Our team is packing it now.',
                    })
                  }
                >
                  <Icon name="check" size={16} /> Accept order
                </button>
              </>
            )}

            {order.status === 'Accepted' && (
              <>
                <p className="muted small">
                  Pack the items, check the address and mark the order ready for a rider.
                </p>
                <button
                  type="button"
                  className="btn btn--primary btn--block"
                  onClick={() =>
                    advance('Packed', {
                      note: 'Your order is packed and waiting for a delivery partner.',
                    })
                  }
                >
                  <Icon name="package" size={16} /> Mark packed
                </button>
              </>
            )}

            {order.status === 'Packed' && (
              <>
                {!dispatchOpen ? (
                  <button
                    type="button"
                    className="btn btn--primary btn--block"
                    onClick={() => setDispatchOpen(true)}
                  >
                    <Icon name="truck" size={16} /> Assign rider &amp; dispatch
                  </button>
                ) : (
                  <form className="dispatch-form" onSubmit={dispatch}>
                    <h3>Dispatch details</h3>
                    <label className="field field--compact">
                      <span>Delivery partner</span>
                      <select
                        value={tracking.partner}
                        onChange={(event) =>
                          setTracking((current) => ({ ...current, partner: event.target.value }))
                        }
                      >
                        {DELIVERY_PARTNERS.map((partner) => (
                          <option key={partner}>{partner}</option>
                        ))}
                      </select>
                    </label>
                    <label className="field field--compact">
                      <span>Tracking ID</span>
                      <div className="input-with-button">
                        <input
                          type="text"
                          value={tracking.trackingId}
                          onChange={(event) =>
                            setTracking((current) => ({
                              ...current,
                              trackingId: event.target.value,
                            }))
                          }
                          placeholder="e.g. TRK8F2K91"
                        />
                        <button
                          type="button"
                          className="btn btn--ghost btn--xs"
                          onClick={() =>
                            setTracking((current) => ({
                              ...current,
                              trackingId: makeId('TRK', 8),
                            }))
                          }
                        >
                          Generate
                        </button>
                      </div>
                    </label>
                    <label className="field field--compact">
                      <span>Expected by</span>
                      <input
                        type="text"
                        value={tracking.eta}
                        onChange={(event) =>
                          setTracking((current) => ({ ...current, eta: event.target.value }))
                        }
                        placeholder="e.g. 7:45 PM"
                      />
                    </label>
                    <label className="field field--compact">
                      <span>Rider phone (optional)</span>
                      <input
                        type="tel"
                        value={tracking.riderPhone}
                        onChange={(event) =>
                          setTracking((current) => ({
                            ...current,
                            riderPhone: event.target.value,
                          }))
                        }
                        placeholder="78956 78378"
                      />
                    </label>
                    <label className="field field--compact">
                      <span>Note for customer (optional)</span>
                      <input
                        type="text"
                        value={tracking.note}
                        onChange={(event) =>
                          setTracking((current) => ({ ...current, note: event.target.value }))
                        }
                        placeholder="Rider is 5 minutes away"
                      />
                    </label>
                    <button type="submit" className="btn btn--primary btn--block">
                      <Icon name="truck" size={16} /> Start delivery
                    </button>
                  </form>
                )}
              </>
            )}

            {order.status === 'Out for delivery' && (
              <>
                <div className="tracking-summary">
                  <p>
                    <span className="admin-label">Partner</span>
                    {order.tracking?.partner || '—'}
                  </p>
                  <p>
                    <span className="admin-label">Tracking ID</span>
                    <span className="mono">{order.tracking?.trackingId || '—'}</span>
                  </p>
                  <p>
                    <span className="admin-label">Expected by</span>
                    {order.tracking?.eta || '—'}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn--primary btn--block"
                  onClick={() =>
                    advance('Delivered', {
                      note: 'Order delivered. Thank you for shopping local!',
                    })
                  }
                >
                  <Icon name="check" size={16} /> Mark delivered
                </button>
                {!trackingEdit ? (
                  <button
                    type="button"
                    className="btn btn--ghost btn--block btn--sm"
                    onClick={() => setTrackingEdit(true)}
                  >
                    Update tracking details
                  </button>
                ) : (
                  <form className="dispatch-form" onSubmit={updateTracking}>
                    <h3>Update tracking</h3>
                    <label className="field field--compact">
                      <span>Partner</span>
                      <select
                        value={tracking.partner}
                        onChange={(event) =>
                          setTracking((current) => ({ ...current, partner: event.target.value }))
                        }
                      >
                        {DELIVERY_PARTNERS.map((partner) => (
                          <option key={partner}>{partner}</option>
                        ))}
                      </select>
                    </label>
                    <label className="field field--compact">
                      <span>Tracking ID</span>
                      <input
                        type="text"
                        value={tracking.trackingId}
                        onChange={(event) =>
                          setTracking((current) => ({ ...current, trackingId: event.target.value }))
                        }
                      />
                    </label>
                    <label className="field field--compact">
                      <span>Expected by</span>
                      <input
                        type="text"
                        value={tracking.eta}
                        onChange={(event) =>
                          setTracking((current) => ({ ...current, eta: event.target.value }))
                        }
                      />
                    </label>
                    <label className="field field--compact">
                      <span>Rider phone</span>
                      <input
                        type="tel"
                        value={tracking.riderPhone}
                        onChange={(event) =>
                          setTracking((current) => ({ ...current, riderPhone: event.target.value }))
                        }
                      />
                    </label>
                    <label className="field field--compact">
                      <span>Note</span>
                      <input
                        type="text"
                        value={tracking.note}
                        onChange={(event) =>
                          setTracking((current) => ({ ...current, note: event.target.value }))
                        }
                      />
                    </label>
                    <div className="form-row form-row--buttons">
                      <button type="submit" className="btn btn--primary btn--sm">
                        Save tracking
                      </button>
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        onClick={() => setTrackingEdit(false)}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </>
            )}

            {order.status === 'Delivered' && (
              <div className="admin-status-note admin-status-note--success">
                <Icon name="check" size={20} />
                <div>
                  <strong>Delivered</strong>
                  <p>This order is complete. Payment should be collected.</p>
                </div>
              </div>
            )}

            {order.status === 'Cancelled' && (
              <div className="admin-status-note admin-status-note--danger">
                <Icon name="close" size={20} />
                <div>
                  <strong>Order cancelled</strong>
                  <p>{order.cancelReason}</p>
                </div>
              </div>
            )}

            {CANCELLABLE.includes(order.status) && !cancelOpen && (
              <button
                type="button"
                className="btn btn--danger-ghost btn--block"
                onClick={() => setCancelOpen(true)}
              >
                Cancel this order
              </button>
            )}

            {cancelOpen && (
              <div className="cancel-box">
                <h3>Cancel order</h3>
                <p className="muted small">
                  The customer sees this reason on their tracking page.
                </p>
                <label className="field field--compact">
                  <span>Reason</span>
                  <textarea
                    rows={2}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    placeholder="Tell the customer why…"
                  />
                </label>
                <div className="quick-reasons">
                  {cancelReasons.map((option) => (
                    <button key={option} type="button" onClick={() => setReason(option)}>
                      {option}
                    </button>
                  ))}
                </div>
                <div className="form-row form-row--buttons">
                  <button type="button" className="btn btn--danger btn--sm" onClick={handleCancel}>
                    Confirm cancellation
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() => setCancelOpen(false)}
                  >
                    Keep order
                  </button>
                </div>
              </div>
            )}
          </section>

          <section className="admin-panel">
            <div className="admin-panel__head">
              <h2>Share tracking</h2>
            </div>
            <p className="muted small">
              Send the customer their rider and tracking details.
            </p>
            <div className="share-grid">
              <a
                href={waLink}
                target="_blank"
                rel="noreferrer"
                className="share-btn share-btn--wa"
              >
                <Icon name="whatsapp" size={18} />
                <span>
                  <strong>WhatsApp</strong>
                  <small>{order.customer.phone}</small>
                </span>
              </a>
              <a href={smsHref} className="share-btn">
                <Icon name="phone" size={18} />
                <span>
                  <strong>SMS message</strong>
                  <small>{order.customer.phone}</small>
                </span>
              </a>
              {order.customer.email ? (
                <button
                  type="button"
                  className="share-btn"
                  onClick={sendTrackingEmail}
                  disabled={emailSending}
                >
                  <Icon name="mail" size={18} />
                  <span>
                    <strong>{emailSending ? 'Sending email…' : 'Email tracking'}</strong>
                    <small>{order.customer.email}</small>
                  </span>
                </button>
              ) : (
                <span className="share-btn share-btn--disabled">
                  <Icon name="mail" size={18} />
                  <span>
                    <strong>Email tracking</strong>
                    <small>Not provided</small>
                  </span>
                </span>
              )}
            </div>
            {mailLink && (
              <a
                href={mailLink}
                className="btn btn--ghost btn--block btn--sm"
                style={{ marginBottom: 8 }}
              >
                <Icon name="mail" size={14} /> Open in email app
              </a>
            )}
            <button type="button" className="btn btn--outline btn--block btn--sm" onClick={copyTracking}>
              <Icon name="edit" size={14} /> Copy tracking message
            </button>
            <p className="fineprint">
              Customer tracking page: <span className="mono">/track?order={order.id}</span>
            </p>
          </section>

          <section className="admin-panel">
            <div className="admin-panel__head">
              <h2>Order facts</h2>
            </div>
            <dl className="facts-list">
              <div>
                <dt>Created</dt>
                <dd>{formatDate(order.createdAt)}</dd>
              </div>
              <div>
                <dt>Last update</dt>
                <dd>{formatDate(order.updatedAt)}</dd>
              </div>
              <div>
                <dt>Checkout</dt>
                <dd>{order.userId ? 'Registered account' : 'Guest'}</dd>
              </div>
              <div>
                <dt>Coupon</dt>
                <dd>{order.totals.coupon?.code || 'None'}</dd>
              </div>
              <div>
                <dt>Savings</dt>
                <dd>{formatMoney(order.totals.savings)}</dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>

    </div>
  );
}
