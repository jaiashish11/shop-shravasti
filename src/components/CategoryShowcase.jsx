import { Link } from 'react-router-dom';
import { retailMode } from '../lib/retail';
import { subcategoryHref } from '../lib/subcategories';

/**
 * Blinkit / Flipkart-inspired storefront header for the three retail sections:
 * Grocery, Clothing and Mobile & Electronics.
 */
export default function CategoryShowcase({
  categoryId,
  categoryName,
  subcategories,
  activeSub,
  productCount,
}) {
  const mode = retailMode(categoryId);
  if (!mode) return null;

  const iconFor = (sub, index) =>
    mode.subcategoryIcons[sub.id] || ['✨', '🛍️', '⭐', '🎁'][index % 4];

  const shellHref = (sub) =>
    sub ? subcategoryHref(categoryId, sub) : `/shop?category=${encodeURIComponent(categoryId)}`;

  return (
    <section
      className={`retail-showcase retail-showcase--${mode.mode}`}
      style={{ '--retail-accent': mode.accent }}
      aria-label={`${mode.label} highlights`}
    >
      <div className="retail-showcase__hero">
        <div className="retail-showcase__copy">
          <span className="retail-showcase__eyebrow">
            {mode.short} · {categoryName}
          </span>
          <h2>{mode.bannerTitle}</h2>
          <p>{mode.bannerText}</p>
          <div className="retail-showcase__promises">
            {mode.promise.map((item) => (
              <span key={item} className="retail-showcase__promise">
                ✓ {item}
              </span>
            ))}
          </div>
        </div>
        <div className="retail-showcase__badge" aria-hidden="true">
          <strong>{productCount}</strong>
          <span>items in stock</span>
        </div>
      </div>

      {subcategories.length > 0 && (
        <div className="retail-showcase__tiles" role="navigation" aria-label={`${mode.label} sub categories`}>
          <Link
            to={shellHref(null)}
            className={`retail-tile${!activeSub ? ' is-active' : ''}`}
          >
            <span className="retail-tile__icon" aria-hidden="true">✦</span>
            <span className="retail-tile__name">All {mode.label}</span>
          </Link>
          {subcategories.map((sub, index) => (
            <Link
              key={sub.id}
              to={shellHref(sub)}
              className={`retail-tile${activeSub?.id === sub.id ? ' is-active' : ''}`}
            >
              <span className="retail-tile__icon" aria-hidden="true">
                {iconFor(sub, index)}
              </span>
              <span className="retail-tile__name">{sub.name}</span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
