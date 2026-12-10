import { Link } from 'react-router-dom';
import Icon from './Icons';

export default function EmptyState({
  icon = 'cart',
  title,
  text,
  actionLabel,
  actionTo,
  onAction,
}) {
  return (
    <div className="empty-state">
      <span className="empty-state__icon" aria-hidden="true">
        <Icon name={icon} size={30} />
      </span>
      <h2>{title}</h2>
      {text && <p className="muted">{text}</p>}
      {actionLabel &&
        (actionTo ? (
          <Link to={actionTo} className="btn btn--primary">
            {actionLabel}
          </Link>
        ) : (
          <button type="button" className="btn btn--primary" onClick={onAction}>
            {actionLabel}
          </button>
        ))}
    </div>
  );
}
