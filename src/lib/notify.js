import { store } from '../data/store';
import { formatDate, formatMoney, landmarkText, makeId } from './format';
import { readJSON, writeJSON } from './storage';

export const STORE_ALERT_EMAIL = 'SHOPSHRAVASTI@GMAIL.COM';
export const CUSTOMER_EMAIL_NOTE =
  'New-order confirmations are sent from shopshravasti@gmail.com through Google Apps Script. Later tracking emails may use FormSubmit unless EmailJS keys are set.';

const LOG_KEY = 'notifications_v1';
const MAX_LOG = 100;

const env = (key) => {
  try {
    return import.meta.env?.[key] || '';
  } catch {
    return '';
  }
};

const emailjsConfig = () => ({
  serviceId: env('VITE_EMAILJS_SERVICE_ID'),
  templateId: env('VITE_EMAILJS_TEMPLATE_ID'),
  publicKey: env('VITE_EMAILJS_PUBLIC_KEY'),
});

export const emailjsConfigured = () => {
  const { serviceId, templateId, publicKey } = emailjsConfig();
  return Boolean(serviceId && templateId && publicKey);
};

const digits = (phone) => String(phone || '').replace(/\D/g, '').slice(-10);

export function trackingUrl(order) {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://shop-shravasti.web.app';
  return `${origin}/track?order=${encodeURIComponent(order.id)}`;
}

export function addressText(order) {
  const address = order.address || {};
  return [
    address.line1,
    address.line2,
    address.landmark ? landmarkText(address.landmark) : '',
    `${address.area || ''}, ${address.city || 'Shravasti'} — ${address.pincode || ''}`,
  ]
    .filter(Boolean)
    .join(', ');
}

export function orderItemsText(order) {
  return order.items
    .map(
      (item) =>
        `• ${item.name}${item.size ? ` (${item.size})` : ''} × ${item.qty} — ${formatMoney(
          item.price * item.qty,
        )}`,
    )
    .join('\n');
}

export function buildOrderEmail(order) {
  const lines = [
    `New order ${order.id} on Shop Shravasti`,
    '',
    `Customer: ${order.customer.name}`,
    `Phone: ${order.customer.phone}`,
    `Email: ${order.customer.email || '—'}`,
    `Delivery address: ${addressText(order)}`,
    `Payment: ${order.payment}`,
    `Order total: ${formatMoney(order.totals.total)}`,
    '',
    'Items ordered',
    orderItemsText(order),
    '',
    `Placed: ${formatDate(order.createdAt)}`,
    `Tracking page: ${trackingUrl(order)}`,
  ];

  if (order.orderNote) lines.push(`Customer note: ${order.orderNote}`);
  lines.push('', 'Open the Seller Panel to accept, cancel or dispatch this order.');

  return lines.join('\n');
}

export function buildTrackingMessage(order) {
  const lines = [
    `Namaste ${order.customer.name},`,
    '',
    `Your Shop Shravasti order ${order.id} is now “${order.status}”.`,
  ];

  if (order.status === 'Cancelled') {
    lines.push(
      '',
      `Reason: ${order.cancelReason || 'Cancelled by the store.'}`,
      'Any payment already collected is refunded to the original method.',
    );
  } else if (order.tracking) {
    lines.push(
      '',
      `Delivery partner: ${order.tracking.partner || 'Store rider'}`,
      `Tracking ID: ${order.tracking.trackingId || '—'}`,
      `Expected by: ${order.tracking.eta || '—'}`,
    );
    if (order.tracking.riderPhone) {
      lines.push(`Rider contact: ${order.tracking.riderPhone}`);
    }
    if (order.tracking.note) {
      lines.push(`Update: ${order.tracking.note}`);
    }
  } else {
    lines.push('', 'We will share the rider and tracking ID as soon as it is dispatched.');
  }

  if (order.status === 'Cancelled') {
    lines.push('', `Amount: ${formatMoney(order.totals.total)} (${order.payment})`);
  }

  lines.push(
    '',
    `Amount: ${formatMoney(order.totals.total)} (${order.payment})`,
    `Track live: ${trackingUrl(order)}`,
    '',
    'Thank you for shopping local!',
    `— ${store.name}, ${store.phone}`,
  );

  return lines.join('\n');
}

function appendLog(entry) {
  const log = readJSON(LOG_KEY, []);
  const next = [
    {
      id: makeId('NTF', 6),
      at: new Date().toISOString(),
      ...entry,
    },
    ...(Array.isArray(log) ? log : []),
  ].slice(0, MAX_LOG);
  writeJSON(LOG_KEY, next);
  return next[0];
}

export function readNotificationLog() {
  const log = readJSON(LOG_KEY, []);
  return Array.isArray(log) ? log : [];
}

// FormSubmit can take up to a minute on a cold request, so allow it to finish
// instead of aborting a send that is still in flight.
const REQUEST_TIMEOUT_MS = 60000;

function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  return fetch(url, { ...options, signal: controller.signal }).finally(() =>
    clearTimeout(timer),
  );
}

async function postFormSubmit(to, subject, message, extra = {}) {
  try {
    const response = await fetchWithTimeout(
      `https://formsubmit.co/ajax/${encodeURIComponent(to)}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          _subject: subject,
          _template: 'table',
          _captcha: 'false',
          name: store.name,
          message,
          ...extra,
        }),
      },
    );
    const data = await response.json().catch(() => null);
    const success =
      response.ok &&
      String(data?.success ?? data?.ok ?? 'true').toLowerCase() !== 'false';
    return {
      ok: success,
      message:
        data?.message ||
        (success
          ? 'Email accepted by the mail service.'
          : `Mail service rejected the message (HTTP ${response.status}).`),
      data,
    };
  } catch (error) {
    return {
      ok: false,
      message: error?.message || 'Could not reach the mail service.',
    };
  }
}

async function postEmailJS(order, subject, message, kind) {
  const { serviceId, templateId, publicKey } = emailjsConfig();
  if (!serviceId || !templateId || !publicKey) return null;

  try {
    const response = await fetchWithTimeout('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: serviceId,
        template_id: templateId,
        user_id: publicKey,
        template_params: {
          to_email: order.customer.email,
          to_name: order.customer.name,
          subject,
          message,
          order_id: order.id,
          customer_name: order.customer.name,
          customer_phone: order.customer.phone,
          tracking_url: trackingUrl(order),
          store_name: store.name,
          store_phone: store.phone,
          kind,
        },
      }),
    });
    return {
      ok: response.ok,
      message: response.ok
        ? 'Email sent through EmailJS.'
        : `EmailJS rejected the message (HTTP ${response.status}).`,
    };
  } catch (error) {
    return {
      ok: false,
      message: error?.message || 'Could not reach EmailJS.',
    };
  }
}

export async function notifyStoreOfNewOrder(order) {
  const subject = `🛒 New order ${order.id} — ${formatMoney(order.totals.total)}`;
  const result = await postFormSubmit(
    STORE_ALERT_EMAIL,
    subject,
    buildOrderEmail(order),
    {
      _replyto: order.customer.email || '',
      order_id: order.id,
      customer_name: order.customer.name,
      customer_phone: order.customer.phone,
      order_total: formatMoney(order.totals.total),
      tracking_url: trackingUrl(order),
    },
  );

  appendLog({
    type: 'store-order',
    orderId: order.id,
    to: STORE_ALERT_EMAIL,
    status: result.ok ? 'sent' : 'failed',
    detail: result.message,
  });

  return result;
}

export async function emailCustomerTracking(order, kind = 'tracking') {
  if (!order.customer?.email) {
    appendLog({
      type: `customer-${kind}`,
      orderId: order.id,
      to: '—',
      status: 'skipped',
      detail: 'Customer did not provide an email address.',
    });
    return { ok: false, message: 'Customer did not provide an email address.' };
  }

  const subject =
    kind === 'tracking'
      ? `Shop Shravasti order ${order.id} — ${order.status}`
      : `Shop Shravasti order ${order.id} update`;
  const message = buildTrackingMessage(order);

  const viaEmailJS = await postEmailJS(order, subject, message, kind);
  if (viaEmailJS) {
    appendLog({
      type: `customer-${kind}`,
      orderId: order.id,
      to: order.customer.email,
      status: viaEmailJS.ok ? 'sent' : 'failed',
      detail: viaEmailJS.message,
    });
    return viaEmailJS;
  }

  // FormSubmit only allows a form owner to activate an address, so send the
  // customer update through the store's (already activated) form with the
  // customer in CC. This avoids per-customer activation.
  const result = await postFormSubmit(
    STORE_ALERT_EMAIL,
    subject,
    message,
    {
      _cc: order.customer.email,
      _replyto: order.customer.email,
      order_id: order.id,
      customer_name: order.customer.name,
      customer_email: order.customer.email,
      tracking_url: trackingUrl(order),
    },
  );

  appendLog({
    type: `customer-${kind}`,
    orderId: order.id,
    to: order.customer.email,
    status: result.ok ? 'sent' : 'failed',
    detail: `${result.message} (sent via the store form with the customer in CC)`,
  });

  return result;
}

export function whatsappLink(order, message = buildTrackingMessage(order)) {
  return `https://wa.me/91${digits(order.customer.phone)}?text=${encodeURIComponent(
    message,
  )}`;
}

export function smsLink(order, message = buildTrackingMessage(order)) {
  return `sms:+91${digits(order.customer.phone)}?body=${encodeURIComponent(message)}`;
}

export function mailtoLink(
  order,
  subject = `Shop Shravasti order ${order.id} — ${order.status}`,
  message = buildTrackingMessage(order),
) {
  if (!order.customer?.email) return '';
  return `mailto:${order.customer.email}?subject=${encodeURIComponent(
    subject,
  )}&body=${encodeURIComponent(message)}`;
}
