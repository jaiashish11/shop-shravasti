import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useCategories } from '../context/CategoriesContext';
import { useLanguage } from '../context/LanguageContext';
import { discountPercent, formatMoney } from '../lib/format';
import { retailMode } from '../lib/retail';
import { resolveSubcategory, subcategoryHref } from '../lib/subcategories';
import Icon from './Icons';
import QuantityStepper from './QuantityStepper';

function propertyPriceLabel(product) {
  if (product.category !== 'realestate') return formatMoney(product.price);
  return product.transactionType === 'Rent'
    ? `${formatMoney(product.price)}/mo`
    : formatMoney(product.price);
}

function propertyMeta(product) {
  if (product.category !== 'realestate') return null;
  return [product.bhk, product.area, product.furnishing, product.postedBy].filter(
    (v) => v && v !== '—',
  );
}

export default function ProductCard({ product, compact = false }) {
  const { addItem, qtyFor, setQty } = useCart();
  const { getCategory } = useCategories();
  const { t } = useLanguage();
  const category = getCategory(product.category);
  const subcategory = resolveSubcategory(product, getCategory);
  const qty = qtyFor(product.id);
  const requiresSize = Boolean(product.sizes?.length);
  const isProperty = product.category === 'realestate';
  const isHotel = product.category === 'hotel';
  const isEnquiry = isProperty || isHotel;
  const mode = retailMode(product.category);
  const pMeta = propertyMeta(product);
  const off = isEnquiry ? 0 : discountPercent(product.price, product.mrp);
  const retailHighlights = mode
    ? [
        mode.mode === 'grocery' ? product.brand : '',
        mode.mode === 'electronics' ? product.ramStorage || product.modelNumber || product.brand : '',
        mode.mode === 'fashion' ? product.fabric || product.brand : '',
      ].filter(Boolean)
    : [];

  const tintStyle = useMemo(
    () => ({
      '--tile-tint': category?.tint || '#f4ecdd',
      '--tile-accent': category?.accent || '#6b1522',
    }),
    [category],
  );

  const label =
    product.badge ||
    (product.popular
      ? t('product.bestseller')
      : product.new
        ? t('product.new')
        : '');

  return (
    <article className={`product-card${compact ? ' product-card--compact' : ''}`}>
      <Link
        to={`/product/${product.id}`}
        className="product-card__media"
        style={tintStyle}
      >
        <span className="sr-only">{product.name}</span>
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
        {off > 0 && <span className="badge badge--discount">{t('product.off', { n: off })}</span>}
        {label && !off && !isProperty && <span className="badge badge--soft">{label}</span>}
        {isProperty && product.transactionType && (
          <span className={`badge badge--txn badge--txn-${product.transactionType.toLowerCase()}`}>
            {product.transactionType === 'Rent' ? 'FOR RENT' : 'FOR SALE'}
          </span>
        )}
        {isProperty && product.badge && (
          <span className="badge badge--property">{product.badge}</span>
        )}
        {mode?.mode === 'electronics' && (
          <span className="badge badge--assured">✓ Assured</span>
        )}
        {mode?.mode === 'grocery' && (
          <span className={`diet-mark${product.foodType === 'Non-veg' ? ' diet-mark--nonveg' : ''}`}>
            <span aria-hidden="true" />
            <span className="sr-only">{product.foodType === 'Non-veg' ? 'Non-veg' : 'Veg'}</span>
          </span>
        )}
        {!isEnquiry && product.stock <= 5 && product.stock > 0 && (
          <span className="badge badge--low">{t('product.onlyLeft', { n: product.stock })}</span>
        )}
      </Link>

      <div className="product-card__body">
        <p className="product-card__unit">
          {product.unit}
          {product.colour ? ` · ${product.colour}` : ''}
        </p>
        {subcategory?.name && (
          <p className="product-card__subcategory">
            {subcategory.id ? (
              <Link to={subcategoryHref(product.category, subcategory)}>
                {subcategory.name}
              </Link>
            ) : (
              <span>{subcategory.name}</span>
            )}
          </p>
        )}
        <h3 className="product-card__title">
          <Link to={`/product/${product.id}`}>{product.name}</Link>
        </h3>

        {pMeta && pMeta.length > 0 && (
          <div className="product-card__specs" aria-label="Property details">
            {pMeta.map((item) => (
              <span key={item} className="product-card__spec">{item}</span>
            ))}
          </div>
        )}
        {retailHighlights.length > 0 && (
          <div className="product-card__specs" aria-label="Product highlights">
            {retailHighlights.map((item) => (
              <span key={item} className="product-card__spec">{item}</span>
            ))}
          </div>
        )}

        {(product.reviews > 0 || product.traveller) && (
          <div className="product-card__rating">
            {product.reviews > 0 && (
              <>
                <span className="product-card__star" aria-hidden="true">
                  ★
                </span>
                {product.rating}
                <span className="muted">({product.reviews})</span>
              </>
            )}
            {product.traveller && <span className="traveller-tag">{t('product.traveller')}</span>}
          </div>
        )}

        <div className="product-card__footer">
          <div className="price" aria-label={`Price ${propertyPriceLabel(product)}`}>
            <span className="price__now">{propertyPriceLabel(product)}</span>
            {!isEnquiry && product.mrp > product.price && (
              <span className="price__was">{formatMoney(product.mrp)}</span>
            )}
            {isProperty && (
              <span className="price__suffix">
                {product.transactionType === 'Rent' ? 'monthly rent' : 'total price'}
              </span>
            )}
          </div>

          {isEnquiry ? (
            <Link className="btn btn--outline btn--sm" to={`/product/${product.id}`}>
              {isHotel ? t('product.viewBook') : t('product.viewProperty')}
            </Link>
          ) : product.stock <= 0 ? (
            <span className="btn btn--disabled btn--sm">{t('product.outOfStock')}</span>
          ) : qty > 0 ? (
            <QuantityStepper
              value={qty}
              label={product.name}
              onIncrease={() => setQty(product.id, qty + 1)}
              onDecrease={() => setQty(product.id, qty - 1)}
            />
          ) : requiresSize ? (
            <Link className="btn btn--outline btn--sm" to={`/product/${product.id}`}>
              {t('product.selectSize')}
            </Link>
          ) : (
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() => addItem(product)}
            >
              <Icon name="plus" size={14} /> {t('product.add')}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
