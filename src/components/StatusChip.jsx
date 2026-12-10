import { STATUS_META } from '../lib/orders';

export default function StatusChip({ status, size = 'md' }) {
  const meta = STATUS_META[status] || { label: status, tone: 'info' };
  return (
    <span className={`status-chip status-chip--${meta.tone} status-chip--${size}`}>
      <span className="status-chip__dot" aria-hidden="true" />
      {meta.label}
    </span>
  );
}
