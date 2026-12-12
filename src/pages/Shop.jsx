import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import CategoryIcon from '../components/CategoryIcon';
import Icon from '../components/Icons';
import ProductCard from '../components/ProductCard';
import { useCategories } from '../context/CategoriesContext';
import { useLanguage } from '../context/LanguageContext';
import { useProducts } from '../context/ProductsContext';
import { discountPercent } from '../lib/format';

export default function Shop() {
  const { products } = useProducts();
  const { categories, getCategory } = useCategories();
  const { t, categoryName, categoryBlurb } = useLanguage();
  const [params, setParams] = useSearchParams();

  const sortOptions = [
    { value: 'popular', label: t('shop.sortPopular') },
    { value: 'price-low', label: t('shop.sortPriceLow') },
    { value: 'price-high', label: t('shop.sortPriceHigh') },
    { value: 'discount', label: t('shop.sortDiscount') },
    { value: 'rating', label: t('shop.sortRating') },
  ];

  const categoryId = params.get('category') || 'all';
  const query = (params.get('q') || '').trim();
  const sort = params.get('sort') || 'popular';
  const offersOnly = params.get('offers') === '1';
  const travellerOnly = params.get('traveller') === '1';
  const category = getCategory(categoryId);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (!value || value === 'all' || value === 'popular') next.delete(key);
    else next.set(key, value);
    setParams(next);
  };

  const toggleParam = (key) => {
    const next = new URLSearchParams(params);
    if (next.get(key) === '1') next.delete(key);
    else next.set(key, '1');
    setParams(next);
  };

  const filtered = useMemo(() => {
    let list = [...products];
    if (categoryId !== 'all') {
      list = list.filter((product) => product.category === categoryId);
    }
    if (query) {
      const needle = query.toLowerCase();
      list = list.filter((product) => {
        const categoryName = getCategory(product.category)?.name || '';
        return (
          product.name.toLowerCase().includes(needle) ||
          product.unit.toLowerCase().includes(needle) ||
          product.desc.toLowerCase().includes(needle) ||
          categoryName.toLowerCase().includes(needle)
        );
      });
    }
    if (offersOnly) {
      list = list.filter(
        (product) => discountPercent(product.price, product.mrp) > 0,
      );
    }
    if (travellerOnly) {
      list = list.filter((product) => product.traveller);
    }

    switch (sort) {
      case 'price-low':
        list.sort((a, b) => a.price - b.price);
        break;
      case 'price-high':
        list.sort((a, b) => b.price - a.price);
        break;
      case 'discount':
        list.sort(
          (a, b) =>
            discountPercent(b.price, b.mrp) - discountPercent(a.price, a.mrp),
        );
        break;
      case 'rating':
        list.sort((a, b) => b.rating - a.rating);
        break;
      default:
        list.sort((a, b) => Number(b.popular || 0) - Number(a.popular || 0));
    }

    list.sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0));
    return list;
  }, [products, categoryId, query, sort, offersOnly, travellerOnly, getCategory]);

  const clearFilters = () => setParams(new URLSearchParams());

  const hasFilters =
    categoryId !== 'all' || query || offersOnly || travellerOnly || sort !== 'popular';

  return (
    <>
      <div className="page-banner">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/">{t('shop.home')}</Link>
            <span aria-hidden="true">/</span>
            <span>{category ? categoryName(category) : t('shop.allProducts')}</span>
          </nav>
          <div className="page-banner__row">
            <div>
              <h1>
                {query
                  ? t('shop.resultsFor', { query })
                  : category
                    ? categoryName(category)
                    : t('shop.fullShelf')}
              </h1>
              <p>{category ? categoryBlurb(category) : t('shop.allBlurb')}</p>
            </div>
            <span className="page-banner__count">
              {filtered.length === 1
                ? t('shop.itemOne', { count: filtered.length })
                : t('shop.items', { count: filtered.length })}
            </span>
          </div>
        </div>
      </div>

      <div className="container shop-layout section section--flush">
        <aside className="shop-sidebar" aria-label="Product filters">
          <div className="filter-block">
            <h2>{t('shop.categories')}</h2>
            <ul className="filter-list">
              <li>
                <button
                  type="button"
                  className={categoryId === 'all' ? 'is-active' : ''}
                  onClick={() => updateParam('category', 'all')}
                >
                  <span aria-hidden="true">🧺</span> {t('shop.allProducts')}
                  <small>{products.length}</small>
                </button>
              </li>
              {categories.map((item) => {
                const count = products.filter((p) => p.category === item.id).length;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={categoryId === item.id ? 'is-active' : ''}
                      onClick={() => updateParam('category', item.id)}
                    >
                      <CategoryIcon category={item} className="filter-list__icon" />{' '}
                      {categoryName(item)}
                      <small>{count}</small>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="filter-block">
            <h2>{t('shop.refine')}</h2>
            <label className="check-row">
              <input
                type="checkbox"
                checked={offersOnly}
                onChange={() => toggleParam('offers')}
              />
              <span>{t('shop.onlyDiscount')}</span>
            </label>
            <label className="check-row">
              <input
                type="checkbox"
                checked={travellerOnly}
                onChange={() => toggleParam('traveller')}
              />
              <span>{t('shop.travellerFav')}</span>
            </label>
          </div>

          <div className="filter-note">
            <Icon name="leaf" size={18} />
            <p>
              {t('shop.cantFindA')} <a href="tel:+917895678378">+91 78956 78378</a>{' '}
              {t('shop.cantFindB')}
            </p>
          </div>
        </aside>

        <div className="shop-main">
          <div className="shop-toolbar">
            <div className="shop-toolbar__left">
              <span className="muted small">
                {t('shop.showing', { count: filtered.length })}
              </span>
              {hasFilters && (
                <button type="button" className="text-button" onClick={clearFilters}>
                  {t('shop.clearAll')}
                </button>
              )}
            </div>
            <label className="sort-select">
              <span>{t('shop.sortBy')}</span>
              <select value={sort} onChange={(event) => updateParam('sort', event.target.value)}>
                {sortOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon="search"
              title={t('shop.emptyTitle')}
              text={t('shop.emptyText')}
              actionLabel={t('shop.clearFilters')}
              onAction={clearFilters}
            />
          ) : (
            <div className="product-grid product-grid--shop">
              {filtered.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
