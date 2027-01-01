import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import CategoryIcon from '../components/CategoryIcon';
import Icon from '../components/Icons';
import ProductCard from '../components/ProductCard';
import QuantityStepper from '../components/QuantityStepper';
import { useCart } from '../context/CartContext';
import { useCategories } from '../context/CategoriesContext';
import { useProducts } from '../context/ProductsContext';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { useToast } from '../context/ToastContext';
import { store } from '../data/store';
import { discountPercent, formatMoney } from '../lib/format';
import { retailModeFor, specRows } from '../lib/retail';
import { SITE, useJsonLd, useSeo } from '../lib/seo';
import { resolveSubcategory, subcategoryHref } from '../lib/subcategories';

const removeDeliveryCopy = (text) =>
  String(text || '')
    .replace(/[,.]?\s*available for (?:quick |local )?delivery in Shravasti\.?/gi, '')
    .replace(/[,.]?\s*(?:with |for )?local delivery\.?/gi, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,])/g, '$1')
    .trim();

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { products } = useProducts();
  const { deliveryEnabled, prepaidUpiEnabled } = useStoreSettings();
  const { getCategory } = useCategories();
  const { addItem, qtyFor, setQty } = useCart();
  const { notify } = useToast();

  const product = products.find((item) => item.id === id);
  const isHidden = Boolean(product?.hidden);
  const seoProduct = isHidden ? null : product;
  const desc = deliveryEnabled ? seoProduct?.desc || '' : removeDeliveryCopy(seoProduct?.desc);
  const categoryForSeo = getCategory(seoProduct?.category);

  useSeo({
    title: seoProduct
      ? `${product.name} - ${product.category === 'realestate'
          ? (product.transactionType === 'Rent' ? 'For Rent' : 'For Sale')
          : 'Buy'} in Shravasti, Ikauna & Nearby`
      : 'Product not found',
    description: seoProduct
      ? `${product.name} (${product.unit}) at ₹${product.price} on Shop Shravasti.${desc ? ` ${desc}` : ''} ${deliveryEnabled ? 'Order online from Katra Bazar, Shravasti with local delivery.' : 'Pick up from our store in Katra Bazar, Shravasti.'}`
      : undefined,
    path: `/product/${id}`,
    image: seoProduct?.image
      ? seoProduct.image.startsWith('http')
        ? seoProduct.image
        : `${SITE}${seoProduct.image}`
      : undefined,
    noIndex: !seoProduct,
  });

  useJsonLd(
    seoProduct
      ? {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: seoProduct.name,
          description: desc || `${seoProduct.name} from Shop Shravasti, Shravasti`,
          image: seoProduct.image
            ? seoProduct.image.startsWith('http')
              ? seoProduct.image
              : `${SITE}${seoProduct.image}`
            : `${SITE}/icons/icon-512.png`,
          brand: { '@type': 'Brand', name: product.brand || 'Shop Shravasti' },
          offers: {
            '@type': 'Offer',
            url: `${SITE}/product/${encodeURIComponent(product.id)}`,
            priceCurrency: 'INR',
            price: seoProduct.price,
            availability:
              product.stock > 0
                ? 'https://schema.org/InStock'
                : 'https://schema.org/OutOfStock',
            seller: { '@type': 'LocalBusiness', name: 'Shop Shravasti' },
          },
        }
      : null,
    'product-schema',
  );

  const [size, setSize] = useState('');
  const [qty, setLocalQty] = useState(1);

  useEffect(() => {
    setSize(product?.sizes?.[0] || '');
    setLocalQty(1);
  }, [product]);

  const related = useMemo(() => {
    if (!product) return [];
    return products
      .filter((item) => !item.hidden && item.category === product.category && item.id !== product.id)
      .slice(0, 4);
  }, [products, product]);

  if (!product || isHidden) {
    return (
      <div className="container section">
        <EmptyState
          icon="search"
          title="We couldn't find that product"
          text="It may be unavailable or hidden from the store. Explore the full store instead."
          actionLabel="Browse all products"
          actionTo="/shop"
        />
      </div>
    );
  }

  const category = getCategory(product.category);
  const subcategory = resolveSubcategory(product, getCategory);
  const off = discountPercent(product.price, product.mrp);
  const inCart = size ? qtyFor(product.id, size) : qtyFor(product.id);
  const outOfStock = product.stock <= 0;
  const isProperty = product.category === 'realestate';
  const isHotel = product.category === 'hotel';
  const isEnquiry = isProperty || isHotel;
  const mode = retailModeFor(product.category, deliveryEnabled);
  const specs = deliveryEnabled
    ? specRows(product)
    : specRows(product).filter(([label]) => label !== 'Delivery window');
  const enquiryLink = `${store.whatsappUrl}?text=${encodeURIComponent(
    isHotel
      ? `Namaste! I would like to book "${product.name}" (${product.unit}) on Shop Shravasti. Please share availability, total price and payment details.`
      : `Namaste! I am interested in "${product.name}" (${product.unit}${product.colour ? `, ${product.colour}` : ''}) listed on Shop Shravasti. Please share more details and a site-visit slot.`,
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
          {subcategory?.id && (
            <>
              <span aria-hidden="true">/</span>
              <Link to={subcategoryHref(product.category, subcategory)}>
                {subcategory.name}
              </Link>
            </>
          )}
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
            <CategoryIcon category={category} className="product-detail__category-icon" />
            {category?.name}
          </span>
          {product.imageCredit && (
            <a
              className="product-detail__credit"
              href={product.imageCreditUrl || product.image}
              target="_blank"
              rel="noreferrer"
              title={`Photo credit: ${product.imageCredit}`}
            >
              Photo: {product.imageCredit}
            </a>
          )}
          {!isEnquiry && off > 0 && <span className="badge badge--discount">{off}% off</span>}
          {isProperty && product.badge && (
            <span className="badge badge--property">{product.badge}</span>
          )}
          <div className="product-detail__media-note">
            <Icon name="leaf" size={15} />
            {isProperty
              ? 'Verified listing · visit by appointment'
              : isHotel
                ? 'Book direct · local support'
                : product.category === 'souvenirs'
                  ? 'Handpicked & packed for travel'
                  : 'Stocked fresh in Shravasti'}
          </div>
        </div>

        <div className="product-detail__info">
          <p className="eyebrow">{category?.hindi} · {category?.name}</p>
          <h1>{product.name}</h1>
          <div className="product-detail__meta">
            {product.reviews > 0 && (
              <span className="rating-pill">
                ★ {product.rating} <span>({product.reviews} reviews)</span>
              </span>
            )}
            <span className="muted">{product.unit}</span>
            {subcategory?.name && (
              subcategory.id ? (
                <Link
                  className="product-detail__subcategory"
                  to={subcategoryHref(product.category, subcategory)}
                >
                  {subcategory.name}
                </Link>
              ) : (
                <span className="product-detail__subcategory">{subcategory.name}</span>
              )
            )}
            {product.colour && <span className="muted">{product.colour}</span>}
            {product.traveller && <span className="traveller-tag">Traveller favourite</span>}
          </div>

          <div className="product-detail__price">
            <span className="product-detail__now">
              {isProperty && product.transactionType === 'Rent'
                ? `${formatMoney(product.price)}/month`
                : formatMoney(product.price)}
            </span>
            {!isEnquiry && product.mrp > product.price && (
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
              ? product.transactionType === 'Rent'
                ? 'Monthly rent · deposit/terms on enquiry · site visit by appointment'
                : 'Price negotiable · registry & mutation support · site visit by appointment'
              : isHotel
                ? 'Best rate when you book direct · free cancellation up to 24 hours'
                : deliveryEnabled
                  ? 'Inclusive of all taxes · Delivery calculated at checkout'
                  : 'Inclusive of all taxes · Store pickup'}
          </p>

          {isProperty && (
            <div className="property-facts" aria-label="Property facts">
              {[
                ['Property type', product.propertyType || subcategory?.name || 'Property'],
                ['Transaction', product.transactionType || '—'],
                ['Configuration', product.bhk || product.unit],
                ['Area', product.area || '—'],
                ['Furnishing', product.furnishing || '—'],
                ['Status', product.possession || '—'],
                ['Posted by', product.postedBy || 'Owner'],
                ['Locality', product.colour || 'Shravasti'],
              ].filter(([, v]) => v && v !== '—').map(([label, value]) => (
                <div key={label} className="property-facts__item">
                  <span className="property-facts__label">{label}</span>
                  <strong className="property-facts__value">{value}</strong>
                </div>
              ))}
            </div>
          )}

          {mode && specs.length > 0 && (
            <div className="retail-specs" aria-label="Product specifications">
              <p className="retail-specs__title">{mode.mode === 'grocery' ? 'Product details' : 'Specifications'}</p>
              <div className="retail-specs__grid">
                {specs.map(([label, value]) => (
                  <div key={label} className="retail-specs__row">
                    <span>{label}</span>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}

          {mode && (
            <div className="retail-promise" aria-label="Store promise">
              {mode.promise.map((item) => (
                <span key={item}>✓ {item}</span>
              ))}
            </div>
          )}

          <p className="product-detail__desc">{desc}</p>

          {product.sizes?.length > 0 && (
            <fieldset className="size-picker">
              <legend>{mode?.mode === 'electronics' ? 'Choose a variant' : 'Choose a size'}</legend>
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

          {!isEnquiry && (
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
            {isEnquiry ? (
              <>
                <a
                  className="btn btn--primary btn--lg"
                  href={enquiryLink}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Icon name="whatsapp" size={18} />{' '}
                  {isHotel ? 'Book on WhatsApp' : 'Enquire on WhatsApp'}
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
            ) : isHotel ? (
              <>
                <div>
                  <Icon name="shield" size={20} />
                  <span>
                    <strong>Best price direct</strong>
                    <small>No booking fee</small>
                  </span>
                </div>
                <div>
                  <Icon name="clock" size={20} />
                  <span>
                    <strong>Free cancellation</strong>
                    <small>Up to 24 hours</small>
                  </span>
                </div>
                <div>
                  <Icon name="phone" size={20} />
                  <span>
                    <strong>Local support</strong>
                    <small>We handle the booking</small>
                  </span>
                </div>
              </>
            ) : (
              <>
                <div>
                  <Icon name="clock" size={20} />
                  <span>
                    <strong>{deliveryEnabled ? `${store.deliveryPromise} delivery` : 'Ready in 15 minutes'}</strong>
                    <small>{deliveryEnabled ? 'In and around Shravasti' : 'For store pickup at Katra Bazar'}</small>
                  </span>
                </div>
                <div>
                  <Icon name="shield" size={20} />
                  <span>
                    <strong>
                      {deliveryEnabled
                        ? prepaidUpiEnabled
                          ? 'Cash / UPI on delivery'
                          : 'Cash on delivery'
                        : 'Pay at store'}
                    </strong>
                    <small>{prepaidUpiEnabled ? 'Or pay by UPI' : 'Cash only'}</small>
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
          {isProperty ? (
            <>
              <article className="info-card">
                <h2>Property overview</h2>
                <p>{desc}</p>
                <ul className="tick-list">
                  <li>{[product.bhk, product.area, product.propertyType].filter(Boolean).join(' · ') || product.unit}{product.colour ? ` · ${product.colour}` : ''}.</li>
                  <li>{product.transactionType === 'Rent' ? `Monthly rent ${formatMoney(product.price)} (negotiable).` : `Expected price ${formatMoney(product.price)} (negotiable).`}</li>
                  <li>Listed by {product.postedBy || 'owner'} via Shop Shravasti, Katra Bazar.</li>
                  <li>Site visits available during {store.hours}.</li>
                </ul>
              </article>
              <article className="info-card">
                <h2>{product.transactionType === 'Rent' ? 'Rent & enquiry' : 'Buying & paperwork'}</h2>
                <ul className="tick-list">
                  {product.transactionType === 'Rent' ? (
                    <>
                      <li>Rent, deposit and move-in date confirmed on enquiry.</li>
                      <li>Owner/agent contact shared after verification.</li>
                      <li>Visit the property before paying any token amount.</li>
                      <li>Local support from Shop Shravasti for scheduling.</li>
                    </>
                  ) : (
                    <>
                      <li>Clear title and revenue records checked before listing.</li>
                      <li>Registry, mutation and khata transfer support available.</li>
                      <li>Token amount and payment schedule discussed on enquiry.</li>
                      <li>Local advocate coordination can be arranged on request.</li>
                    </>
                  )}
                  <li>Call or WhatsApp us to book a site visit.</li>
                </ul>
              </article>
            </>
          ) : isHotel ? (
            <>
              <article className="info-card">
                <h2>About this stay</h2>
                <p>{desc}</p>
                <ul className="tick-list">
                  <li>{product.unit}{product.colour ? ` · ${product.colour}` : ''}.</li>
                  <li>Booked and confirmed personally by Shop Shravasti.</li>
                  <li>Check-in help available during {store.hours}.</li>
                </ul>
              </article>
              <article className="info-card">
                <h2>Booking &amp; cancellation</h2>
                <ul className="tick-list">
                  <li>Send an enquiry on WhatsApp or call to check live availability.</li>
                  <li>Pay a small advance to confirm; balance at check-in or pickup.</li>
                  <li>Free cancellation up to 24 hours before your booking.</li>
                  <li>ID proof is required for all guests at check-in.</li>
                  <li>Taxi and tour bookings can be bundled with your stay.</li>
                </ul>
              </article>
            </>
          ) : (
            <>
              <article className="info-card">
                <h2>About this product</h2>
                <p>{desc}</p>
                <ul className="tick-list">
                  <li>Sold by Shop Shravasti, Katra Bazar.</li>
                  <li>{product.unit} · MRP inclusive of all taxes.</li>
                  <li>Store pickup available during {store.hours}.</li>
                </ul>
              </article>
              <article className="info-card">
                <h2>{deliveryEnabled ? 'Delivery & care' : 'Pickup & care'}</h2>
                <ul className="tick-list">
                  {deliveryEnabled ? (
                    <>
                      <li>Delivered in about {store.deliveryPromise} within town limits.</li>
                      <li>Free delivery on orders above ₹{store.freeDeliveryAbove}.</li>
                    </>
                  ) : (
                    <li>Collect from our store in Katra Bazar during {store.hours}.</li>
                  )}
                  <li>Unopened grocery items can be returned with the bill.</li>
                  <li>Clothes &amp; toys: 7-day replacement with the bill.</li>
                  <li>Souvenirs: contact us within 24 hours for damage in transit.</li>
                </ul>
              </article>
            </>
          )}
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
