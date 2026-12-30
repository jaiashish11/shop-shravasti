import qrcode from 'qrcode-generator';
import { store } from '../data/store';
import { getStoreUpiId } from './storeSettings';

/**
 * Standard NPCI UPI deep link. Opening this on a phone brings up the installed
 * UPI apps (Google Pay, PhonePe, Paytm, BHIM, etc.) with the exact amount and
 * the seller's current beneficiary UPI ID already filled in.
 */
export function buildUpiDeepLink(amount, note = 'Shop Shravasti order', upiId = getStoreUpiId()) {
  const value = Number(amount);
  const am = Number.isFinite(value) && value > 0 ? value.toFixed(2) : '';
  const params = [
    `pa=${upiId || store.upiId}`,
    `pn=${encodeURIComponent(store.name)}`,
    am ? `am=${am}` : '',
    'cu=INR',
    `tn=${encodeURIComponent(note)}`,
  ].filter(Boolean);
  return `upi://pay?${params.join('&')}`;
}

/** Generate a large QR image that encodes the exact payable amount. */
export function buildUpiQrDataUrl(amount, upiId = getStoreUpiId()) {
  const qr = qrcode(0, 'M');
  qr.addData(buildUpiDeepLink(amount, 'Shop Shravasti order', upiId));
  qr.make();
  return qr.createDataURL(10, 3);
}
