import { useState } from 'react';
import Icon from './Icons';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { useToast } from '../context/ToastContext';

/** One-click seller control for the site-wide home delivery service. */
export default function DeliveryServiceToggle() {
  const { deliveryEnabled, setDeliveryEnabled } = useStoreSettings();
  const { notify } = useToast();
  const [saving, setSaving] = useState(false);

  const toggle = async () => {
    if (saving) return;
    const next = !deliveryEnabled;
    setSaving(true);
    try {
      await setDeliveryEnabled(next);
      notify(
        next
          ? 'Home delivery started. Customers can now choose home delivery.'
          : 'Home delivery stopped. Only store pickup is shown across the website.',
      );
    } catch (err) {
      notify(err?.message || 'Could not update the home delivery setting.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className={`delivery-service${deliveryEnabled ? ' is-on' : ' is-off'}`}>
      <div className="delivery-service__info">
        <span className="delivery-service__status" aria-hidden="true">
          <Icon name={deliveryEnabled ? 'truck' : 'pin'} size={18} />
        </span>
        <div>
          <div className="delivery-service__title">
            <h2>Home delivery service</h2>
            <span className={`delivery-service__pill${deliveryEnabled ? ' is-live' : ''}`}>
              {deliveryEnabled ? 'ON · Serving customers' : 'OFF · Store pickup only'}
            </span>
          </div>
          <p className="muted small">
            {deliveryEnabled
              ? 'Home delivery is visible across the website. Click to stop it — delivery options, delivery fee and delivery promises will be hidden everywhere.'
              : 'Home delivery is hidden across the website. Customers can only pick up from our store. Click to start it again.'}
          </p>
        </div>
      </div>
      <button
        type="button"
        className={`btn btn--sm delivery-service__btn ${deliveryEnabled ? 'btn--outline' : 'btn--primary'}`}
        onClick={toggle}
        disabled={saving}
      >
        <Icon name={deliveryEnabled ? 'close' : 'truck'} size={15} />
        {saving ? 'Updating…' : deliveryEnabled ? 'Stop home delivery' : 'Start home delivery'}
      </button>
    </section>
  );
}
