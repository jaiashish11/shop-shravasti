import { useEffect, useMemo } from 'react';
import Icon from './Icons';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { store } from '../data/store';
import { formatMoney } from '../lib/format';
import { buildUpiDeepLink, buildUpiQrDataUrl } from '../lib/upi';

/**
 * Centered, enlarged UPI QR shown as soon as the shopper selects prepaid UPI.
 * The QR and the "Open UPI app" deep link both carry the exact bill amount.
 */
export default function UpiQrModal({ open, amount, onClose, onCopyUpiId }) {
  const { upiId, upiQr } = useStoreSettings();
  const beneficiary = upiId || store.upiId;
  const fallbackQr = upiQr || store.upiQr;
  const upiUri = useMemo(() => buildUpiDeepLink(amount, 'Shop Shravasti order', beneficiary), [amount, beneficiary]);
  const qrImage = useMemo(() => {
    if (!open) return fallbackQr;
    try {
      return buildUpiQrDataUrl(amount, beneficiary);
    } catch {
      return fallbackQr;
    }
  }, [open, amount, beneficiary, fallbackQr]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;
  const amountText = formatMoney(amount);

  return (
    <div
      className="modal upi-qr-modal"
      role="dialog"
      aria-modal="true"
      aria-label={`Pay ${amountText} by UPI`}
    >
      <div className="modal__scrim" onClick={onClose} />
      <div className="modal__card upi-qr-modal__card">
        <div className="modal__head">
          <div>
            <p className="eyebrow">PREPAID UPI · EXACT BILL AMOUNT</p>
            <h2>Pay {amountText}</h2>
          </div>
          <button
            type="button"
            className="upi-qr-modal__close"
            onClick={onClose}
            aria-label="Close UPI QR"
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className="upi-qr-modal__body">
          <div className="upi-qr-modal__qr-frame">
            <img
              src={qrImage}
              alt={`Scan to pay ${amountText} to ${beneficiary}`}
              className="upi-qr-modal__qr"
            />
          </div>
          <div className="upi-qr-modal__copy">
            <p className="upi-qr-modal__amount">
              Scan &amp; pay <strong>{amountText}</strong>
            </p>
            <p className="muted small">
              The exact amount is built into this QR. Open it with Google Pay,
              PhonePe, Paytm, BHIM or any UPI app.
            </p>
            <p className="upi-qr-modal__id">
              UPI ID: <span className="mono">{beneficiary}</span>
            </p>
          </div>
        </div>

        <div className="upi-qr-modal__actions">
          <a
            className="btn btn--primary"
            href={upiUri}
            target="_self"
            rel="noreferrer"
            onClick={() => onCopyUpiId(false)}
          >
            <Icon name="arrow" size={16} /> Open UPI app &amp; pay {amountText}
          </a>
          <button type="button" className="btn btn--outline" onClick={() => onCopyUpiId(true)}>
            <Icon name="check" size={15} /> Copy UPI ID
          </button>
        </div>

        <p className="muted small upi-qr-modal__hint">
          After paying, enter the UPI transaction ID / UTR on the checkout form
          so the payment is printed on your GST bill.
        </p>
      </div>
    </div>
  );
}
