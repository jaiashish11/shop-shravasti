import { useState } from 'react';
import Icon from './Icons';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { useToast } from '../context/ToastContext';

/** One-click seller control for the site-wide prepaid UPI payment method. */
export default function PrepaidUpiToggle() {
  const { prepaidUpiEnabled, setPrepaidUpiEnabled } = useStoreSettings();
  const { notify } = useToast();
  const [saving, setSaving] = useState(false);

  const toggle = async () => {
    if (saving) return;
    const next = !prepaidUpiEnabled;
    setSaving(true);
    try {
      await setPrepaidUpiEnabled(next);
      notify(
        next
          ? 'Prepaid payment (UPI) started. Customers can now pay upfront by scanning the UPI QR.'
          : 'Prepaid payment (UPI) stopped. Only cash on delivery / pickup is shown across the website.',
      );
    } catch (err) {
      notify(err?.message || 'Could not update the prepaid UPI setting.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className={`delivery-service${prepaidUpiEnabled ? ' is-on' : ' is-off'}`}>
      <div className="delivery-service__info">
        <span className="delivery-service__status" aria-hidden="true">
          <Icon name={prepaidUpiEnabled ? 'shield' : 'close'} size={18} />
        </span>
        <div>
          <div className="delivery-service__title">
            <h2>Prepaid payment (UPI)</h2>
            <span className={`delivery-service__pill${prepaidUpiEnabled ? ' is-live' : ''}`}>
              {prepaidUpiEnabled ? 'ON · UPI enabled' : 'OFF · Cash only'}
            </span>
          </div>
          <p className="muted small">
            {prepaidUpiEnabled
              ? 'Customers can pay the exact bill upfront with the UPI QR or UPI app, and enter the UTR for their GST bill. Click to stop prepaid UPI — only COD will be shown.'
              : 'Prepaid UPI, the UPI QR and every UPI payment option are hidden on the website and app. Only COD is shown. Click to start prepaid UPI again.'}
          </p>
        </div>
      </div>
      <button
        type="button"
        className={`btn btn--sm delivery-service__btn ${prepaidUpiEnabled ? 'btn--outline' : 'btn--primary'}`}
        onClick={toggle}
        disabled={saving}
      >
        <Icon name={prepaidUpiEnabled ? 'close' : 'check'} size={15} />
        {saving ? 'Updating…' : prepaidUpiEnabled ? 'Stop prepaid UPI' : 'Start prepaid UPI'}
      </button>
    </section>
  );
}
