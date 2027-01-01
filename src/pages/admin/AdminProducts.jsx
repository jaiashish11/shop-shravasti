import { useMemo, useState } from 'react';
import Icon from '../../components/Icons';
import ImageField from '../../components/ImageField';
import { useProducts } from '../../context/ProductsContext';
import { useCategories } from '../../context/CategoriesContext';
import { useToast } from '../../context/ToastContext';
import { seedProducts } from '../../data/products';
import { discountPercent, formatMoney, makeId } from '../../lib/format';
import { retailMode } from '../../lib/retail';
import { resolveSubcategory } from '../../lib/subcategories';

const builtInIds = new Set(seedProducts.map((product) => product.id));

const slugify = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);

export default function AdminProducts() {
  const { products, addProduct, updateProduct, removeProduct, resetCatalogue } = useProducts();
  const { categories, getCategory } = useCategories();
  const { notify } = useToast();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [stockFilter, setStockFilter] = useState('all');
  const [editing, setEditing] = useState(null);

  const visible = useMemo(() => {
    let list = [...products];
    if (category !== 'all') list = list.filter((p) => p.category === category);
    if (stockFilter === 'out') list = list.filter((p) => p.stock <= 0);
    if (stockFilter === 'low') list = list.filter((p) => p.stock > 0 && p.stock <= 5);
    if (stockFilter === 'hidden') list = list.filter((p) => p.hidden);
    if (stockFilter === 'visible') list = list.filter((p) => !p.hidden);
    const needle = query.trim().toLowerCase();
    if (needle) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(needle) ||
          p.id.toLowerCase().includes(needle) ||
          p.unit.toLowerCase().includes(needle),
      );
    }
    return list;
  }, [products, category, stockFilter, query]);

  const lowCount = products.filter((p) => p.stock > 0 && p.stock <= 5).length;
  const outCount = products.filter((p) => p.stock <= 0).length;
  const hiddenCount = products.filter((p) => p.hidden).length;

  const handleDelete = (product) => {
    const builtIn = builtInIds.has(product.id);
    if (
      !window.confirm(
        builtIn
          ? `Remove the built-in product "${product.name}" from the catalogue? It will stay deleted after a refresh. Use "Reset seed" to restore all built-ins.`
          : `Remove "${product.name}" from the catalogue?`,
      )
    ) {
      return;
    }
    removeProduct(product.id);
    notify(`${product.name} removed from the catalogue.`);
  };

  const adjustStock = (product, delta) => {
    updateProduct(product.id, { stock: Math.max(0, product.stock + delta) });
  };

  const handleReset = () => {
    if (!window.confirm('Reset the catalogue to the original seed products? Your price and stock edits will be lost.')) {
      return;
    }
    resetCatalogue();
    notify('Catalogue reset to the original seed list.');
  };

  return (
    <div className="admin-page">
      <div className="admin-page__top">
        <div>
          <p className="muted">
            {products.length} products · {hiddenCount} hidden · {outCount} out of stock · {lowCount} low stock
          </p>
        </div>
        <div className="admin-page__actions">
          <button type="button" className="btn btn--ghost btn--sm" onClick={handleReset}>
            Reset seed
          </button>
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={() =>
              setEditing({
                mode: 'new',
                product: {
                  name: '',
                  category: 'grocery',
                  colour: '',
                  emoji: '🛍️',
                  image: '',
                  imageCredit: '',
                  imageCreditUrl: '',
                  unit: '',
                  price: '',
                  mrp: '',
                  stock: 10,
                  rating: 4.5,
                  reviews: 0,
                  desc: '',
                  sizes: '',
                  hidden: false,
                  popular: false,
                  traveller: false,
                  new: true,
                },
              })
            }
          >
            <Icon name="plus" size={15} /> Add product
          </button>
        </div>
      </div>

      <div className="admin-panel">
        <div className="table-toolbar">
          <label className="table-search">
            <Icon name="search" size={16} />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name, id or pack size…"
              aria-label="Search products"
            />
          </label>
          <div className="toolbar-filters">
            <label className="sort-select sort-select--admin">
              <span>Category</span>
              <select value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="all">All categories</option>
                {categories.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="sort-select sort-select--admin">
              <span>Status</span>
              <select value={stockFilter} onChange={(event) => setStockFilter(event.target.value)}>
                <option value="all">All products</option>
                <option value="visible">Visible only</option>
                <option value="hidden">Hidden only</option>
                <option value="low">Low stock (≤5)</option>
                <option value="out">Out of stock</option>
              </select>
            </label>
          </div>
        </div>

        {visible.length === 0 ? (
          <div className="admin-empty">
            <span aria-hidden="true">📦</span>
            <h3>No products match</h3>
            <p>Change the filters, or add a new product to the catalogue.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table data-table--products">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Margin</th>
                  <th>Stock</th>
                  <th>Rating</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((product) => {
                  const off = discountPercent(product.price, product.mrp);
                  return (
                    <tr key={product.id}>
                      <td>
                        <div className="product-cell">
                          <span className="product-cell__emoji" aria-hidden="true">
                            {product.image ? (
                              <img src={product.image} alt="" />
                            ) : (
                              product.emoji
                            )}
                          </span>
                          <div>
                            <strong>{product.name}</strong>
                            <small className="muted">
                              {builtInIds.has(product.id) && (
                                <span className="tag">Built-in</span>
                              )}{' '}
                              {product.hidden && <span className="tag tag--amber">Hidden</span>}{' '}
                              {product.unit} · <span className="mono">{product.id}</span>
                            </small>
                          </div>
                        </div>
                      </td>
                      <td>
                        {getCategory(product.category)?.name}
                        {resolveSubcategory(product, getCategory)?.name
                          ? ` · ${resolveSubcategory(product, getCategory).name}`
                          : ''}
                      </td>
                      <td>
                        <strong>{formatMoney(product.price)}</strong>
                        <small className="muted">{formatMoney(product.mrp)} MRP</small>
                      </td>
                      <td>
                        <span className={`tag${off > 0 ? ' tag--green' : ''}`}>
                          {off > 0 ? `${off}% off` : 'No offer'}
                        </span>
                      </td>
                      <td>
                        <div className="stock-control">
                          <button
                            type="button"
                            onClick={() => adjustStock(product, -1)}
                            aria-label={`Reduce stock of ${product.name}`}
                            disabled={product.stock <= 0}
                          >
                            −
                          </button>
                          <span className={product.stock <= 0 ? 'is-out' : product.stock <= 5 ? 'is-low' : ''}>
                            {product.stock}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustStock(product, 1)}
                            aria-label={`Increase stock of ${product.name}`}
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td>
                        <span className="rating-inline">★ {product.rating}</span>
                        <small className="muted">({product.reviews})</small>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className={`btn btn--sm ${product.hidden ? 'btn--primary' : 'btn--ghost'}`}
                            onClick={() => toggleHidden(product)}
                            aria-label={`${product.hidden ? 'Unhide' : 'Hide'} ${product.name}`}
                            title={product.hidden ? 'Show this product in the store' : 'Hide this product from the store'}
                          >
                            {product.hidden ? 'Unhide' : 'Hide'}
                          </button>
                          <button
                            type="button"
                            className="icon-button"
                            onClick={() => setEditing({ mode: 'edit', product })}
                            aria-label={`Edit ${product.name}`}
                          >
                            <Icon name="edit" size={16} />
                          </button>
                          <button
                            type="button"
                            className="icon-button icon-button--danger"
                            onClick={() => handleDelete(product)}
                            aria-label={`Delete ${product.name}`}
                          >
                            <Icon name="trash" size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <p className="fineprint">
          Catalogue edits are saved to this browser&rsquo;s local storage and reflected
          on the storefront immediately. Built-in products can be deleted permanently;
          &ldquo;Reset seed&rdquo; brings the full default catalogue back.
        </p>
      </div>

      {editing && (
        <ProductModal
          key={editing.product.id || 'new'}
          mode={editing.mode}
          initial={editing.product}
          products={products}
          onClose={() => setEditing(null)}
          onSave={(data) => {
            if (editing.mode === 'new') {
              addProduct(data);
              notify(`${data.name} added to the catalogue.`);
            } else {
              updateProduct(data.id, data);
              notify(`${data.name} updated.`);
            }
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function ProductModal({ mode, initial, products, onClose, onSave }) {
  const { categories, getCategory } = useCategories();
  const [form, setForm] = useState(initial);
  const [error, setError] = useState('');

  const subcategories = getCategory(form.category)?.subcategories || [];
  const retail = retailMode(form.category);
  const unitLabel =
    retail?.mode === 'fashion'
      ? 'Size / fit label'
      : retail?.mode === 'electronics'
        ? 'Variant / pack label'
        : 'Pack size / unit';

  const update = (key) => (event) => {
    const value =
      event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setForm((current) => ({ ...current, [key]: value }));
  };

  const handleCategoryChange = (event) => {
    const nextCategory = event.target.value;
    setForm((current) => ({
      ...current,
      category: nextCategory,
      subcategoryId: '',
      subcategory: '',
    }));
  };

  const handleSubcategoryChange = (event) => {
    const id = event.target.value;
    const chosen = subcategories.find((sub) => sub.id === id);
    setForm((current) => ({
      ...current,
      subcategoryId: chosen?.id || '',
      subcategory: chosen?.name || '',
    }));
  };

  const submit = (event) => {
    event.preventDefault();
    setError('');
    if (!form.name.trim()) return setError('Product name is required.');
    if (!form.unit.trim()) return setError('Pack size / unit is required.');
    if (!form.emoji.trim()) return setError('Add a product emoji.');
    const price = Number(form.price);
    const mrp = Number(form.mrp) || price;
    const stock = Number(form.stock);
    if (!Number.isFinite(price) || price <= 0) return setError('Enter a valid selling price.');
    if (!Number.isFinite(mrp) || mrp < price) {
      return setError('MRP must be greater than or equal to the selling price.');
    }
    if (!Number.isFinite(stock) || stock < 0) return setError('Stock cannot be negative.');

    const id =
      mode === 'new'
        ? `${form.category.slice(0, 2)}-${slugify(form.name) || makeId('', 6).toLowerCase()}`
        : form.id;
    if (mode === 'new' && products.some((p) => p.id === id)) {
      return setError('A product with a very similar name already exists. Tweak the name.');
    }

    const chosenSub = subcategories.find((sub) => sub.id === form.subcategoryId);

    const retailSpecs =
      retail?.mode === 'grocery'
        ? {
            brand: String(form.brand || '').trim(),
            foodType: form.foodType || 'Veg',
            shelfLife: String(form.shelfLife || '').trim(),
            storage: String(form.storage || '').trim(),
            deliveryWindow: String(form.deliveryWindow || '').trim(),
          }
        : retail?.mode === 'fashion'
          ? {
              brand: String(form.brand || '').trim(),
              fabric: String(form.fabric || '').trim(),
              fit: String(form.fit || '').trim(),
              pattern: String(form.pattern || '').trim(),
              occasion: String(form.occasion || '').trim(),
              washCare: String(form.washCare || '').trim(),
            }
          : retail?.mode === 'electronics'
            ? {
                brand: String(form.brand || '').trim(),
                modelNumber: String(form.modelNumber || '').trim(),
                ramStorage: String(form.ramStorage || '').trim(),
                displaySize: String(form.displaySize || '').trim(),
                battery: String(form.battery || '').trim(),
                connectivity: String(form.connectivity || '').trim(),
                warranty: String(form.warranty || '').trim(),
              }
            : {};

    onSave({
      ...form,
      ...retailSpecs,
      id,
      name: form.name.trim(),
      subcategoryId: chosenSub?.id || '',
      subcategory: chosenSub?.name || '',
      unit: form.unit.trim(),
      colour: String(form.colour || '').trim(),
      image: String(form.image || '').trim(),
      emoji: form.emoji.trim(),
      price,
      mrp,
      stock,
      rating: Number(form.rating) || 4.5,
      reviews: Number(form.reviews) || 0,
      desc: form.desc.trim() || 'Stocked with care by Shop Shravasti.',
      sizes: Array.isArray(form.sizes)
        ? form.sizes
        : String(form.sizes || '')
            .split(',')
            .map((size) => size.trim())
            .filter(Boolean),
    });
  };

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={mode === 'new' ? 'Add product' : 'Edit product'}>
      <button type="button" className="modal__scrim" onClick={onClose} aria-label="Close" />
      <form className="modal__card" onSubmit={submit}>
        <div className="modal__head">
          <div>
            <p className="eyebrow">{mode === 'new' ? 'New catalogue item' : 'Edit product'}</p>
            <h2>{mode === 'new' ? 'Add a product' : form.name}</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close">
            <Icon name="close" size={18} />
          </button>
        </div>

        {error && (
          <div className="form-alert" role="alert">
            <Icon name="alert" size={16} /> {error}
          </div>
        )}

        <div className="form-row form-row--three">
          <label className="field">
            <span>Product name</span>
            <input type="text" value={form.name} onChange={update('name')} required />
          </label>
          <label className="field">
            <span>Category</span>
            <select value={form.category} onChange={handleCategoryChange}>
              {categories.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Sub category</span>
            <select
              value={form.subcategoryId}
              onChange={handleSubcategoryChange}
              disabled={subcategories.length === 0}
            >
              <option value="">
                {subcategories.length ? 'No specific sub category' : 'No sub categories yet'}
              </option>
              {subcategories.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="form-row form-row--three">
          <label className="field">
            <span>Emoji / icon</span>
            <input type="text" value={form.emoji} onChange={update('emoji')} maxLength={4} />
          </label>
          <label className="field">
            <span>{unitLabel}</span>
            <input
              type="text"
              value={form.unit}
              onChange={update('unit')}
              placeholder={
                retail?.mode === 'fashion'
                  ? 'e.g. Women · Cotton / Men · Linen'
                  : retail?.mode === 'electronics'
                    ? 'e.g. 4 GB / 64 GB · Dual SIM'
                    : 'e.g. 500 g'
              }
            />
          </label>
          <label className="field">
            <span>Stock</span>
            <input type="number" min="0" value={form.stock} onChange={update('stock')} />
          </label>
        </div>

        {form.category === 'realestate' && (
          <div className="seller-property-block">
            <p className="seller-property-block__title">Property details</p>
            <div className="form-row form-row--three">
              <label className="field">
                <span>Listing type</span>
                <select value={form.transactionType || 'Buy'} onChange={update('transactionType')}>
                  <option value="Buy">Buy / Sale</option><option value="Rent">Rent</option>
                </select>
              </label>
              <label className="field">
                <span>Property type</span>
                <select value={form.propertyType || 'Independent House'} onChange={update('propertyType')}>
                  <option>Independent House</option><option>Apartment / Flat</option>
                  <option>Residential Plot</option><option>Agricultural Land</option>
                  <option>Shop / Commercial</option><option>PG / Hostel</option>
                </select>
              </label>
              <label className="field">
                <span>BHK / configuration</span>
                <select value={form.bhk || '2 BHK'} onChange={update('bhk')}>
                  <option>1 BHK</option><option>2 BHK</option><option>3 BHK</option><option>4+ BHK</option>
                  <option>Plot</option><option>Commercial</option><option>PG</option>
                </select>
              </label>
            </div>
            <div className="form-row form-row--three">
              <label className="field">
                <span>Area</span>
                <input type="text" value={form.area || ''} onChange={update('area')} placeholder="e.g. 1,450 sq ft" />
              </label>
              <label className="field">
                <span>Furnishing</span>
                <select value={form.furnishing || 'Unfurnished'} onChange={update('furnishing')}>
                  <option>Unfurnished</option><option>Semi-furnished</option><option>Furnished</option><option>—</option>
                </select>
              </label>
              <label className="field">
                <span>Posted by</span>
                <select value={form.postedBy || 'Owner'} onChange={update('postedBy')}>
                  <option>Owner</option><option>Dealer</option><option>Builder</option>
                </select>
              </label>
            </div>
          </div>
        )}

        {retail?.mode === 'grocery' && (
          <div className="seller-details-block">
            <p className="seller-details-block__title">Grocery details</p>
            <div className="form-row form-row--three">
              <label className="field">
                <span>Brand</span>
                <input type="text" value={form.brand || ''} onChange={update('brand')} placeholder="e.g. Amul, Aashirvaad, Local Farm" />
              </label>
              <label className="field">
                <span>Food type</span>
                <select value={form.foodType || 'Veg'} onChange={update('foodType')}>
                  <option>Veg</option><option>Non-veg</option><option>Not applicable</option>
                </select>
              </label>
              <label className="field">
                <span>Shelf life</span>
                <input type="text" value={form.shelfLife || ''} onChange={update('shelfLife')} placeholder="e.g. 3 months / 2 days" />
              </label>
            </div>
            <div className="form-row">
              <label className="field">
                <span>Storage</span>
                <input type="text" value={form.storage || ''} onChange={update('storage')} placeholder="e.g. Cool & dry / Refrigerate" />
              </label>
              <label className="field">
                <span>Delivery window</span>
                <input type="text" value={form.deliveryWindow || ''} onChange={update('deliveryWindow')} placeholder="e.g. 30-min local delivery" />
              </label>
            </div>
          </div>
        )}

        {retail?.mode === 'fashion' && (
          <div className="seller-details-block">
            <p className="seller-details-block__title">Apparel details (Flipkart-style)</p>
            <div className="form-row form-row--three">
              <label className="field">
                <span>Brand / label</span>
                <input type="text" value={form.brand || ''} onChange={update('brand')} placeholder="e.g. Jaiswal Vastralaya" />
              </label>
              <label className="field">
                <span>Fabric</span>
                <input type="text" value={form.fabric || ''} onChange={update('fabric')} placeholder="e.g. Pure Cotton, Chanderi" />
              </label>
              <label className="field">
                <span>Fit</span>
                <select value={form.fit || 'Regular Fit'} onChange={update('fit')}>
                  <option>Regular Fit</option><option>Straight Fit</option><option>Slim Fit</option>
                  <option>Relaxed Fit</option><option>Comfort Fit</option><option>Free Size</option>
                </select>
              </label>
            </div>
            <div className="form-row form-row--three">
              <label className="field">
                <span>Pattern / work</span>
                <input type="text" value={form.pattern || ''} onChange={update('pattern')} placeholder="e.g. Hand Block Print, Zari Border" />
              </label>
              <label className="field">
                <span>Occasion</span>
                <input type="text" value={form.occasion || ''} onChange={update('occasion')} placeholder="e.g. Daily Wear, Festive" />
              </label>
              <label className="field">
                <span>Wash care</span>
                <input type="text" value={form.washCare || ''} onChange={update('washCare')} placeholder="e.g. Gentle machine wash" />
              </label>
            </div>
          </div>
        )}

        {retail?.mode === 'electronics' && (
          <div className="seller-details-block">
            <p className="seller-details-block__title">Electronics details (Flipkart-style)</p>
            <div className="form-row form-row--three">
              <label className="field">
                <span>Brand</span>
                <input type="text" value={form.brand || ''} onChange={update('brand')} placeholder="e.g. Xiaomi, Samsung, boAt" />
              </label>
              <label className="field">
                <span>Model number</span>
                <input type="text" value={form.modelNumber || ''} onChange={update('modelNumber')} placeholder="e.g. Redmi 12C" />
              </label>
              <label className="field">
                <span>RAM / Storage</span>
                <input type="text" value={form.ramStorage || ''} onChange={update('ramStorage')} placeholder="e.g. 4 GB RAM · 64 GB Storage" />
              </label>
            </div>
            <div className="form-row form-row--three">
              <label className="field">
                <span>Display</span>
                <input type="text" value={form.displaySize || ''} onChange={update('displaySize')} placeholder="e.g. 6.71 inch HD+" />
              </label>
              <label className="field">
                <span>Battery</span>
                <input type="text" value={form.battery || ''} onChange={update('battery')} placeholder="e.g. 5000 mAh" />
              </label>
              <label className="field">
                <span>Connectivity</span>
                <input type="text" value={form.connectivity || ''} onChange={update('connectivity')} placeholder="e.g. 4G · Dual SIM · Wi-Fi" />
              </label>
            </div>
            <label className="field">
              <span>Warranty</span>
              <input type="text" value={form.warranty || ''} onChange={update('warranty')} placeholder="e.g. 1 year brand warranty" />
            </label>
          </div>
        )}

        <div className="form-row form-row--three">
          <label className="field">
            <span>{form.category === 'realestate' ? (form.transactionType === 'Rent' ? 'Monthly rent (₹)' : 'Expected price (₹)') : 'Selling price (₹)'}</span>
            <input type="number" min="1" value={form.price} onChange={update('price')} />
          </label>
          <label className="field">
            <span>MRP (₹)</span>
            <input type="number" min="1" value={form.mrp} onChange={update('mrp')} />
          </label>
          <label className="field">
            <span>Rating</span>
            <input
              type="number"
              min="0"
              max="5"
              step="0.1"
              value={form.rating}
              onChange={update('rating')}
            />
          </label>
        </div>

        <div className="form-row">
          <label className="field">
            <span>Colour / finish</span>
            <input
              type="text"
              value={form.colour || ''}
              onChange={update('colour')}
              placeholder="e.g. Maroon, gold, natural wood"
            />
          </label>
          <label className="field">
            <span>Offer badge</span>
            <input
              type="text"
              value={form.badge || ''}
              onChange={update('badge')}
              placeholder="e.g. Handmade, Verified listing"
            />
          </label>
        </div>

        <ImageField
          value={form.image || ''}
          onChange={(value) =>
            setForm((current) => ({
              ...current,
              image: value,
              imageCredit: '',
              imageCreditUrl: '',
            }))
          }
          hint="Upload the real product photo. It is compressed and published to the live storefront."
        />

        <label className="field">
          <span>Description</span>
          <textarea rows={3} value={form.desc} onChange={update('desc')} />
        </label>

        <label className="field">
          <span>Sizes (comma separated, optional)</span>
          <input
            type="text"
            value={Array.isArray(form.sizes) ? form.sizes.join(', ') : form.sizes}
            onChange={update('sizes')}
            placeholder="S, M, L, XL"
          />
        </label>

        <div className="check-row-group">
          <label className="check-row">
            <input type="checkbox" checked={Boolean(form.popular)} onChange={update('popular')} />
            <span>Bestseller</span>
          </label>
          <label className="check-row">
            <input type="checkbox" checked={Boolean(form.traveller)} onChange={update('traveller')} />
            <span>Traveller favourite</span>
          </label>
          <label className="check-row">
            <input type="checkbox" checked={Boolean(form.new)} onChange={update('new')} />
            <span>New arrival</span>
          </label>
        </div>

        <div className="modal__actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary">
            {mode === 'new' ? 'Add product' : 'Save changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
