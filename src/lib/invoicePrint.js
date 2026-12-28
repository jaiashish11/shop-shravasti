import { PICKUP_LOCATIONS, store } from '../data/store';
import { formatDate, formatMoney, formatPayment, landmarkText } from './format';

const esc = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

function invoiceHeaderStore(order) {
  if (order?.pickupStore?.address) return order.pickupStore;
  return order?.isGroceryOrder ? PICKUP_LOCATIONS.grocery : PICKUP_LOCATIONS.other;
}

export function buildInvoiceHtml(order) {
  if (!order) return '';
  const pickup = invoiceHeaderStore(order);
  const isPickup = order.fulfillment === 'Pickup' || Boolean(order.pickupStore);
  const address = order.address || {};
  const location = order.deliveryLocation || null;
  const items = Array.isArray(order.items) ? order.items : [];
  const totals = order.totals || {};

  const addressLines = [
    address.line1,
    address.line2,
    address.landmark ? landmarkText(address.landmark) : '',
    [address.area, address.city || 'Shravasti', address.pincode].filter(Boolean).join(', '),
  ].filter(Boolean);

  const rows = items
    .map(
      (item) => `<tr>
        <td>${esc(item.name)}${item.size ? ` (${esc(item.size)})` : item.unit ? ` — ${esc(item.unit)}` : ''}</td>
        <td class="num">${esc(formatMoney(item.price))}</td>
        <td class="num">${esc(item.qty)}</td>
        <td class="num">${esc(formatMoney((Number(item.price) || 0) * (Number(item.qty) || 0)))}</td>
      </tr>`,
    )
    .join('');

  const locationLine = location
    ? `<p><strong>Exact location:</strong> ${Number(location.lat).toFixed(6)}, ${Number(location.lng).toFixed(6)}${location.accuracy ? ` (±${Math.round(Number(location.accuracy))} m)` : ''} — ${esc(location.mapsUrl || `https://www.google.com/maps?q=${location.lat},${location.lng}`)}</p>`
    : '';

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Invoice ${esc(order.id)} - Shop Shravasti</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 28px; font-family: Arial, Helvetica, sans-serif; color: #1f2937; background: #fff; font-size: 13px; }
  .sheet { max-width: 760px; margin: 0 auto; }
  header { display: flex; justify-content: space-between; gap: 20px; border-bottom: 2px solid #1f6a3a; padding-bottom: 16px; margin-bottom: 20px; }
  h1 { margin: 0 0 6px; font-size: 24px; color: #1f6a3a; }
  h2 { margin: 0 0 8px; font-size: 20px; text-align: right; }
  header p { margin: 3px 0; color: #4b5563; }
  .meta { text-align: right; }
  section { margin: 0 0 18px; }
  section h3 { margin: 0 0 6px; font-size: 12px; text-transform: uppercase; letter-spacing: .06em; color: #6b7280; }
  section p { margin: 3px 0; line-height: 1.5; word-break: break-word; }
  table { width: 100%; border-collapse: collapse; margin: 14px 0; }
  th, td { padding: 9px 8px; border-bottom: 1px solid #e5e7eb; text-align: left; }
  th { font-size: 11px; text-transform: uppercase; letter-spacing: .05em; color: #6b7280; background: #f9fafb; }
  .num { text-align: right; white-space: nowrap; }
  .totals { max-width: 300px; margin-left: auto; }
  .totals p { display: flex; justify-content: space-between; margin: 6px 0; padding: 0; }
  .totals .grand { border-top: 2px solid #1f6a3a; margin-top: 10px; padding-top: 10px; font-size: 16px; font-weight: 700; }
  footer { margin-top: 28px; padding-top: 14px; border-top: 1px solid #e5e7eb; color: #6b7280; font-size: 11px; }
  .print-bar { max-width: 760px; margin: 0 auto 18px; text-align: right; }
  .print-bar button { padding: 10px 18px; border: 0; border-radius: 8px; background: #1f6a3a; color: #fff; font-size: 14px; font-weight: 700; cursor: pointer; }
  @media print { body { padding: 0; } .print-bar { display: none !important; } @page { size: A4; margin: 14mm; } }
</style>
</head>
<body>
  <div class="print-bar"><button type="button" onclick="window.print()">Print / Save as PDF</button></div>
  <div class="sheet">
    <header>
      <div>
        <h1>${esc(store.name)}</h1>
        <p>${esc(pickup.address || store.address)}</p>
        <p>${esc(store.phone)} · ${esc(store.email)}</p>
      </div>
      <div class="meta">
        <h2>INVOICE</h2>
        <p><strong>Order:</strong> ${esc(order.id)}</p>
        <p><strong>Date:</strong> ${esc(formatDate(order.createdAt))}</p>
        <p><strong>Payment:</strong> ${esc(formatPayment(order.payment))}</p>
        <p><strong>Fulfilment:</strong> ${esc(isPickup ? 'Pick from store' : 'Home delivery')}</p>
      </div>
    </header>

    <section>
      <h3>${isPickup ? 'Collect from' : 'Deliver to'}</h3>
      <p><strong>${esc(order.customer?.name || address.name || 'Customer')}</strong></p>
      <p>${esc(order.customer?.phone || address.phone || '')}</p>
      ${addressLines.map((line) => `<p>${esc(line)}</p>`).join('')}
      ${locationLine}
    </section>

    <table>
      <thead><tr><th>Item</th><th class="num">Unit price</th><th class="num">Qty</th><th class="num">Amount</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>

    <div class="totals">
      <p><span>Subtotal</span><span>${esc(formatMoney(totals.subtotal))}</span></p>
      ${Number(totals.couponDiscount) > 0 ? `<p><span>Coupon discount</span><span>− ${esc(formatMoney(totals.couponDiscount))}</span></p>` : ''}
      <p><span>Delivery / Pickup</span><span>${Number(totals.deliveryFee) === 0 ? 'FREE' : esc(formatMoney(totals.deliveryFee))}</span></p>
      <p class="grand"><span>Total</span><span>${esc(formatMoney(totals.total))}</span></p>
    </div>

    <footer>
      <p>Thank you for shopping local with ${esc(store.name)}. For help call ${esc(store.phone)} and quote order ${esc(order.id)}.</p>
      <p>This is a computer-generated invoice from ${esc(store.name)}.</p>
    </footer>
  </div>
</body>
</html>`;
}

/**
 * Open a self-contained invoice in a print-ready window. If popups are blocked
 * (or we are inside an in-app WebView without window.print), print via a hidden
 * iframe, and finally fall back to downloading the invoice file so the customer
 * always gets a usable invoice.
 */
function downloadInvoice(order, html) {
  try {
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `invoice-${order.id}.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 10000);
    return { ok: true, method: 'download' };
  } catch {
    return { ok: false, method: 'none' };
  }
}

export function printInvoice(order) {
  const html = buildInvoiceHtml(order);
  if (!html) return { ok: false, method: 'none' };

  try {
    const popup = window.open('', '_blank');
    if (popup && !popup.closed) {
      popup.document.open();
      popup.document.write(html);
      popup.document.close();
      popup.focus();
      window.setTimeout(() => {
        try {
          popup.print();
        } catch {
          /* the print button inside the invoice window remains available */
        }
      }, 300);
      return { ok: true, method: 'window' };
    }
  } catch {
    /* popup blocked / unsupported */
  }

  const inAppWebView = /; wv\)|Capacitor|Android.*Version\/4/i.test(
    typeof navigator !== 'undefined' ? navigator.userAgent || '' : '',
  );
  // Android / Capacitor WebViews ignore hidden-iframe printing; give the
  // customer a self-contained printable invoice file instead.
  if (!inAppWebView) {
    try {
      const iframe = document.createElement('iframe');
      iframe.setAttribute('aria-hidden', 'true');
      iframe.style.cssText =
        'position:fixed;left:-9999px;top:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none;';
      document.body.appendChild(iframe);
      const frameDoc = iframe.contentDocument || iframe.contentWindow?.document;
      if (frameDoc) {
        frameDoc.open();
        frameDoc.write(html);
        frameDoc.close();
        window.setTimeout(() => {
          try {
            iframe.contentWindow?.focus();
            iframe.contentWindow?.print();
          } catch {
            downloadInvoice(order, html);
          }
        }, 300);
        window.setTimeout(() => iframe.remove(), 60000);
        return { ok: true, method: 'iframe' };
      }
      iframe.remove();
    } catch {
      /* iframe printing unavailable */
    }
  }

  return downloadInvoice(order, html);
}
