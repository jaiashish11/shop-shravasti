import { Link } from 'react-router-dom';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { retailModeFor, subcategoryVisual } from '../lib/retail';
import { subcategoryHref } from '../lib/subcategories';

const MOBILE_TYPE_IDS = new Set([
  'smartphones',
  '5g-smartphones',
  'budget-mobiles',
  'flagship-mobiles',
  'feature-phones',
]);

/**
 * Marketplace-inspired storefront header for the three retail sections:
 * Grocery, Clothing and Mobile & Electronics.
 */
export default function CategoryShowcase({
  categoryId,
  categoryName,
  subcategories,
  activeSub,
  productCount,
}) {
  const { deliveryEnabled } = useStoreSettings();
  const mode = retailModeFor(categoryId, deliveryEnabled);
  if (!mode) return null;

  const visualFor = (sub, index = 0) => subcategoryVisual(mode, sub, index);

  const tileIcon = (visual) =>
    visual.image ? (
      <img
        className={`retail-tile__icon retail-tile__icon--image${visual.isBrandLogo ? ' retail-tile__icon--brand' : ''}`}
        src={visual.image}
        alt=""
        loading="lazy"
        aria-hidden="true"
      />
    ) : (
      <span className="retail-tile__icon" aria-hidden="true">
        {visual.emoji}
      </span>
    );

  const shellHref = (sub) =>
    sub ? subcategoryHref(categoryId, sub) : `/shop?category=${encodeURIComponent(categoryId)}`;

  const groups =
    mode.mode === 'electronics'
      ? [
          {
            label: 'Shop mobiles by type',
            subs: subcategories.filter((sub) => MOBILE_TYPE_IDS.has(sub.id)),
          },
          {
            label: 'Shop mobiles by brand',
            subs: subcategories.filter((sub) => sub.id.startsWith('mobiles-')),
          },
          {
            label: 'Accessories, audio & more',
            subs: subcategories.filter(
              (sub) => !MOBILE_TYPE_IDS.has(sub.id) && !sub.id.startsWith('mobiles-'),
            ),
          },
        ].filter((group) => group.subs.length)
      : [{ label: '', subs: subcategories }];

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
        <div role="navigation" aria-label={`${mode.label} sub categories`}>
          <div className="retail-showcase__tiles">
            <Link
              to={shellHref(null)}
              className={`retail-tile${!activeSub ? ' is-active' : ''}`}
            >
              {tileIcon(visualFor({ id: 'all' }))}
              <span className="retail-tile__name">All {mode.label}</span>
            </Link>
          </div>
          {groups.map((group) => (
            <div key={group.label || 'all'} className="retail-showcase__group">
              {group.label && (
                <h3 className="retail-showcase__group-title">{group.label}</h3>
              )}
              <div className="retail-showcase__tiles">
                {group.subs.map((sub, index) => (
                  <Link
                    key={sub.id}
                    to={shellHref(sub)}
                    className={`retail-tile${activeSub?.id === sub.id ? ' is-active' : ''}`}
                  >
                    {tileIcon(visualFor(sub, index))}
                    <span className="retail-tile__name">{sub.name}</span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
