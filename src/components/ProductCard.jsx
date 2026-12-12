import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useCategories } from '../context/CategoriesContext';
import { discountPercent, formatMoney } from '../lib/format';
import Icon from './Icons';
import QuantityStepper from './QuantityStepper';

export default function ProductCard({ product, compact = false }) {
  const { addItem, qtyFor, setQty } = useCart();
  const { getCategory } = useCategories();
  const category = getCategory(product.category);
  const qty = qtyFor(product.id);
  const off = discountPercent(product.price, product.mrp);
  const requiresSize = Boolean(product.sizes?.length);
  const isProperty = product.category === 'realestate';
  const isHotel = product.category === 'hotel';
  const isEnquiry = isProperty || isHotel;

  const tintStyle = useMemo(
    () => ({
      '--tile-tint': category?.tint || '#f4ecdd',
      '--tile-accent': category?.accent || '#6b1522',
    }),
    [category],
  );

  const label = product.badge || (product.popular ? 'Bestseller' : product.new ? 'New' : '');

  return (
    <article className={`product-card${compact ? ' product-card--compact' : ''}`}>
      <Link
        to={`/product/${product.id}`}
        className="product-card__media"
        style={tintStyle}
        aria-label={`View ${product.name}`}
      >
        {product.image ? (
          <img
            className="product-card__image"
            src={product.image}
            alt={product.name}
            loading="lazy"
          />
        ) : (
          <span className="product-card__emoji" aria-hidden="true">
            {product.emoji}
          </span>
        )}
        <span className="product-card__arch" aria-hidden="true" />
        {off > 0 && <span className="badge badge--discount">{off}% off</span>}
        {label && !off && <span className="badge badge--soft">{label}</span>}
        {!isEnquiry && product.stock <= 5 && product.stock > 0 && (
          <span className="badge badge--low">Only {product.stock} left</span>
        )}
      </Link>

      <div className="product-card__body">
        <p className="product-card__unit">
          {product.unit}
          {product.colour ? ` · ${product.colour}` : ''}
        </p>
        <h3 className="product-card__title">
          <Link to={`/product/${product.id}`}>{product.name}</Link>
        </h3>
        <div className="product-card__rating">
          <span className="product-card__star" aria-hidden="true">
            ★
          </span>
          {product.rating}
          <span className="muted">({product.reviews})</span>
          {product.traveller && <span className="traveller-tag">Traveller pick</span>}
        </div>

        <div className="product-card__footer">
          <div className="price">
            <span className="price__now">{formatMoney(product.price)}</span>
            {product.mrp > product.price && (
              <span className="price__was">{formatMoney(product.mrp)}</span>
            )}
          </div>

          {isEnquiry ? (
            <Link className="btn btn--outline btn--sm" to={`/product/${product.id}`}>
              {isHotel ? 'View & book' : 'View property'}
            </Link>
          ) : product.stock <= 0 ? (
            <span className="btn btn--disabled btn--sm">Out of stock</span>
          ) : qty > 0 ? (
            <QuantityStepper
              value={qty}
              label={product.name}
              onIncrease={() => setQty(product.id, qty + 1)}
              onDecrease={() => setQty(product.id, qty - 1)}
            />
          ) : requiresSize ? (
            <Link className="btn btn--outline btn--sm" to={`/product/${product.id}`}>
              Select size
            </Link>
          ) : (
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() => addItem(product)}
            >
              <Icon name="plus" size={14} /> Add
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
