import { locationSourceLabel } from './location';

// Vite only statically replaces direct `import.meta.env.VITE_*` access.
// Optional chaining here would leave the variables unreplaced in the built JS.
const WEBAPP_URL = String(import.meta.env.VITE_GMAIL_WEBAPP_URL || '').trim();
const SHARED_KEY = String(import.meta.env.VITE_GMAIL_AUTOMATION_KEY || '').trim();
const STORE_URL = 'https://shop-shravasti.web.app';
const STORE_NAME = 'Shop Shravasti';
const STORE_ALERT_EMAIL = 'shopshravasti@gmail.com';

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

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function shell(title, innerHtml) {
  return `<!doctype html><html><body style="margin:0;padding:24px;background:#f4f6f3;font-family:Arial,sans-serif;color:#1f2937;">
    <div style="max-width:600px;margin:0 auto;background:#fff;border:1px solid #e1e7de;border-radius:16px;padding:28px;">
      <h1 style="margin:0 0 16px;font-size:24px;color:#1f2937;">${esc(title)}</h1>
      ${innerHtml}
      <p style="margin:24px 0 0;font-size:13px;color:#6b7280;">${esc(STORE_NAME)} · Jaiswal Vastralaya, Katra Bazar, Shravasti 271805, Uttar Pradesh</p>
    </div>
  </body></html>`;
}

function button(label, href) {
  return `<p style="margin:24px 0 0;"><a href="${esc(href)}" style="display:inline-block;background:#2f6b3a;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:10px;font-weight:700;">${esc(label)}</a></p>`;
}

export async function sendSignupConfirmation(user) {
  const to = String(user?.email || '').trim();
  if (!to) return { ok: false, skipped: true, message: 'No email address on account.' };

  const name = String(user?.name || 'Customer').trim();
  const identifier = String(user?.identifier || to).trim();
  const subject = `Welcome to the ${STORE_NAME} family - your account is ready`;

  const text = [
    `Welcome to the ${STORE_NAME} family, ${name}!`,
    '',
    'Your account has been created successfully. You can now shop local essentials, place orders, and track deliveries.',
    '',
    `Name: ${name}`,
    `Login ID: ${identifier}`,
    '',
    `Shop now: ${STORE_URL}/shop`,
    '',
    `If you did not create this account, please reply to this email.`,
  ].join('\n');

  const html = shell(
    `Welcome to the ${STORE_NAME} family, ${name}!`,
    `<p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:#4b5563;">Your account has been created successfully. You can now shop local essentials, place orders, and track deliveries from ${esc(STORE_NAME)}.</p>
     <div style="background:#f8faf7;border:1px solid #dbe7d8;border-radius:14px;padding:18px 20px;margin:22px 0;">
       <p style="margin:0 0 8px;font-size:13px;font-weight:700;color:#6b7a67;">Account details</p>
       <p style="margin:0 0 6px;font-size:15px;color:#374151;"><strong>Name:</strong> ${esc(name)}</p>
       <p style="margin:0;font-size:15px;color:#374151;"><strong>Login ID:</strong> ${esc(identifier)}</p>
     </div>
     ${button('Shop now', `${STORE_URL}/shop`)}
     <p style="margin:22px 0 0;font-size:14px;color:#6b7280;">If you did not create this account, please reply to this email and we will help you.</p>`
  );

  return post({ to, subject, text, html, notifyOwner: false });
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
    paymentStatus: order.paymentStatus || '',
    paymentRef: order.paymentRef || '',
    upiId: order.upiId || '',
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
      (typeof window !== 'undefined' ? window.location.origin : STORE_URL) +
      `/track?order=${encodeURIComponent(order.id)}`,
    items: (order.items || []).map((item) => ({
      name: item.name,
      size: item.size || '',
      qty: item.qty,
      lineTotal: `Rs. ${Number((item.price || 0) * (item.qty || 1)).toLocaleString('en-IN')}`,
    })),
    note: order.orderNote || '',
    fulfillment: order.fulfillment || (order.pickupStore ? 'Pickup' : 'Delivery'),
    pickupStore: order.pickupStore?.address || '',
    location: order.deliveryLocation
      ? `${locationSourceLabel(order.deliveryLocation)}: ${Number(order.deliveryLocation.lat).toFixed(6)}, ${Number(order.deliveryLocation.lng).toFixed(6)}${order.deliveryLocation.accuracy ? ` (±${Math.round(order.deliveryLocation.accuracy)} m)` : ''} ${order.deliveryLocation.mapsUrl || ''}`
      : '',
    gstTotal: `Rs. ${Number(order.tax?.totalGst || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
  };
}

async function safePost(payload) {
  try {
    return await post(payload);
  } catch (error) {
    return { ok: false, error: error?.message || 'Could not send email.' };
  }
}



export async function sendPasswordResetEmail({ to, name, code, expiresAt }) {
  const email = String(to || '').trim();
  if (!email) return { ok: false, skipped: true, message: 'No email address on account.' };
  const minutes = Math.max(1, Math.round((Number(expiresAt || Date.now()) - Date.now()) / 60000));
  const subject = STORE_NAME + ' password recovery code';
  const text = [
    'Hi ' + (name || 'Customer') + ',',
    '',
    'Your password recovery code is: ' + code,
    'This code expires in ' + minutes + ' minutes.',
    '',
    'If you did not request this, you can ignore this email.',
  ].join('\n');
  const html = shell(
    'Password recovery code',
    '<p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:#4b5563;">Hi ' + esc(name || 'Customer') + ', use this code to reset your ' + esc(STORE_NAME) + ' password.</p>' +
    '<div style="background:#fbf8f1;border:1px solid #eadfbe;border-radius:14px;padding:22px 20px;margin:22px 0;text-align:center;">' +
      '<p style="margin:0 0 8px;font-size:13px;font-weight:700;color:#7a5a1a;">Recovery code</p>' +
      '<p style="margin:0;font-size:34px;letter-spacing:8px;font-weight:800;color:#1f2937;">' + esc(code) + '</p>' +
      '<p style="margin:10px 0 0;font-size:13px;color:#6b7280;">Expires in ' + minutes + ' minutes.</p>' +
    '</div>' +
    '<p style="margin:0;font-size:14px;color:#6b7280;">If you did not request this, you can ignore this email.</p>'
  );
  return post({ type: 'password_reset', to: email, subject, text, html, notifyOwner: false });
}
export async function sendOrderConfirmation(order) {
  const to = String(order?.customer?.email || '').trim();
  const info = orderPayload(order);

  const customerSubject = `Order confirmed ${info.id} - ${STORE_NAME}`;
  const customerLines = [
    `Hi ${info.customerName},`,
    '',
    `We received your ${STORE_NAME} order ${info.id}. Thank you for shopping with us.`,
    '',
    ...info.items.map(
      (item) =>
        `${item.qty} x ${item.name}${item.size ? ` (${item.size})` : ''} - ${item.lineTotal}`,
    ),
    '',
    `Total: ${info.total}`,
    `Payment: ${info.payment}`,
    `Delivery address: ${info.address}`,
    '',
    `Track your order: ${info.trackUrl}`,
  ];
  if (info.note) customerLines.push('', `Note: ${info.note}`);
  customerLines.push('', `— ${STORE_NAME}, ${STORE_URL}`);
  const customerText = customerLines.join('\n');

  const rows = info.items
    .map(
      (item) =>
        `<tr><td style="padding:10px 0;border-bottom:1px solid #ecefe9;font-size:14px;">${esc(item.name)}${item.size ? ` <span style="color:#6b7280;">(${esc(item.size)})</span>` : ''}</td><td style="padding:10px 0;border-bottom:1px solid #ecefe9;font-size:14px;text-align:center;">${esc(item.qty)}</td><td style="padding:10px 0;border-bottom:1px solid #ecefe9;font-size:14px;text-align:right;">${esc(item.lineTotal)}</td></tr>`,
    )
    .join('');

  const customerHtml = shell(
    `Order confirmed ${esc(info.id)}`,
    `<p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:#4b5563;">Hi ${esc(info.customerName)}, we received your ${esc(STORE_NAME)} order. Thank you for shopping with us.</p>
     <table style="width:100%;border-collapse:collapse;margin:18px 0;">
       <thead><tr><th align="left" style="font-size:12px;color:#6b7280;border-bottom:2px solid #e1e7de;padding:8px 0;">Item</th><th align="center" style="font-size:12px;color:#6b7280;border-bottom:2px solid #e1e7de;padding:8px 0;">Qty</th><th align="right" style="font-size:12px;color:#6b7280;border-bottom:2px solid #e1e7de;padding:8px 0;">Amount</th></tr></thead>
       <tbody>${rows}</tbody>
     </table>
     <p style="margin:8px 0;font-size:15px;color:#374151;"><strong>Total:</strong> ${esc(info.total)}</p>
     <p style="margin:8px 0;font-size:15px;color:#374151;"><strong>Payment:</strong> ${esc(info.payment)}</p>
     <p style="margin:8px 0;font-size:15px;color:#374151;"><strong>Deliver to:</strong> ${esc(info.address)}</p>
     ${info.note ? `<p style="margin:8px 0;font-size:14px;color:#6b7280;"><strong>Note:</strong> ${esc(info.note)}</p>` : ''}
     ${button('Track order', info.trackUrl)}`
  );

  const ownerSubject = `New order ${info.id} - ${info.total} - ${STORE_NAME}`;
  const ownerLines = [
    `New order ${info.id} on ${STORE_NAME}`,
    '',
    `Customer: ${info.customerName}`,
    `Phone: ${info.customerPhone || '—'}`,
    `Email: ${to || 'Not provided'}`,
    `Placed: ${info.placedAt || '—'}`,
    `Payment: ${info.payment || '—'}${info.paymentStatus ? ` (${info.paymentStatus})` : ''}`,
    `UPI ID / UTR: ${info.upiId || '—'} / ${info.paymentRef || '—'}`,
    `Total: ${info.total}`,
    '',
    'Items ordered',
    ...info.items.map(
      (item) =>
        `- ${item.qty} x ${item.name}${item.size ? ` (${item.size})` : ''} - ${item.lineTotal}`,
    ),
    '',
    `Order type: ${info.fulfillment}${info.pickupStore ? ` (${info.pickupStore})` : ''}`,
    `Delivery / pickup address: ${info.address || '—'}`,
    `Exact customer location: ${info.location || 'Not shared'}`,
    `Tracking page: ${info.trackUrl}`,
  ];
  if (info.note) ownerLines.push('', `Customer note: ${info.note}`);
  const ownerText = ownerLines.join('\n');

  const ownerHtml = shell(
    `New order ${esc(info.id)}`,
    `<p style="margin:0 0 14px;font-size:15px;color:#374151;"><strong>Customer:</strong> ${esc(info.customerName)}</p>
     <p style="margin:0 0 8px;font-size:14px;color:#4b5563;"><strong>Phone:</strong> ${esc(info.customerPhone || '—')}<br><strong>Email:</strong> ${esc(to || 'Not provided')}<br><strong>Placed:</strong> ${esc(info.placedAt || '—')}<br><strong>Payment:</strong> ${esc(info.payment || '—')}</p>
     <table style="width:100%;border-collapse:collapse;margin:18px 0;">
       <thead><tr><th align="left" style="font-size:12px;color:#6b7280;border-bottom:2px solid #e1e7de;padding:8px 0;">Item</th><th align="center" style="font-size:12px;color:#6b7280;border-bottom:2px solid #e1e7de;padding:8px 0;">Qty</th><th align="right" style="font-size:12px;color:#6b7280;border-bottom:2px solid #e1e7de;padding:8px 0;">Amount</th></tr></thead>
       <tbody>${rows}</tbody>
     </table>
     <p style="margin:8px 0;font-size:15px;color:#374151;"><strong>Total:</strong> ${esc(info.total)}</p>
     <p style="margin:8px 0;font-size:15px;color:#374151;"><strong>Order type:</strong> ${esc(info.fulfillment)}${info.pickupStore ? ` (${esc(info.pickupStore)})` : ''}</p>
      <p style="margin:8px 0;font-size:15px;color:#374151;"><strong>Deliver / pick up at:</strong> ${esc(info.address || '—')}</p>
      <p style="margin:8px 0;font-size:14px;color:#4b5563;"><strong>Exact customer location:</strong> ${esc(info.location || 'Not shared')}</p>
     ${info.note ? `<p style="margin:8px 0;font-size:14px;color:#6b7280;"><strong>Customer note:</strong> ${esc(info.note)}</p>` : ''}
     ${button('Open tracking page', info.trackUrl)}`
  );

  // The Google Script requires a real "to" address even for owner alerts, so
  // the owner copy is sent as a normal email to the store Gmail address.
  const customerResult = to
    ? await safePost({
        to,
        subject: customerSubject,
        text: customerText,
        html: customerHtml,
        notifyOwner: false,
      })
    : { ok: false, skipped: true, message: 'No customer email on order.' };

  const ownerResult = await safePost({
    to: STORE_ALERT_EMAIL,
    subject: ownerSubject,
    text: ownerText,
    html: ownerHtml,
    notifyOwner: false,
  });

  return {
    ok: ownerResult.ok && (customerResult.ok || customerResult.skipped),
    customer: customerResult,
    owner: ownerResult,
  };
}
