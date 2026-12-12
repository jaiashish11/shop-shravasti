import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import CategoryIcon from '../components/CategoryIcon';
import Icon from '../components/Icons';
import ProductCard from '../components/ProductCard';
import { useCategories } from '../context/CategoriesContext';
import { useProducts } from '../context/ProductsContext';
import { discountPercent } from '../lib/format';

const sortOptions = [
  { value: 'popular', label: 'Most popular' },
  { value: 'price-low', label: 'Price: low to high' },
  { value: 'price-high', label: 'Price: high to low' },
  { value: 'discount', label: 'Biggest discount' },
  { value: 'rating', label: 'Top rated' },
];

export default function Shop() {
  const { products } = useProducts();
  const { categories, getCategory } = useCategories();
  const [params, setParams] = useSearchParams();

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
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>{category ? category.name : 'All products'}</span>
          </nav>
          <div className="page-banner__row">
            <div>
              <h1>
                {query
                  ? `Results for “${query}”`
                  : category
                    ? category.name
                    : 'The full Shop Shravasti shelf'}
              </h1>
              <p>
                {category
                  ? category.blurb
                  : 'Everyday essentials, local fashion, toys and souvenirs — all in one place.'}
              </p>
            </div>
            <span className="page-banner__count">
              {filtered.length} item{filtered.length === 1 ? '' : 's'}
            </span>
          </div>
        </div>
      </div>

      <div className="container shop-layout section section--flush">
        <aside className="shop-sidebar" aria-label="Product filters">
          <div className="filter-block">
            <h2>Categories</h2>
            <ul className="filter-list">
              <li>
                <button
                  type="button"
                  className={categoryId === 'all' ? 'is-active' : ''}
                  onClick={() => updateParam('category', 'all')}
                >
                  <span aria-hidden="true">🧺</span> All products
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
                      <CategoryIcon category={item} className="filter-list__icon" /> {item.name}
                      <small>{count}</small>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="filter-block">
            <h2>Refine</h2>
            <label className="check-row">
              <input
                type="checkbox"
                checked={offersOnly}
                onChange={() => toggleParam('offers')}
              />
              <span>Only discounted items</span>
            </label>
            <label className="check-row">
              <input
                type="checkbox"
                checked={travellerOnly}
                onChange={() => toggleParam('traveller')}
              />
              <span>Traveller favourites</span>
            </label>
          </div>

          <div className="filter-note">
            <Icon name="leaf" size={18} />
            <p>
              Can&rsquo;t find something? Call us on{' '}
              <a href="tel:+917895678378">+91 78956 78378</a> and we&rsquo;ll try to
              source it locally.
            </p>
          </div>
        </aside>

        <div className="shop-main">
          <div className="shop-toolbar">
            <div className="shop-toolbar__left">
              <span className="muted small">
                Showing <strong>{filtered.length}</strong> products
              </span>
              {hasFilters && (
                <button type="button" className="text-button" onClick={clearFilters}>
                  Clear all filters
                </button>
              )}
            </div>
            <label className="sort-select">
              <span>Sort by</span>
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
              title="Nothing matched that search"
              text="Try a different spelling, or clear the filters to see the full shelf."
              actionLabel="Clear filters"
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
