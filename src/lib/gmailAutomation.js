// Vite only statically replaces direct `import.meta.env.VITE_*` access.
// Optional chaining here would leave the variables unreplaced in the built JS.
const WEBAPP_URL = String(import.meta.env.VITE_GMAIL_WEBAPP_URL || '').trim();
const SHARED_KEY = String(import.meta.env.VITE_GMAIL_AUTOMATION_KEY || '').trim();

export const gmailAutomationConfigured = () => Boolean(WEBAPP_URL && SHARED_KEY);

async function post(payload) {
  if (!gmailAutomationConfigured()) {
    return { ok: false, skipped: true, message: 'Gmail automation is not configured.' };
  }

  const body = JSON.stringify({ ...payload, key: SHARED_KEY });
  const response = await fetch(WEBAPP_URL, {
    method: 'POST',
    // text/plain avoids a CORS preflight for the Google Apps Script web app.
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

export async function sendSignupConfirmation(user) {
  const to = String(user?.email || '').trim();
  if (!to) return { ok: false, skipped: true, message: 'No email address on account.' };

  return post({
    type: 'signup_confirmation',
    to,
    name: user?.name || 'Customer',
    identifier: user?.identifier || to,
  });
}

function orderPayload(order) {
  const to = String(order?.customer?.email || '').trim();
  return {
    id: order.id,
    customerName: order.customer?.name || 'Customer',
    customerPhone: order.customer?.phone || '',
    customerEmail: to,
    placedAt: order.createdAt ? new Date(order.createdAt).toLocaleString('en-IN') : '',
    payment: order.payment || '',
    total: `Rs. ${Number(order?.totals?.total || 0).toLocaleString('en-IN')}`,
    address: [
      order?.address?.line1,
      order?.address?.line2,
      order?.address?.landmark ? `Near ${order.address.landmark}` : '',
      [order?.address?.area, order?.address?.city || 'Shravasti'].filter(Boolean).join(', '),
      order?.address?.pincode,
    ]
      .filter(Boolean)
      .join(', '),
    trackUrl:
      (typeof window !== 'undefined' ? window.location.origin : 'https://shop-shravasti.web.app') +
      `/track?order=${encodeURIComponent(order.id)}`,
    items: (order.items || []).map((item) => ({
      name: item.name,
      size: item.size || '',
      qty: item.qty,
      lineTotal: `Rs. ${Number((item.price || 0) * (item.qty || 1)).toLocaleString('en-IN')}`,
    })),
    note: order.orderNote || '',
  };
}

export async function sendOrderConfirmation(order) {
  const to = String(order?.customer?.email || '').trim();
  if (!to) return { ok: false, skipped: true, message: 'No customer email on order.' };
  return post({ type: 'order_confirmation', to, name: order?.customer?.name || 'Customer', order: orderPayload(order) });
}
