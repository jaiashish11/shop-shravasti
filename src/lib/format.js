const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export const formatMoney = (value) => inr.format(Number(value) || 0);

/** Orders created by older apps may store payment as { mode: '...' } instead of a string. */
export const formatPayment = (payment) => {
  if (typeof payment === 'string') return payment.trim() || 'Cash on Delivery';
  if (payment && typeof payment === 'object') {
    return String(payment.mode || payment.method || payment.label || 'Cash on Delivery').trim();
  }
  return 'Cash on Delivery';
};

export const formatNumber = (value) =>
  new Intl.NumberFormat('en-IN').format(Number(value) || 0);

export const landmarkText = (value) => {
  const text = String(value || '').trim();
  if (!text) return '';
  return /^(near|opposite|behind|beside|next to|in front of|adjacent to)\b/i.test(text)
    ? text
    : `Near ${text}`;
};

export const discountPercent = (price, mrp) => {
  if (!mrp || mrp <= price) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
};

export const formatDate = (iso) => {
  if (!iso) return '—';
  const date = new Date(iso);
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
};

export const formatShortDate = (iso) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
};

export const timeAgo = (iso) => {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days > 1 ? 's' : ''} ago`;
};

export const initials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || 'SS';

export const makeId = (prefix = '', length = 6) => {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  const code = Array.from(bytes)
    .map((b) => alphabet[b % alphabet.length])
    .join('');
  return prefix ? `${prefix}${code}` : code;
};

export const isValidEmail = (value) =>
  /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(String(value || '').trim());

export const isValidPhone = (value) => {
  const digits = String(value || '').replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
  return /^[6-9]\d{9}$/.test(digits);
};

export const normalizePhone = (value) =>
  String(value || '').replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '').slice(-10);

export const normalizeEmail = (value) => String(value || '').trim().toLowerCase();

export const detectIdentifierType = (value) => {
  const v = String(value || '').trim();
  if (!v) return null;
  if (v.includes('@')) return isValidEmail(v) ? 'email' : null;
  return isValidPhone(v) ? 'mobile' : null;
};

export const normalizeIdentifier = (value) => {
  const type = detectIdentifierType(value);
  if (type === 'email') return normalizeEmail(value);
  if (type === 'mobile') return normalizePhone(value);
  return String(value || '').trim().toLowerCase();
};

export function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
