import { Link } from 'react-router-dom';
import { STATUS_FLOW, STATUS_META } from '../lib/orders';
import { formatDate } from '../lib/format';
import Icon from './Icons';

export default function OrderTimeline({ order }) {
  if (!order) return null;

  if (order.status === 'Cancelled') {
    const placed = order.timeline.find((entry) => entry.status === 'Placed');
    const cancelled = order.timeline.find((entry) => entry.status === 'Cancelled');
    return (
      <div className="timeline-cancelled">
        <div className="timeline-cancelled__row">
          <span className="timeline-dot timeline-dot--done">
            <Icon name="check" size={12} />
          </span>
          <div>
            <strong>Order placed</strong>
            <p className="muted small">{formatDate(placed?.at || order.createdAt)}</p>
          </div>
        </div>
        <div className="timeline-cancelled__row">
          <span className="timeline-dot timeline-dot--cancelled">
            <Icon name="close" size={12} />
          </span>
          <div>
            <strong>Order cancelled</strong>
            <p className="muted small">{cancelled?.note || order.cancelReason}</p>
            <p className="muted small">{formatDate(cancelled?.at)}</p>
          </div>
        </div>
      </div>
    );
  }

  const currentIndex = STATUS_FLOW.indexOf(order.status);
  const entryFor = (status) =>
    [...order.timeline].reverse().find((entry) => entry.status === status);

  return (
    <ol className="timeline" aria-label="Order progress">
      {STATUS_FLOW.map((status, index) => {
        const entry = entryFor(status);
        const state =
          index < currentIndex || order.status === 'Delivered'
            ? 'done'
            : index === currentIndex
              ? 'active'
              : 'todo';
        return (
          <li key={status} className={`timeline__step timeline__step--${state}`}>
            <span className="timeline-dot" aria-hidden="true">
              {state === 'done' ? (
                <Icon name="check" size={12} />
              ) : (
                <span>{index + 1}</span>
              )}
            </span>
            <div className="timeline__copy">
              <strong>{STATUS_META[status]?.label || status}</strong>
              {entry ? (
                <p className="muted small">{formatDate(entry.at)}</p>
              ) : (
                <p className="muted small">
                  {status === 'Out for delivery' && order.tracking?.eta
                    ? `Expected by ${order.tracking.eta}`
                    : 'Pending'}
                </p>
              )}
              {entry?.note && state !== 'todo' && (
                <p className="timeline__note">{entry.note}</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function TrackingCard({ order }) {
  const tracking = order?.tracking;
  if (!tracking || (!tracking.partner && !tracking.trackingId && !tracking.eta)) {
    return (
      <div className="tracking-card tracking-card--empty">
        <span className="tracking-card__icon" aria-hidden="true">
          <Icon name="truck" size={22} />
        </span>
        <div>
          <strong>Delivery tracking</strong>
          <p className="muted small">
            {order?.status === 'Cancelled'
              ? 'This order was cancelled, so there is no delivery to track.'
              : 'Tracking details will appear here once the store dispatches your order.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="tracking-card">
      <div className="tracking-card__head">
        <span className="tracking-card__icon" aria-hidden="true">
          <Icon name="truck" size={22} />
        </span>
        <div>
          <strong>Delivery tracking</strong>
          <p className="muted small">Shared by Shop Shravasti</p>
        </div>
      </div>
      <dl className="tracking-grid">
        <div>
          <dt>Partner</dt>
          <dd>{tracking.partner || '—'}</dd>
        </div>
        <div>
          <dt>Tracking ID</dt>
          <dd className="mono">{tracking.trackingId || '—'}</dd>
        </div>
        <div>
          <dt>Expected by</dt>
          <dd>{tracking.eta || '—'}</dd>
        </div>
        <div>
          <dt>Rider contact</dt>
          <dd>{tracking.riderPhone || '—'}</dd>
        </div>
      </dl>
      {tracking.note && <p className="tracking-card__note">“{tracking.note}”</p>}
      <Link to={`/track?order=${order.id}`} className="text-link">
        Open public tracking page <Icon name="arrow" size={14} />
      </Link>
    </div>
  );
}
