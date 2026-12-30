import qrcode from 'qrcode-generator';
import { store } from '../data/store';

/**
 * Standard NPCI UPI deep link. Opening this on a phone brings up the installed
 * UPI apps (Google Pay, PhonePe, Paytm, BHIM, etc.) with the exact amount and
 * Shop Shravasti's UPI ID already filled in.
 */
export function buildUpiDeepLink(amount, note = 'Shop Shravasti order') {
  const value = Number(amount);
  const am = Number.isFinite(value) && value > 0 ? value.toFixed(2) : '';
  const params = [
    `pa=${store.upiId}`,
    `pn=${encodeURIComponent(store.name)}`,
    am ? `am=${am}` : '',
    'cu=INR',
    `tn=${encodeURIComponent(note)}`,
  ].filter(Boolean);
  return `upi://pay?${params.join('&')}`;
}

/** Generate a large QR image that encodes the exact payable amount. */
export function buildUpiQrDataUrl(amount) {
  const qr = qrcode(0, 'M');
  qr.addData(buildUpiDeepLink(amount));
  qr.make();
  return qr.createDataURL(10, 3);
}
