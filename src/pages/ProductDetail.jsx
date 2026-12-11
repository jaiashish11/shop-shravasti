import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icons';
import ProductCard from '../components/ProductCard';
import QuantityStepper from '../components/QuantityStepper';
import { useCart } from '../context/CartContext';
import { useProducts } from '../context/ProductsContext';
import { useToast } from '../context/ToastContext';
import { getCategory } from '../data/categories';
import { store } from '../data/store';
import { discountPercent, formatMoney } from '../lib/format';

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { products } = useProducts();
  const { addItem, qtyFor, setQty } = useCart();
  const { notify } = useToast();

  const product = products.find((item) => item.id === id);
  const [size, setSize] = useState('');
  const [qty, setLocalQty] = useState(1);

  useEffect(() => {
    setSize(product?.sizes?.[0] || '');
    setLocalQty(1);
  }, [product]);

  const related = useMemo(() => {
    if (!product) return [];
    return products
      .filter((item) => item.category === product.category && item.id !== product.id)
      .slice(0, 4);
  }, [products, product]);

  if (!product) {
    return (
      <div className="container section">
        <EmptyState
          icon="search"
          title="We couldn't find that product"
          text="It may have been removed from the shelf. Explore the full store instead."
          actionLabel="Browse all products"
          actionTo="/shop"
        />
      </div>
    );
  }

  const category = getCategory(product.category);
  const off = discountPercent(product.price, product.mrp);
  const inCart = size ? qtyFor(product.id, size) : qtyFor(product.id);
  const outOfStock = product.stock <= 0;
  const isProperty = product.category === 'realestate';
  const propertyEnquiry = `${store.whatsappUrl}?text=${encodeURIComponent(
    `Namaste! I am interested in "${product.name}" (${product.unit}${product.colour ? `, ${product.colour}` : ''}) listed on Shop Shravasti. Please share more details and a site-visit slot.`,
  )}`;

  const handleAdd = () => {
    if (!size && product.sizes?.length) {
      notify('Please choose a size first.', 'error');
      return;
    }
    addItem(product, size, qty);
    setLocalQty(1);
  };

  const handleBuyNow = () => {
    if (!size && product.sizes?.length) {
      notify('Please choose a size first.', 'error');
      return;
    }
    addItem(product, size, qty);
    navigate('/checkout');
  };

  return (
    <>
      <div className="container">
        <nav className="breadcrumb breadcrumb--page" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link to={`/shop?category=${product.category}`}>{category?.name}</Link>
          <span aria-hidden="true">/</span>
          <span>{product.name}</span>
        </nav>
      </div>

      <section className="container product-detail">
        <div
          className="product-detail__media"
          style={{
            '--tile-tint': category?.tint,
            '--tile-accent': category?.accent,
          }}
        >
          {product.image ? (
            <img
              className="product-detail__image"
              src={product.image}
              alt={product.name}
            />
          ) : (
            <span className="product-detail__emoji" aria-hidden="true">
              {product.emoji}
            </span>
          )}
          <span className="product-detail__arch" aria-hidden="true" />
          <span className="product-detail__category">
            {category?.emoji} {category?.name}
          </span>
          {off > 0 && <span className="badge badge--discount">{off}% off</span>}
          <div className="product-detail__media-note">
            <Icon name="leaf" size={15} />
            {isProperty
              ? 'Verified listing · visit by appointment'
              : product.category === 'souvenirs'
                ? 'Handpicked & packed for travel'
                : 'Stocked fresh in Shravasti'}
          </div>
        </div>

        <div className="product-detail__info">
          <p className="eyebrow">{category?.hindi} · {category?.name}</p>
          <h1>{product.name}</h1>
          <div className="product-detail__meta">
            <span className="rating-pill">
              ★ {product.rating} <span>({product.reviews} reviews)</span>
            </span>
            <span className="muted">{product.unit}</span>
            {product.colour && <span className="muted">{product.colour}</span>}
            {product.traveller && <span className="traveller-tag">Traveller favourite</span>}
          </div>

          <div className="product-detail__price">
            <span className="product-detail__now">{formatMoney(product.price)}</span>
            {product.mrp > product.price && (
              <>
                <span className="product-detail__was">{formatMoney(product.mrp)}</span>
                <span className="product-detail__save">
                  You save {formatMoney(product.mrp - product.price)}
                </span>
              </>
            )}
          </div>
          <p className="fineprint">
            {isProperty
              ? 'Price negotiable · registry & mutation support · site visit by appointment'
              : 'Inclusive of all taxes · Delivery calculated at checkout'}
          </p>

          <p className="product-detail__desc">{product.desc}</p>

          {product.sizes?.length > 0 && (
            <fieldset className="size-picker">
              <legend>Choose a size</legend>
              <div className="size-picker__options">
                {product.sizes.map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={`size-option${size === option ? ' is-active' : ''}`}
                    onClick={() => setSize(option)}
                    aria-pressed={size === option}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {!isProperty && (
            <div className="product-detail__stock">
              {outOfStock ? (
                <span className="stock-note stock-note--out">Out of stock</span>
              ) : product.stock <= 5 ? (
                <span className="stock-note stock-note--low">
                  Hurry — only {product.stock} left in store
                </span>
              ) : (
                <span className="stock-note stock-note--in">
                  <Icon name="check" size={14} /> In stock, ready to pack
                </span>
              )}
            </div>
          )}

          <div className="product-detail__actions">
            {isProperty ? (
              <>
                <a
                  className="btn btn--primary btn--lg"
                  href={propertyEnquiry}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Icon name="whatsapp" size={18} /> Enquire on WhatsApp
                </a>
                <a className="btn btn--ghost btn--lg" href={`tel:${store.phoneHref}`}>
                  <Icon name="phone" size={16} /> Call the store
                </a>
              </>
            ) : inCart > 0 ? (
              <div className="in-cart-row">
                <QuantityStepper
                  value={inCart}
                  label={product.name}
                  onIncrease={() => setQty(size ? `${product.id}::${size}` : product.id, inCart + 1)}
                  onDecrease={() => setQty(size ? `${product.id}::${size}` : product.id, inCart - 1)}
                />
                <Link to="/cart" className="btn btn--outline">
                  Go to cart <Icon name="arrow" size={15} />
                </Link>
              </div>
            ) : (
              <>
                <div className="qty-add">
                  <span className="muted small">Qty</span>
                  <QuantityStepper
                    value={qty}
                    label={product.name}
                    onIncrease={() => setLocalQty((value) => Math.min(value + 1, product.stock))}
                    onDecrease={() => setLocalQty((value) => Math.max(value - 1, 1))}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn--primary btn--lg"
                  onClick={handleAdd}
                  disabled={outOfStock}
                >
                  <Icon name="cart" size={18} /> Add to cart
                </button>
                <button
                  type="button"
                  className="btn btn--ghost btn--lg"
                  onClick={handleBuyNow}
                  disabled={outOfStock}
                >
                  Buy now
                </button>
              </>
            )}
          </div>

          <div className="product-detail__assurances">
            {isProperty ? (
              <>
                <div>
                  <Icon name="shield" size={20} />
                  <span>
                    <strong>Clear title</strong>
                    <small>Documents verified</small>
                  </span>
                </div>
                <div>
                  <Icon name="pin" size={20} />
                  <span>
                    <strong>Site visit</strong>
                    <small>By appointment</small>
                  </span>
                </div>
                <div>
                  <Icon name="home" size={20} />
                  <span>
                    <strong>Registry support</strong>
                    <small>End-to-end help</small>
                  </span>
                </div>
              </>
            ) : (
              <>
                <div>
                  <Icon name="clock" size={20} />
                  <span>
                    <strong>{store.deliveryPromise} delivery</strong>
                    <small>In and around Shravasti</small>
                  </span>
                </div>
                <div>
                  <Icon name="shield" size={20} />
                  <span>
                    <strong>Cash on delivery</strong>
                    <small>Or pay by UPI</small>
                  </span>
                </div>
                <div>
                  <Icon name="package" size={20} />
                  <span>
                    <strong>Easy replacement</strong>
                    <small>7 days on clothes &amp; toys</small>
                  </span>
                </div>
              </>
            )}
          </div>

          {product.category === 'souvenirs' && (
            <div className="gift-note">
              <span aria-hidden="true">🎁</span>
              <div>
                <strong>Travelling with this?</strong>
                <p>
                  Add a note at checkout and we&rsquo;ll gift-wrap it and pack it for
                  your journey home.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="container section">
        <div className="info-grid">
          <article className="info-card">
            <h2>About this property</h2>
            <p>{product.desc}</p>
            <ul className="tick-list">
              <li>Listed by Shop Shravasti, Katra Bazar, Shravasti.</li>
              <li>{product.unit}{product.colour ? ` · ${product.colour}` : ''}.</li>
              <li>Site visits available during {store.hours}.</li>
            </ul>
          </article>
          <article className="info-card">
            <h2>Buying &amp; paperwork</h2>
            <ul className="tick-list">
              <li>Clear title and revenue records checked before listing.</li>
              <li>Registry, mutation and khata transfer support available.</li>
              <li>Token amount and payment schedule discussed on enquiry.</li>
              <li>Local advocate coordination can be arranged on request.</li>
              <li>Call or WhatsApp us to book a site visit.</li>
            </ul>
          </article>
        </div>
      </section>

      {related.length > 0 && (
        <section className="container section section--tight">
          <div className="section-head">
            <div>
              <p className="eyebrow">You may also like</p>
              <h2>More from {category?.name}</h2>
            </div>
            <Link to={`/shop?category=${product.category}`} className="text-link">
              View category <Icon name="arrow" size={15} />
            </Link>
          </div>
          <div className="product-grid product-grid--four">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} compact />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
