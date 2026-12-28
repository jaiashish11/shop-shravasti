// Vite only replaces direct `import.meta.env.VITE_*` access.
const WEBAPP_URL = String(import.meta.env.VITE_SMS_WEBAPP_URL || '').trim();
const SHARED_KEY = String(import.meta.env.VITE_SMS_AUTOMATION_KEY || '').trim();
const STORE_URL = 'https://shop-shravasti.web.app';

export const smsAutomationConfigured = () => Boolean(WEBAPP_URL && SHARED_KEY);

async function post(payload) {
  if (!smsAutomationConfigured()) {
    return { ok: false, skipped: true, message: 'SMS automation is not configured.' };
  }

  const body = JSON.stringify({ ...payload, key: SHARED_KEY });
  const response = await fetch(WEBAPP_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body,
    redirect: 'follow',
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.ok) {
    const reason = data?.error || data?.reason || `HTTP ${response.status}`;
    throw new Error(reason);
  }
  return { ok: true, ...data };
}

function cleanPhone(value) {
  return String(value || '').replace(/\D/g, '');
}

export async function sendSignupSMS(user) {
  const phone =
    cleanPhone(user?.phone) ||
    (user?.identifierType === 'mobile' ? cleanPhone(user?.identifier) : '');
  if (phone.length < 10) {
    return { ok: false, skipped: true, message: 'No mobile number on account.' };
  }

  return post({
    type: 'signup_sms',
    phone,
    name: user?.name || 'Customer',
  });
}

export async function sendOrderSMS(order) {
  const phone = cleanPhone(order?.customer?.phone);
  if (phone.length < 10) {
    return { ok: false, skipped: true, message: 'No customer mobile number on order.' };
  }

  const items = (order.items || [])
    .map((item) => `${item.qty || 1}x ${item.name || ''}`.trim())
    .filter(Boolean)
    .join(', ')
    .slice(0, 80);
  const total = `Rs. ${Number(order?.totals?.total || 0).toLocaleString('en-IN')}`;
  const trackUrl =
    (typeof window !== 'undefined' ? window.location.origin : STORE_URL) +
    `/track?order=${encodeURIComponent(order.id)}`;

  return post({
    type: 'order_sms',
    phone,
    orderId: order.id,
    items,
    total,
    trackUrl,
  });
}


export async function sendPasswordResetSMS({ phone, code }) {
  const clean = cleanPhone(phone);
  if (clean.length < 10) {
    return { ok: false, skipped: true, message: 'No mobile number on account.' };
  }
  return post({
    type: 'reset_sms',
    phone: clean,
    code: String(code || ''),
  });
}
