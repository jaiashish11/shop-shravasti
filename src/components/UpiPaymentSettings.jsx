import { useEffect, useState } from 'react';
import Icon from './Icons';
import ImageField from './ImageField';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { useToast } from '../context/ToastContext';
import { store } from '../data/store';

/** Seller control for the beneficiary UPI ID and the UPI scanner image. */
export default function UpiPaymentSettings() {
  const { upiId, upiQr, setUpiDetails } = useStoreSettings();
  const { notify } = useToast();
  const [draftId, setDraftId] = useState(upiId || store.upiId);
  const [draftQr, setDraftQr] = useState(upiQr || store.upiQr);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setDraftId(upiId || store.upiId);
    setDraftQr(upiQr || store.upiQr);
  }, [upiId, upiQr]);

  const save = async (details, successMessage) => {
    setBusy(true);
    try {
      await setUpiDetails(details);
      notify(successMessage, 'success');
    } catch (err) {
      notify(err?.message || 'Could not save UPI details.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-panel upi-settings">
      <div className="banner-editor__intro">
        <div>
          <h2>Beneficiary UPI ID &amp; scanner image</h2>
          <p className="muted small">
            Change the UPI ID and scanner QR shown at checkout, on order confirmation and on GST
            invoices. Updates reach the website and app immediately.
          </p>
        </div>
        <div className="banner-editor__actions">
          <button
            type="button"
            className="btn btn--primary"
            onClick={() =>
              save(
                { upiId: draftId, upiQr: draftQr },
                'Beneficiary UPI ID and scanner image saved.',
              )
            }
            disabled={busy}
          >
            <Icon name="check" size={15} /> {busy ? 'Saving…' : 'Save UPI details'}
          </button>
          <button
            type="button"
            className="btn btn--outline"
            onClick={() =>
              save(
                { upiId: store.upiId, upiQr: store.upiQr },
                'UPI ID and scanner image reset to defaults.',
              )
            }
            disabled={busy}
          >
            Reset to defaults
          </button>
        </div>
      </div>

      <div className="upi-settings__grid">
        <label className="field">
          <span>Beneficiary UPI ID</span>
          <input
            type="text"
            value={draftId}
            onChange={(event) => setDraftId(event.target.value.trim())}
            placeholder={store.upiId}
            aria-label="Beneficiary UPI ID"
          />
          <span className="field__hint">
            Enter the UPI ID linked to your bank account, e.g. {store.upiId}.
          </span>
        </label>

        <ImageField
          value={draftQr}
          onChange={setDraftQr}
          label="UPI scanner image (QR code)"
          alt="UPI scanner QR preview"
          uploadAria="Upload UPI scanner image"
          urlAria="UPI scanner image link"
          hint="Upload your UPI QR / scanner image (PNG keeps QR codes sharp) or paste a hosted image link."
          maxSize={700}
          format="image/png"
        />
      </div>
    </div>
  );
}
