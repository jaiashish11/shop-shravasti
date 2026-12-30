import { PICKUP_LOCATIONS, store } from '../data/store';
import { computeTaxBreakdown, GST_EFFECTIVE_FROM, GST_STATE_CODE } from './gst';
import { locationSourceLabel } from './location';
import { getStoreGstin, getStoreUpiId, isPrepaidUpiEnabled } from './storeSettings';
import { formatDate, formatMoney, formatPayment, landmarkText } from './format';

const esc = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const rup = (value) => `Rs. ${(Number(value) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const numberToWords = (amount) => {
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const two = (n) => (n < 20 ? ones[n] : `${tens[Math.floor(n / 10)]}${n % 10 ? ` ${ones[n % 10]}` : ''}`);
  const three = (n) => (n >= 100 ? `${ones[Math.floor(n / 100)]} Hundred${n % 100 ? ` ${two(n % 100)}` : ''}` : two(n));
  const value = Math.round(Number(amount) || 0);
  if (!value) return 'Rupees Zero Only';
  const parts = [];
  let remaining = value;
  for (const unit of ['Crore', 'Lakh', 'Thousand', '']) {
    const divisor = unit === 'Crore' ? 10000000 : unit === 'Lakh' ? 100000 : unit === 'Thousand' ? 1000 : 1;
    const chunk = Math.floor(remaining / divisor);
    remaining %= divisor;
    if (chunk) parts.push(`${three(chunk)} ${unit}`.trim());
  }
  return `Rupees ${parts.join(' ')} Only`;
};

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
  const tax =
    order.tax && Array.isArray(order.tax.byRate)
      ? order.tax
      : computeTaxBreakdown(items, address.state || '');
  const taxLines = Array.isArray(tax.lines) ? tax.lines : computeTaxBreakdown(items, address.state || '').lines;
  const gstin = getStoreGstin() || store.gstin || tax.gstin || '';
  const upiEnabled = isPrepaidUpiEnabled();
  const currentUpiId = getStoreUpiId();
  const isPrepaid = /prepaid/i.test(formatPayment(order.payment)) || order.paymentStatus === 'Paid';
  const paymentStatus = order.paymentStatus || (isPrepaid ? 'Paid' : 'Pay on delivery / pickup');

  const addressLines = [
    address.line1,
    address.line2,
    address.landmark ? landmarkText(address.landmark) : '',
    [address.area, address.city || 'Shravasti', address.pincode].filter(Boolean).join(', '),
  ].filter(Boolean);

  const rows = items
    .map((item, index) => {
      const detail = taxLines[index] || {};
      const rate = Number(detail.rate ?? item.gstRate ?? 0);
      const taxable = Number(detail.taxable ?? (Number(item.price || 0) * (Number(item.qty || 0)) / (1 + rate / 100)));
      const taxAmt = Number(detail.taxAmount ?? 0);
      const lineTotal = Number(detail.grossAmount ?? (Number(item.price || 0) * (Number(item.qty || 0))));
      return `<tr>
        <td class="num">${index + 1}</td>
        <td>${esc(item.name)}${item.size ? ` (${esc(item.size)})` : item.unit ? ` — ${esc(item.unit)}` : ''}</td>
        <td class="mono">${esc(detail.hsn || item.hsn || '—')}</td>
        <td class="num">${esc(rup(item.price))}</td>
        <td class="num">${esc(item.qty)}</td>
        <td class="num">${esc(rup(taxable))}</td>
        <td class="num">${esc(rate)}%</td>
        <td class="num">${esc(rup(taxAmt))}</td>
        <td class="num"><strong>${esc(rup(lineTotal))}</strong></td>
      </tr>`;
    })
    .join('');

  const slabRows = (tax.byRate || [])
    .map(
      (bucket) => `<tr>
        <td class="num">${esc(bucket.rate)}%</td>
        <td class="mono">${esc(bucket.hsn || '—')}</td>
        <td class="num">${esc(rup(bucket.taxable))}</td>
        <td class="num">${esc(rup(bucket.cgst))}</td>
        <td class="num">${esc(rup(tax.isInterState ? bucket.igst : bucket.sgst))}</td>
        <td class="num"><strong>${esc(rup(bucket.taxAmount))}</strong></td>
      </tr>`,
    )
    .join('');

  const locationLine = location
    ? `<p><strong>${esc(locationSourceLabel(location))}:</strong> ${Number(location.lat).toFixed(6)}, ${Number(location.lng).toFixed(6)}${location.accuracy ? ` (±${Math.round(Number(location.accuracy))} m)` : ''} — ${esc(location.mapsUrl || `https://www.google.com/maps?q=${location.lat},${location.lng}`)}</p>`
    : '';

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>GST Tax Invoice ${esc(order.id)} - Shop Shravasti</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 24px; font-family: Arial, Helvetica, sans-serif; color: #1f2937; background: #fff; font-size: 12px; }
  .sheet { max-width: 960px; margin: 0 auto; }
  header { display: flex; justify-content: space-between; gap: 20px; border-bottom: 2px solid #1f6a3a; padding-bottom: 14px; margin-bottom: 16px; }
  h1 { margin: 0 0 5px; font-size: 22px; color: #1f6a3a; }
  h2 { margin: 0 0 6px; font-size: 19px; text-align: right; letter-spacing: .04em; }
  header p { margin: 2px 0; color: #4b5563; }
  .meta { text-align: right; }
  .parties { display: flex; gap: 18px; margin: 0 0 14px; }
  .parties > div { flex: 1; border: 1px solid #e5e7eb; border-radius: 8px; padding: 10px 12px; }
  section h3 { margin: 0 0 6px; font-size: 11px; text-transform: uppercase; letter-spacing: .06em; color: #6b7280; }
  section p { margin: 3px 0; line-height: 1.45; word-break: break-word; }
  table { width: 100%; border-collapse: collapse; margin: 10px 0 14px; }
  th, td { padding: 7px 6px; border: 1px solid #e5e7eb; text-align: left; vertical-align: top; }
  th { font-size: 10px; text-transform: uppercase; letter-spacing: .04em; color: #374151; background: #f3f6f3; }
  .num { text-align: right; white-space: nowrap; }
  .mono { font-family: Consolas, monospace; font-size: 11px; }
  .totals { max-width: 330px; margin-left: auto; border: 1px solid #e5e7eb; padding: 10px 12px; border-radius: 8px; }
  .totals p { display: flex; justify-content: space-between; gap: 12px; margin: 5px 0; }
  .totals .grand { border-top: 2px solid #1f6a3a; margin-top: 8px; padding-top: 8px; font-size: 14px; font-weight: 700; }
  .words { margin: 10px 0; padding: 8px 10px; background: #f9fafb; border-left: 3px solid #1f6a3a; font-weight: 600; }
  footer { margin-top: 18px; padding-top: 10px; border-top: 1px solid #e5e7eb; color: #6b7280; font-size: 10.5px; line-height: 1.5; }
  .print-bar { max-width: 960px; margin: 0 auto 16px; text-align: right; }
  .print-bar button { padding: 10px 18px; border: 0; border-radius: 8px; background: #1f6a3a; color: #fff; font-size: 14px; font-weight: 700; cursor: pointer; }
  @media print { body { padding: 0; } .print-bar { display: none !important; } @page { size: A4 landscape; margin: 10mm; } }
</style>
</head>
<body>
  <div class="print-bar"><button type="button" onclick="window.print()">Print / Save as PDF</button></div>
  <div class="sheet">
    <header>
      <div>
        <h1>${esc(store.name)}</h1>
        <p><strong>Supplier:</strong> ${esc(pickup.address || store.address)}</p>
        <p>${esc(store.phone)} · ${esc(store.email)}</p>
        <p><strong>GSTIN:</strong> ${esc(gstin || 'Not registered')} &nbsp;|&nbsp; <strong>State:</strong> ${esc(store.state)} (${esc(GST_STATE_CODE)})</p>
      </div>
      <div class="meta">
        <h2>TAX INVOICE</h2>
        <p><strong>Invoice No:</strong> ${esc(order.id)}</p>
        <p><strong>Date:</strong> ${esc(formatDate(order.createdAt))}</p>
        <p><strong>Payment:</strong> ${esc(formatPayment(order.payment))} · ${esc(isPrepaid ? 'PAID' : 'Payment pending')}</p>
        <p><strong>Fulfilment:</strong> ${esc(isPickup ? 'Pick from store' : 'Home delivery')}</p>
        <p><strong>Place of supply:</strong> ${esc(address.state || store.state)}</p>
      </div>
    </header>

    <div class="parties">
      <div>
        <h3>${isPickup ? 'Billed & collected from' : 'Billed & delivered to'}</h3>
        <p><strong>${esc(order.customer?.name || address.name || 'Customer')}</strong></p>
        <p>${esc(order.customer?.phone || address.phone || '')}${order.customer?.email ? ` · ${esc(order.customer.email)}` : ''}</p>
        ${addressLines.map((line) => `<p>${esc(line)}</p>`).join('')}
        ${locationLine}
      </div>
      <div>
        <h3>Tax summary (GST slabs)</h3>
        <table style="margin:4px 0;">
          <thead><tr><th class="num">Rate</th><th>HSN / SAC</th><th class="num">Taxable value</th><th class="num">${tax.isInterState ? 'IGST' : 'CGST'}</th><th class="num">${tax.isInterState ? '' : 'SGST'}</th><th class="num">Total tax</th></tr></thead>
          <tbody>${slabRows || `<tr><td colspan="6">No items</td></tr>`}</tbody>
        </table>
      </div>
    </div>

    <section>
      <h3>Itemised goods &amp; GST (prices inclusive of GST)</h3>
      <table>
        <thead>
          <tr>
            <th class="num">#</th>
            <th>Item description</th>
            <th>HSN / SAC</th>
            <th class="num">Unit price</th>
            <th class="num">Qty</th>
            <th class="num">Taxable value</th>
            <th class="num">GST %</th>
            <th class="num">GST amount</th>
            <th class="num">Line total</th>
          </tr>
        </thead>
        <tbody>${rows || `<tr><td colspan="9">No items</td></tr>`}</tbody>
      </table>
    </section>

    <section>
      <h3>Payment record</h3>
      <table style="margin:4px 0;">
        <tbody>
          <tr><th>Method</th><td>${esc(formatPayment(order.payment))}</td><th>Status</th><td><strong>${esc(paymentStatus)}</strong></td></tr>
          <tr><th>${upiEnabled || isPrepaid ? 'UPI ID' : 'Payment mode'}</th><td class="mono">${esc(upiEnabled || isPrepaid ? (order.upiId || currentUpiId) : 'Cash')}</td><th>${isPrepaid ? 'Amount paid' : 'Amount to collect'}</th><td><strong>${esc(rup(isPrepaid ? Number(order.paidAmount || totals.total) : totals.total))}</strong></td></tr>
          <tr><th>UPI transaction / UTR no.</th><td class="mono">${esc(order.paymentRef || '—')}</td><th>${isPrepaid ? 'Paid at' : 'Collect at'}</th><td>${esc(isPrepaid && order.paidAt ? formatDate(order.paidAt) : isPickup ? 'Store pickup' : 'On delivery')}</td></tr>
        </tbody>
      </table>
    </section>

    <div class="totals">
      <p><span>Taxable value (before GST)</span><span>${esc(rup(tax.taxableValue))}</span></p>
      <p><span>CGST</span><span>${esc(rup(tax.cgst))}</span></p>
      <p><span>SGST</span><span>${esc(rup(tax.sgst))}</span></p>
      <p><span>IGST</span><span>${esc(rup(tax.igst))}</span></p>
      <p><span>Total GST paid (included)</span><span><strong>${esc(rup(tax.totalGst))}</strong></span></p>
      ${Number(totals.couponDiscount) > 0 ? `<p><span>Coupon discount</span><span>− ${esc(rup(totals.couponDiscount))}</span></p>` : ''}
      <p><span>Delivery / Pickup</span><span>${Number(totals.deliveryFee) === 0 ? 'FREE' : esc(rup(totals.deliveryFee))}</span></p>
      <p class="grand"><span>Invoice total (incl. GST)</span><span>${esc(rup(totals.total))}</span></p>
    </div>

    <p class="words">Amount in words: ${esc(numberToWords(totals.total))}</p>

    <footer>
      <p><strong>Supplier GSTIN:</strong> ${esc(gstin || 'Not registered')} &nbsp;|&nbsp; <strong>Place of supply:</strong> ${esc(address.state || store.state)} (${esc(GST_STATE_CODE)})</p>
      ${isPrepaid
        ? `<p><strong>Prepaid UPI payment recorded:</strong> Paid ${esc(rup(Number(order.paidAmount || totals.total)))} to ${esc(order.upiId || currentUpiId)} · UTR / Transaction Ref: ${esc(order.paymentRef || '—')}. This GST tax invoice is a paid receipt.</p>`
        : upiEnabled
          ? `<p><strong>Payment on ${isPickup ? 'pickup' : 'delivery'}:</strong> Cash or UPI to ${esc(currentUpiId)} — scan the QR on the order confirmation and quote invoice ${esc(order.id)}.</p>`
          : `<p><strong>Payment on ${isPickup ? 'pickup' : 'delivery'}:</strong> Cash only — quote invoice ${esc(order.id)}.</p>`}
      <p>GST is calculated per product slab under GST 2.0 (effective ${esc(GST_EFFECTIVE_FROM)}): 0% / 5% / 18% / 40%. Intra-state Uttar Pradesh supplies are split equally as CGST + SGST; inter-state supplies carry IGST. All retail prices displayed and charged are GST-inclusive; the GST shown above is the tax paid within the invoice total.</p>
      ${gstin ? '' : '<p>GSTIN not registered yet — add your GSTIN in Admin → Dashboard → GST invoice settings to print a GST-registered supplier GSTIN.</p>'}
      <p>Thank you for shopping local with ${esc(store.name)}. For help call ${esc(store.phone)} and quote invoice ${esc(order.id)}. This is a computer-generated GST tax invoice.</p>
    </footer>
  </div>
</body>
</html>`;
}

/**
 * Open a self-contained GST invoice in a print-ready window. If popups are
 * blocked (or we are inside an in-app WebView without window.print), print via
 * a hidden iframe, and finally fall back to downloading the invoice file so the
 * customer always gets a usable invoice.
 */
function downloadInvoice(order, html) {
  try {
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `gst-invoice-${order.id}.html`;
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
