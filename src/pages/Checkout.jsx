import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Icon from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useCategories } from '../context/CategoriesContext';
import { useProducts } from '../context/ProductsContext';
import { useToast } from '../context/ToastContext';
import { store } from '../data/store';
import { isValidPhone } from '../lib/format';
import { formatMoney } from '../lib/format';
import { createOrder } from '../lib/orders';
import {
  areaLocation,
  formatLocationError,
  getApproximateLocationByIp,
  getPreciseLocation,
  locationSourceLabel,
  MANUAL_LOCATIONS,
  manualLocationByLabel,
  manualLocationFromCoords,
} from '../lib/location';
import { sendOrderConfirmation } from '../lib/gmailAutomation';
import { sendOrderSMS } from '../lib/smsAutomation';
import { isGroceryOrder, pickupLocationFor } from '../lib/storePickup';

const emptyForm = {
  label: 'Home',
  name: '',
  phone: '',
  email: '',
  line1: '',
  line2: '',
  landmark: '',
  area: store.areas[0],
  pincode: '271805',
};

export default function Checkout() {
  const { user, addAddress } = useAuth();
  const { lines, bill, clear } = useCart();
  const { categories } = useCategories();
  const { updateProduct } = useProducts();
  const { notify } = useToast();
  const navigate = useNavigate();

  const savedAddresses = user?.addresses || [];
  const [fulfillment, setFulfillment] = useState('pickup'); // pickup | delivery
  const [selectedAddressId, setSelectedAddressId] = useState(savedAddresses[0]?.id || '');
  const [useNewAddress, setUseNewAddress] = useState(savedAddresses.length === 0);
  const [saveAddress, setSaveAddress] = useState(Boolean(user));
  const [payment, setPayment] = useState('Cash on Delivery');
  const [orderNote, setOrderNote] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [deliveryLocation, setDeliveryLocation] = useState(null);
  const [locStatus, setLocStatus] = useState({ state: 'idle', message: '' });
  const [manualLabel, setManualLabel] = useState('');
  const [manualLat, setManualLat] = useState('');
  const [manualLng, setManualLng] = useState('');
  const autoLocated = useState(() => ({ done: false }))[0];

  const [form, setForm] = useState(() => ({
    ...emptyForm,
    name: user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
  }));

  const selectedAddress = useMemo(
    () => savedAddresses.find((address) => address.id === selectedAddressId),
    [savedAddresses, selectedAddressId],
  );

  const groceryOrder = useMemo(
    () => isGroceryOrder(lines, categories),
    [lines, categories],
  );
  const pickupStore = useMemo(
    () => pickupLocationFor(lines, categories),
    [lines, categories],
  );

  const captureLocation = async (silent = false) => {
    setLocStatus({ state: 'loading', message: 'Getting your exact GPS location…' });
    try {
      const loc = await getPreciseLocation();
      setDeliveryLocation(loc);
      setLocStatus({
        state: 'ok',
        message: `Exact GPS location saved (±${loc.accuracy || 0} m).`,
      });
      return loc;
    } catch (err) {
      if (silent) {
        // Do not leave the customer with no coordinates: silently use an
        // approximate network location until they choose a better option.
        const approx = await getApproximateLocationByIp().catch(() => null);
        if (approx) {
          setDeliveryLocation(approx);
          setLocStatus({
            state: 'idle',
            message: `Approximate network location saved (${approx.label}). Tap “Use my exact location” for GPS.`,
          });
        }
        return null;
      }
      setLocStatus({ state: 'error', message: formatLocationError(err) });
      return null;
    }
  };

  const useNetworkLocation = async () => {
    setLocStatus({ state: 'loading', message: 'Finding your approximate network location…' });
    const approx = await getApproximateLocationByIp();
    if (approx) {
      setDeliveryLocation(approx);
      setLocStatus({
        state: 'ok',
        message: `Approximate network location saved (${approx.label}, ±${approx.accuracy} m).`,
      });
    } else {
      setLocStatus({
        state: 'error',
        message: 'Network location unavailable. Pick a nearby landmark or enter coordinates below.',
      });
    }
  };

  const selectManualLocation = (label) => {
    const loc = manualLocationByLabel(label);
    if (loc) {
      setManualLabel(label);
      setDeliveryLocation(loc);
      setLocStatus({ state: 'ok', message: `Pinned near ${label}.` });
    }
  };

  const applyManualCoords = () => {
    const loc = manualLocationFromCoords(manualLat, manualLng, manualLabel || 'Manual coordinates');
    if (!loc) {
      setLocStatus({ state: 'error', message: 'Enter valid latitude and longitude numbers.' });
      return;
    }
    setDeliveryLocation(loc);
    setLocStatus({ state: 'ok', message: 'Manual coordinates saved with your order.' });
  };

  useEffect(() => {
    if (lines.length === 0 || autoLocated.done) return undefined;
    autoLocated.done = true;
    void captureLocation(true);
    return undefined;
  }, [lines.length, autoLocated]);

  if (lines.length === 0) {
    return <Navigate to="/cart" replace />;
  }

  const update = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const validate = () => {
    const email = (form.email || user?.email || '').trim();
    if (!email) return 'Enter your email address to receive the order confirmation.';
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) {
      return 'Enter a valid email address.';
    }
    if (fulfillment === 'delivery') {
      if (!useNewAddress && selectedAddress) {
        if (!selectedAddress.name?.trim() || !isValidPhone(selectedAddress.phone)) {
          return 'This saved address is missing a valid receiver name or phone number. Please add a new address.';
        }
      } else {
        if (form.name.trim().length < 2) return 'Please enter the receiver’s full name.';
        if (!isValidPhone(form.phone)) return 'Enter a valid 10-digit mobile number.';
        if (form.line1.trim().length < 5) return 'Please enter your house or street address.';
        if (!/^\d{6}$/.test(form.pincode.trim())) return 'Enter a valid 6-digit pincode.';
        if (!store.areas.includes(form.area)) return 'Please choose a delivery area.';
      }
    } else {
      if (form.name.trim().length < 2) return 'Please enter your name for the pickup order.';
      if (!isValidPhone(form.phone)) return 'Enter a valid 10-digit mobile number.';
    }
    if (!agreed) return 'Please accept the order and pickup/delivery terms.';
    return '';
  };

  const placeOrder = (event) => {
    event.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }
    setError('');
    setBusy(true);

    const outOfStock = lines.find((line) => line.qty > line.stock);
    if (outOfStock) {
      setBusy(false);
      setError(`Only ${outOfStock.stock} units of ${outOfStock.name} are available. Please update your cart.`);
      return;
    }

    const contactName = form.name.trim();
    const contactPhone = form.phone.trim();

    const address =
      fulfillment === 'pickup'
        ? {
            label: 'Store pickup',
            name: contactName,
            phone: contactPhone,
            line1: pickupStore.line1,
            area: pickupStore.area,
            city: pickupStore.city,
            pincode: pickupStore.pincode,
            storeName: pickupStore.name,
          }
        : useNewAddress
          ? {
              label: form.label || 'Home',
              name: contactName,
              phone: contactPhone,
              line1: form.line1.trim(),
              line2: form.line2.trim(),
              landmark: form.landmark.trim(),
              area: form.area,
              city: 'Shravasti',
              pincode: form.pincode.trim(),
            }
          : { ...selectedAddress };

    const customer = {
      name: address.name || contactName,
      phone: address.phone || contactPhone,
      email: (form.email || user?.email || '').trim(),
    };

    try {
      const order = createOrder({
        userId: user?.id || null,
        customer,
        address,
        items: lines,
        totals: bill,
        payment,
        orderNote: orderNote.trim(),
        fulfillment: fulfillment === 'pickup' ? 'Pickup' : 'Delivery',
        pickupStore: fulfillment === 'pickup' ? pickupStore : null,
        deliveryLocation,
        isGroceryOrder: groceryOrder,
        tax: bill.tax,
      });

      lines.forEach((line) => {
        updateProduct(line.id, { stock: Math.max(0, line.stock - line.qty) });
      });

      if (user && fulfillment === 'delivery' && useNewAddress && saveAddress) {
        try {
          addAddress(address);
        } catch {
          /* address saving is best-effort */
        }
      }

      clear();
      notify(`Order ${order.id} placed successfully.`);
      // One Google Apps Script call sends both the customer confirmation and
      // the store owner alert from shopshravasti@gmail.com. Never block checkout.
      void sendOrderConfirmation(order).catch((error) => {
        console.warn('Order emails failed:', error);
      });
      // SMS order confirmation on the registered mobile number.
      void sendOrderSMS(order).catch((error) => {
        console.warn('Order SMS failed:', error);
      });
      navigate(`/order-success/${order.id}`, { replace: true });
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-banner page-banner--slim">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/cart">Cart</Link>
            <span aria-hidden="true">/</span>
            <span>Checkout</span>
          </nav>
          <div className="page-banner__row">
            <div>
              <h1>Checkout</h1>
              <p>Choose how you&rsquo;d like to get your order and share your exact location.</p>
            </div>
            <span className="checkout-secure">
              <Icon name="shield" size={16} /> Secure checkout
            </span>
          </div>
        </div>
      </div>

      <form className="container checkout-layout section section--flush" onSubmit={placeOrder} noValidate>
        <div className="checkout-main">
          {!user && (
            <div className="checkout-guest-banner">
              <Icon name="user" size={20} />
              <div>
                <strong>Checking out as a guest</strong>
                <p>
                  You can place this order without an account. Order updates will be
                  shared on the phone number below.
                </p>
              </div>
              <Link to="/login?next=/checkout" className="btn btn--outline btn--sm">
                Log in instead
              </Link>
            </div>
          )}

          <section className="checkout-card">
            <div className="checkout-card__head">
              <span className="step-badge">1</span>
              <div>
                <h2>Contact details</h2>
                <p>We&rsquo;ll use these for order updates and pickup/delivery calls.</p>
              </div>
            </div>

            <div className="form-row">
              <label className="field">
                <span>Full name</span>
                <input
                  type="text"
                  value={fulfillment === 'pickup' || useNewAddress ? form.name : selectedAddress?.name || ''}
                  onChange={update('name')}
                  placeholder="Your full name"
                  autoComplete="name"
                  disabled={fulfillment === 'delivery' && !useNewAddress}
                  required
                />
              </label>
              <label className="field">
                <span>Mobile number</span>
                <input
                  type="tel"
                  value={fulfillment === 'pickup' || useNewAddress ? form.phone : selectedAddress?.phone || ''}
                  onChange={update('phone')}
                  placeholder="10-digit mobile"
                  autoComplete="tel"
                  inputMode="numeric"
                  disabled={fulfillment === 'delivery' && !useNewAddress}
                  required
                />
              </label>
            </div>
            <label className="field">
              <span>Email (required, for your order confirmation)</span>
              <input
                type="email"
                value={form.email}
                onChange={update('email')}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </label>
          </section>

          <section className="checkout-card">
            <div className="checkout-card__head">
              <span className="step-badge">2</span>
              <div>
                <h2>How would you like your order?</h2>
                <p>Pick it up from our nearest store, or get it delivered to your doorstep.</p>
              </div>
            </div>

            <div className="fulfillment-options">
              <label
                className={`fulfillment-option${fulfillment === 'pickup' ? ' is-selected' : ''}`}
              >
                <input
                  type="radio"
                  name="fulfillment"
                  value="pickup"
                  checked={fulfillment === 'pickup'}
                  onChange={() => setFulfillment('pickup')}
                />
                <span className="fulfillment-option__icon" aria-hidden="true">
                  <Icon name="home" size={22} />
                </span>
                <span className="fulfillment-option__body">
                  <strong>Pick from Our Store, Near to you</strong>
                  <span className="fulfillment-option__tag tag tag--green">FREE · Ready in minutes</span>
                  <span className="fulfillment-option__address">
                    {pickupStore.address}
                  </span>
                  <a
                    className="fulfillment-option__map"
                    href={pickupStore.mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <Icon name="pin" size={13} /> View store on map
                  </a>
                </span>
              </label>

              <label
                className={`fulfillment-option${fulfillment === 'delivery' ? ' is-selected' : ''}`}
              >
                <input
                  type="radio"
                  name="fulfillment"
                  value="delivery"
                  checked={fulfillment === 'delivery'}
                  onChange={() => setFulfillment('delivery')}
                />
                <span className="fulfillment-option__icon" aria-hidden="true">
                  <Icon name="truck" size={22} />
                </span>
                <span className="fulfillment-option__body">
                  <strong>Home delivery</strong>
                  <span className="fulfillment-option__tag tag">15-minute local delivery</span>
                  <span className="fulfillment-option__address">
                    We&rsquo;ll bring your order to your exact location in Shravasti.
                  </span>
                </span>
              </label>
            </div>

            {fulfillment === 'delivery' && (
              <div className="checkout-address-block">
                {savedAddresses.length > 0 && (
                  <div className="saved-addresses">
                    {savedAddresses.map((address) => (
                      <label
                        key={address.id}
                        className={`address-option${
                          !useNewAddress && selectedAddressId === address.id ? ' is-selected' : ''
                        }`}
                      >
                        <input
                          type="radio"
                          name="savedAddress"
                          checked={!useNewAddress && selectedAddressId === address.id}
                          onChange={() => {
                            setSelectedAddressId(address.id);
                            setUseNewAddress(false);
                          }}
                        />
                        <span className="address-option__body">
                          <strong>
                            {address.label} · {address.name}
                          </strong>
                          <span>
                            {address.line1}
                            {address.line2 ? `, ${address.line2}` : ''}
                            {address.landmark ? `, near ${address.landmark}` : ''}
                          </span>
                          <span>
                            {address.area}, {address.city} — {address.pincode}
                          </span>
                          <span className="muted small">{address.phone}</span>
                        </span>
                      </label>
                    ))}
                    <button
                      type="button"
                      className={`address-option address-option--new${
                        useNewAddress ? ' is-selected' : ''
                      }`}
                      onClick={() => setUseNewAddress(true)}
                    >
                      <span className="address-option__plus" aria-hidden="true">
                        +
                      </span>
                      <span>
                        <strong>Deliver to a new address</strong>
                        <span className="muted small">Add another location in Shravasti</span>
                      </span>
                    </button>
                  </div>
                )}

                {useNewAddress && (
                  <div className="address-form">
                    <div className="form-row form-row--three">
                      <label className="field">
                        <span>Address label</span>
                        <select value={form.label} onChange={update('label')}>
                          <option>Home</option>
                          <option>Work</option>
                          <option>Other</option>
                        </select>
                      </label>
                      <label className="field field--wide">
                        <span>House / building, street</span>
                        <input
                          type="text"
                          value={form.line1}
                          onChange={update('line1')}
                          placeholder="e.g. 14, Buddha Vihar Road"
                          autoComplete="address-line1"
                          required
                        />
                      </label>
                    </div>

                    <div className="form-row">
                      <label className="field">
                        <span>Area / locality (optional)</span>
                        <input
                          type="text"
                          value={form.line2}
                          onChange={update('line2')}
                          placeholder="e.g. Near Pakki Talab"
                          autoComplete="address-line2"
                        />
                      </label>
                      <label className="field">
                        <span>Landmark (optional)</span>
                        <input
                          type="text"
                          value={form.landmark}
                          onChange={update('landmark')}
                          placeholder="e.g. Opposite Jetavana gate"
                        />
                      </label>
                    </div>

                    <div className="form-row">
                      <label className="field">
                        <span>Delivery area</span>
                        <select value={form.area} onChange={update('area')}>
                          {store.areas.map((area) => (
                            <option key={area}>{area}</option>
                          ))}
                        </select>
                      </label>
                      <label className="field">
                        <span>Pincode</span>
                        <input
                          type="text"
                          value={form.pincode}
                          onChange={update('pincode')}
                          placeholder="271805"
                          inputMode="numeric"
                          maxLength={6}
                          autoComplete="postal-code"
                          required
                        />
                      </label>
                    </div>

                    <p className="muted small">
                      City: Shravasti, Uttar Pradesh · We currently deliver only within
                      Shravasti district.
                    </p>

                    {user && (
                      <label className="check-row">
                        <input
                          type="checkbox"
                          checked={saveAddress}
                          onChange={(event) => setSaveAddress(event.target.checked)}
                        />
                        <span>Save this address to my account</span>
                      </label>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="location-capture">
              <div className="location-capture__head">
                <div>
                  <strong>Your exact location</strong>
                  <p>
                    We save your live GPS coordinates with the order so our store can
                    find you quickly and accurately. If GPS is unavailable, choose a
                    nearby landmark below — your order still gets a map pin.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn--outline btn--sm"
                  onClick={() => captureLocation(false)}
                  disabled={locStatus.state === 'loading'}
                >
                  <Icon name="pin" size={16} />{' '}
                  {locStatus.state === 'loading'
                    ? 'Getting location…'
                    : deliveryLocation
                      ? 'Update exact GPS location'
                      : 'Use my exact location'}
                </button>
              </div>
              {locStatus.message && (
                <p className={`location-capture__status is-${locStatus.state}`} role="status">
                  {locStatus.message}
                </p>
              )}
              {deliveryLocation && (
                <div className="location-capture__saved">
                  <span className="tag tag--green">{locationSourceLabel(deliveryLocation)}</span>
                  <a
                    className="location-capture__link"
                    href={deliveryLocation.mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Saved location: {deliveryLocation.lat.toFixed(6)}, {deliveryLocation.lng.toFixed(6)}
                    {deliveryLocation.accuracy ? ` (±${deliveryLocation.accuracy} m)` : ''} · View on map
                  </a>
                </div>
              )}
              <div className="location-capture__fallbacks">
                <button
                  type="button"
                  className="text-link location-capture__alt"
                  onClick={useNetworkLocation}
                  disabled={locStatus.state === 'loading'}
                >
                  Use approximate network location
                </button>
                <label className="field field--sm">
                  <span>Or pick a nearby landmark / area</span>
                  <select
                    value={manualLabel}
                    onChange={(event) => {
                      const label = event.target.value;
                      if (!label) {
                        setManualLabel('');
                        return;
                      }
                      selectManualLocation(label);
                    }}
                  >
                    <option value="">Choose a place…</option>
                    {MANUAL_LOCATIONS.map((place) => (
                      <option key={place.label} value={place.label}>
                        {place.label}
                      </option>
                    ))}
                  </select>
                </label>
                {fulfillment === 'delivery' && !deliveryLocation && (
                  <button
                    type="button"
                    className="text-link location-capture__alt"
                    onClick={() => {
                      const loc = areaLocation(form.area);
                      setDeliveryLocation(loc);
                      setLocStatus({ state: 'ok', message: `Pinned ${form.area} area centre.` });
                    }}
                  >
                    Pin {form.area} area centre
                  </button>
                )}
                <div className="location-capture__coords">
                  <label className="field field--sm">
                    <span>Latitude (optional)</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={manualLat}
                      onChange={(event) => setManualLat(event.target.value)}
                      placeholder="27.506801"
                    />
                  </label>
                  <label className="field field--sm">
                    <span>Longitude (optional)</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={manualLng}
                      onChange={(event) => setManualLng(event.target.value)}
                      placeholder="82.019301"
                    />
                  </label>
                  <button
                    type="button"
                    className="btn btn--outline btn--sm"
                    onClick={applyManualCoords}
                  >
                    Save pin
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section className="checkout-card">
            <div className="checkout-card__head">
              <span className="step-badge">3</span>
              <div>
                <h2>Delivery &amp; payment</h2>
                <p>Instant delivery, paid your way.</p>
              </div>
            </div>

            <div className="delivery-window">
              <span className="delivery-window__icon" aria-hidden="true">
                <Icon name="clock" size={22} />
              </span>
              <div>
                <strong>
                  {fulfillment === 'pickup'
                    ? 'Pickup ready in about 15 minutes'
                    : 'Instant delivery · about 15 minutes'}
                </strong>
                <p>
                  {fulfillment === 'pickup'
                    ? `Collect from ${pickupStore.name}. Store hours: ${store.hours}.`
                    : `Our rider will call before arriving. Store hours: ${store.hours}.`}
                </p>
              </div>
              <span className="tag tag--green">Fastest</span>
            </div>

            <fieldset className="payment-options">
              <legend>Payment method</legend>
              <label className={`payment-option${payment === 'Cash on Delivery' ? ' is-selected' : ''}`}>
                <input
                  type="radio"
                  name="payment"
                  value="Cash on Delivery"
                  checked={payment === 'Cash on Delivery'}
                  onChange={(event) => setPayment(event.target.value)}
                />
                <span className="payment-option__icon" aria-hidden="true">
                  💵
                </span>
                <span>
                  <strong>Cash on delivery</strong>
                  <small>Pay the store or rider when your order arrives.</small>
                </span>
              </label>
              <label className={`payment-option${payment === 'UPI on Delivery' ? ' is-selected' : ''}`}>
                <input
                  type="radio"
                  name="payment"
                  value="UPI on Delivery"
                  checked={payment === 'UPI on Delivery'}
                  onChange={(event) => setPayment(event.target.value)}
                />
                <span className="payment-option__icon" aria-hidden="true">
                  📱
                </span>
                <span>
                  <strong>UPI on delivery</strong>
                  <small>Scan the QR — GPay, PhonePe, Paytm.</small>
                </span>
              </label>
            </fieldset>

            <label className="field">
              <span>Order note for the store (optional)</span>
              <textarea
                rows={2}
                value={orderNote}
                onChange={(event) => setOrderNote(event.target.value)}
                placeholder="e.g. Please pack separately, or ring the bell twice."
              />
            </label>
          </section>

          {error && (
            <div className="form-alert form-alert--lg" role="alert">
              <Icon name="alert" size={18} /> {error}
            </div>
          )}
        </div>

        <aside className="bill-card checkout-summary">
          <h2>Your order</h2>
          <ul className="summary-items">
            {lines.map((item) => (
              <li key={item.lineKey}>
                <span className="summary-items__emoji" aria-hidden="true">
                  {item.emoji}
                </span>
                <span className="summary-items__name">
                  {item.name}
                  <small>
                    {item.size ? `Size ${item.size} · ` : ''}Qty {item.qty}
                  </small>
                </span>
                <strong>{formatMoney(item.price * item.qty)}</strong>
              </li>
            ))}
          </ul>

          <Link to="/cart" className="text-link summary-edit">
            Edit cart <Icon name="edit" size={13} />
          </Link>

          <dl className="bill-lines">
            <div>
              <dt>Subtotal</dt>
              <dd>{formatMoney(bill.subtotal)}</dd>
            </div>
            <div className="bill-lines__save">
              <dt>Inclusive of GST ({bill.tax?.isInterState ? 'IGST' : 'CGST + SGST'})</dt>
              <dd>{formatMoney(bill.tax?.totalGst || 0)}</dd>
            </div>
            <div>
              <dt>{fulfillment === 'pickup' ? 'Store pickup' : 'Delivery'}</dt>
              <dd>
                {fulfillment === 'pickup' || bill.deliveryFee === 0 ? (
                  <span className="free-tag">FREE</span>
                ) : (
                  formatMoney(bill.deliveryFee)
                )}
              </dd>
            </div>
          </dl>

          <div className="bill-total">
            <span>To pay</span>
            <strong>
              {formatMoney(fulfillment === 'pickup' ? bill.subtotal : bill.total)}
            </strong>
          </div>
          {bill.savings > 0 && (
            <p className="bill-savings">
              Total savings: {formatMoney(bill.savings)}
            </p>
          )}

          <label className="check-row check-row--terms">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(event) => setAgreed(event.target.checked)}
            />
            <span>
              I confirm my {fulfillment === 'pickup' ? 'pickup store' : 'address'} and agree
              to pay{' '}
              {formatMoney(fulfillment === 'pickup' ? bill.subtotal : bill.total)} on
              delivery.
            </span>
          </label>

          <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={busy}>
            {busy
              ? 'Placing order…'
              : `${fulfillment === 'pickup' ? 'Place pickup order' : 'Place order'} · ${formatMoney(
                  fulfillment === 'pickup' ? bill.subtotal : bill.total,
                )}`}
          </button>

          <div className="bill-assurance">
            <span>
              <Icon name="shield" size={15} /> No hidden charges
            </span>
            <span>
              <Icon name="phone" size={15} /> Call support
            </span>
          </div>
        </aside>
      </form>
    </>
  );
}
