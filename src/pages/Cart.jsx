import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icons';
import ProductCard from '../components/ProductCard';
import QuantityStepper from '../components/QuantityStepper';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useProducts } from '../context/ProductsContext';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { store } from '../data/store';
import { formatMoney } from '../lib/format';

export default function Cart() {
  const { user } = useAuth();
  const { lines, count, bill, setQty, removeItem } = useCart();
  const { visibleProducts: products } = useProducts();
  const { deliveryEnabled } = useStoreSettings();

  const suggestions = products.filter((product) => product.popular && product.stock > 0).slice(0, 4);

  if (lines.length === 0) {
    return (
      <div className="container section">
        <EmptyState
          icon="cart"
          title="Your cart is still light"
          text="Add a few essentials, a toy for the little one, or a souvenir from Jetavana."
          actionLabel="Start shopping"
          actionTo="/shop"
        />
      </div>
    );
  }

  return (
    <>
      <div className="page-banner page-banner--slim">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>Shopping cart</span>
          </nav>
          <div className="page-banner__row">
            <div>
              <h1>Your cart</h1>
              <p>
                {count} item{count === 1 ? '' : 's'}, packed by our Katra Bazar store.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="container cart-layout section section--flush">
        <div className="cart-main">
          {deliveryEnabled ? (
            <div className="delivery-progress">
              <div className="delivery-progress__copy">
                <Icon name="truck" size={20} />
                {bill.freeDeliveryGap > 0 ? (
                  <p>
                    Add <strong>{formatMoney(bill.freeDeliveryGap)}</strong> more for free
                    delivery
                  </p>
                ) : (
                  <p>
                    <strong>Free delivery unlocked</strong> — nice choice.
                  </p>
                )}
              </div>
              <div className="delivery-progress__bar">
                <span
                  style={{
                    width: `${Math.min(
                      (bill.subtotal / store.freeDeliveryAbove) * 100,
                      100,
                    )}%`,
                  }}
                />
              </div>
            </div>
          ) : (
            <div className="delivery-progress">
              <div className="delivery-progress__copy">
                <Icon name="pin" size={20} />
                <p>
                  <strong>Free store pickup</strong> — collect from our nearest store in Katra Bazar.
                </p>
              </div>
            </div>
          )}

          <ul className="cart-list">
            {lines.map((item) => (
              <li key={item.lineKey} className="cart-line">
                <Link
                  to={`/product/${item.id}`}
                  className="cart-line__thumb"
                  aria-hidden="true"
                  tabIndex={-1}
                >
                  {item.emoji}
                </Link>
                <div className="cart-line__info">
                  <Link to={`/product/${item.id}`} className="cart-line__name">
                    {item.name}
                  </Link>
                  <p className="muted small">
                    {item.unit}
                    {item.size ? ` · Size ${item.size}` : ''}
                  </p>
                  <p className="cart-line__unit-price">
                    {formatMoney(item.price)}{' '}
                    {item.mrp > item.price && (
                      <span className="price__was">{formatMoney(item.mrp)}</span>
                    )}
                  </p>
                </div>
                <div className="cart-line__controls">
                  <QuantityStepper
                    value={item.qty}
                    label={item.name}
                    onIncrease={() => setQty(item.lineKey, item.qty + 1)}
                    onDecrease={() => setQty(item.lineKey, item.qty - 1)}
                  />
                  <button
                    type="button"
                    className="text-button text-button--danger"
                    onClick={() => removeItem(item.lineKey)}
                  >
                    Remove
                  </button>
                </div>
                <strong className="cart-line__total">
                  {formatMoney(item.price * item.qty)}
                </strong>
              </li>
            ))}
          </ul>

          <div className="cart-note">
            <Icon name="shield" size={18} />
            <p>
              Need something custom? Add a note at checkout — our team will call you
              before packing.
            </p>
          </div>
        </div>

        <aside className="bill-card" aria-label="Order summary">
          <h2>Order summary</h2>

          <dl className="bill-lines">
            <div>
              <dt>Item total</dt>
              <dd>{formatMoney(bill.subtotal)}</dd>
            </div>
            {bill.productSavings > 0 && (
              <div className="bill-lines__save">
                <dt>Product savings</dt>
                <dd>− {formatMoney(bill.productSavings)}</dd>
              </div>
            )}
            <div className="bill-lines__save">
              <dt>Inclusive of GST ({bill.tax?.isInterState ? 'IGST' : 'CGST + SGST'})</dt>
              <dd>{formatMoney(bill.tax?.totalGst || 0)}</dd>
            </div>
            {deliveryEnabled && (
              <div>
                <dt>Delivery fee</dt>
                <dd>
                  {bill.deliveryFee === 0 ? (
                    <span className="free-tag">FREE</span>
                  ) : (
                    formatMoney(bill.deliveryFee)
                  )}
                </dd>
              </div>
            )}
          </dl>

          <div className="bill-total">
            <span>To pay</span>
            <strong>{formatMoney(bill.total)}</strong>
          </div>
          {bill.savings > 0 && (
            <p className="bill-savings">
              You are saving {formatMoney(bill.savings)} on this order
            </p>
          )}

          <Link to="/checkout" className="btn btn--primary btn--block btn--lg">
            Proceed to checkout <Icon name="arrow" size={17} />
          </Link>
          <p className="fineprint fineprint--center">
            {!deliveryEnabled
              ? 'Collect your order from our nearest store.'
              : user
                ? 'Your saved addresses will appear at checkout.'
                : 'No account needed — guest checkout is available.'}
          </p>

          <div className="bill-assurance">
            <span>
              <Icon name="clock" size={15} />{' '}
              {deliveryEnabled ? '15-minute delivery' : 'Ready in about 15 minutes'}
            </span>
            <span>
              <Icon name="shield" size={15} /> Safe &amp; local
            </span>
          </div>
        </aside>
      </div>

      {suggestions.length > 0 && (
        <section className="container section section--tight">
          <div className="section-head">
            <div>
              <p className="eyebrow">Before you go</p>
              <h2>People also add</h2>
            </div>
          </div>
          <div className="product-grid product-grid--four">
            {suggestions.map((product) => (
              <ProductCard key={product.id} product={product} compact />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
