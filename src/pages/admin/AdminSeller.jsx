import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import DeliveryServiceToggle from '../../components/DeliveryServiceToggle';
import PrepaidUpiToggle from '../../components/PrepaidUpiToggle';
import UpiPaymentSettings from '../../components/UpiPaymentSettings';
import Icon from '../../components/Icons';
import CategoryIcon from '../../components/CategoryIcon';
import ImageField from '../../components/ImageField';
import AiListingAssistant from '../../components/AiListingAssistant';
import StatusChip from '../../components/StatusChip';
import { useCategories } from '../../context/CategoriesContext';
import { useProducts } from '../../context/ProductsContext';
import { useStoreSettings } from '../../context/StoreSettingsContext';
import { useToast } from '../../context/ToastContext';
import { useOrders } from '../../hooks/useOrders';
import { DELIVERY_PARTNERS } from '../../data/store';
import { formatDate, formatMoney, formatPayment, landmarkText, makeId } from '../../lib/format';
import { DEFAULT_HOME_BANNERS, MAX_HOME_BANNERS, sanitizeBanner } from '../../lib/homeBanners';
import { retailMode } from '../../lib/retail';
import {
  buildTrackingMessage,
  emailCustomerTracking,
  mailtoLink,
  readNotificationLog,
  smsLink,
  whatsappLink,
} from '../../lib/notify';
import {
  CANCELLABLE,
  cancelOrder,
  updateOrderStatus,
} from '../../lib/orders';
import { resolveSubcategory } from '../../lib/subcategories';

const emptyForm = {
  name: '',
  category: 'grocery',
  subcategoryId: '',
  subcategory: '',
  colour: '',
  desc: '',
  price: '',
  mrp: '',
  stock: 10,
  unit: '',
  sizes: '',
  emoji: '🛍️',
  image: '',
  imageCredit: '',
  imageCreditUrl: '',
  rating: 4.5,
  popular: false,
  traveller: false,
  new: true,
  badge: '',
  propertyType: 'Independent House',
  transactionType: 'Buy',
  bhk: '2 BHK',
  area: '',
  furnishing: 'Semi-furnished',
  possession: 'Ready to move',
  postedBy: 'Owner',
  brand: '',
  foodType: 'Veg',
  shelfLife: '',
  storage: 'Cool & dry place',
  deliveryWindow: '30-min local delivery',
  fabric: '',
  fit: 'Regular Fit',
  pattern: '',
  occasion: '',
  washCare: 'Gentle machine wash',
  modelNumber: '',
  ramStorage: '',
  displaySize: '',
  battery: '',
  connectivity: '',
  warranty: '1 year brand warranty',
};

const emptyCategory = {
  name: '',
  hindi: '',
  emoji: '🛍️',
  image: '',
  blurb: '',
  tint: '#eef7ee',
  accent: '#2e7d32',
};

const slugify = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);

const suggestEta = () =>
  new Date(Date.now() + 20 * 60000).toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

const statusFilters = ['All', 'Placed', 'In progress', 'Delivered', 'Cancelled'];

const matchesFilter = (order, filter) => {
  if (filter === 'All') return true;
  if (filter === 'In progress') {
    return ['Accepted', 'Packed', 'Out for delivery'].includes(order.status);
  }
  return order.status === filter;
};

export default function AdminSeller() {
  const { products, addProduct } = useProducts();
  const { deliveryEnabled, settings, setHomeBanners } = useStoreSettings();
  const { notify } = useToast();
  const [tab, setTab] = useState('list');
  const [tick, setTick] = useState(0);
  const [emailingId, setEmailingId] = useState('');

  const orders = useOrders();
  const notificationLog = useMemo(() => readNotificationLog(), [tick]);
  const sellerListings = products.filter((product) => product.sellerListed);

  const refresh = () => setTick((value) => value + 1);

  const advance = (order, status, note) => {
    try {
      const updated = updateOrderStatus(order.id, status, { note, by: 'Seller panel' });
      notify(`Order ${order.id} moved to “${status}”.`);
      refresh();
      return updated;
    } catch (error) {
      notify(error.message, 'error');
      return null;
    }
  };

  const dispatch = (order, tracking) => {
    try {
      const updated = updateOrderStatus(order.id, 'Out for delivery', {
        tracking,
        by: 'Seller panel',
        note: `Out for delivery with ${tracking.partner}. Tracking ID ${tracking.trackingId}. Expected by ${tracking.eta}.`,
      });
      notify(`Order ${order.id} dispatched.`);
      refresh();

      if (updated.customer.email) {
        void emailCustomerTracking(updated, 'tracking').then((result) => {
          notify(
            result.ok
              ? `Tracking details emailed to ${updated.customer.email}.`
              : `Tracking saved, but email failed: ${result.message}`,
            result.ok ? 'success' : 'error',
          );
          refresh();
        });
      } else {
        notify('Customer has no email — share tracking by WhatsApp or SMS.');
      }
    } catch (error) {
      notify(error.message, 'error');
    }
  };

  const cancel = (order) => {
    const reason = window.prompt(
      `Why are you cancelling order ${order.id}? The customer will see this reason.`,
      'Out of stock at the store',
    );
    if (!reason || !reason.trim()) return;
    try {
      const cancelled = cancelOrder(order.id, reason.trim(), 'Seller panel');
      notify(`Order ${order.id} cancelled.`);
      refresh();
      if (cancelled.customer?.email) {
        void emailCustomerTracking(cancelled, 'cancelled').then((result) => {
          notify(
            result.ok
              ? `Cancellation emailed to ${cancelled.customer.email}.`
              : `Cancelled, but the email failed: ${result.message}`,
            result.ok ? 'success' : 'error',
          );
          refresh();
        });
      }
    } catch (error) {
      notify(error.message, 'error');
    }
  };

  const emailTracking = async (order) => {
    setEmailingId(order.id);
    const result = await emailCustomerTracking(order, 'tracking');
    setEmailingId('');
    notify(
      result.ok
        ? `Tracking email sent to ${order.customer.email}.`
        : result.message || 'Could not send the tracking email.',
      result.ok ? 'success' : 'error',
    );
    refresh();
  };

  return (
    <div className="admin-page seller-page">
      <div className="admin-page__top">
        <div>
          <p className="muted">
            List new products, manage stock and run every order from one seller
            workspace.
          </p>
        </div>
        <div className="seller-tabs" role="tablist" aria-label="Seller panel sections">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'list'}
            className={`seller-tab${tab === 'list' ? ' is-active' : ''}`}
            onClick={() => setTab('list')}
          >
            <Icon name="plus" size={15} /> List a product
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'orders'}
            className={`seller-tab${tab === 'orders' ? ' is-active' : ''}`}
            onClick={() => setTab('orders')}
          >
            <Icon name="package" size={15} /> Orders
            {orders.length > 0 && <span className="seller-tab__count">{orders.length}</span>}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'categories'}
            className={`seller-tab${tab === 'categories' ? ' is-active' : ''}`}
            onClick={() => setTab('categories')}
          >
            <Icon name="grid" size={15} /> Categories
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'subcategories'}
            className={`seller-tab${tab === 'subcategories' ? ' is-active' : ''}`}
            onClick={() => setTab('subcategories')}
          >
            <Icon name="grid" size={15} /> Sub Category
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'banners'}
            className={`seller-tab${tab === 'banners' ? ' is-active' : ''}`}
            onClick={() => setTab('banners')}
          >
            <Icon name="image" size={15} /> Home banners
          </button>
        </div>
      </div>

      <DeliveryServiceToggle />
      <PrepaidUpiToggle />
      <UpiPaymentSettings />

      {tab === 'list' ? (
        <ListProduct
          products={products}
          sellerListings={sellerListings}
          addProduct={addProduct}
          notify={notify}
          onManageSubcategories={() => setTab('subcategories')}
          deliveryEnabled={deliveryEnabled}
        />
      ) : tab === 'orders' ? (
        <OrdersPanel
          orders={orders}
          notificationLog={notificationLog}
          emailingId={emailingId}
          onAdvance={advance}
          onDispatch={dispatch}
          onCancel={cancel}
          onEmail={emailTracking}
        />
      ) : tab === 'subcategories' ? (
        <SubCategoriesPanel />
      ) : tab === 'banners' ? (
        <HomeBannersPanel
          settings={settings}
          setHomeBanners={setHomeBanners}
          notify={notify}
        />
      ) : (
        <CategoriesPanel />
      )}
    </div>
  );
}

function CategoriesPanel() {
  const {
    categories,
    addCategory,
    updateCategory,
    deleteCategory,
    moveCategory,
    resetCategories,
    sync,
    retrySync,
  } = useCategories();
  const { products } = useProducts();
  const { notify } = useToast();
  const [editingId, setEditingId] = useState('');
  const [draft, setDraft] = useState(emptyCategory);
  const [error, setError] = useState('');
  const formRef = useRef(null);
  const nameRef = useRef(null);

  const isEditing = Boolean(editingId);

  const revealForm = () => {
    window.setTimeout(() => {
      const form = formRef.current;
      if (!form) return;
      const rect = form.getBoundingClientRect();
      if (rect.top < 0 || rect.top > window.innerHeight - 170) {
        form.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      nameRef.current?.focus({ preventScroll: true });
    }, 40);
  };

  const update = (key) => (event) => {
    setDraft((current) => ({ ...current, [key]: event.target.value }));
  };

  const startEdit = (category) => {
    setEditingId(category.id);
    setDraft({
      name: category.name,
      hindi: category.hindi,
      emoji: category.emoji,
      image: category.image,
      blurb: category.blurb,
      tint: category.tint,
      accent: category.accent,
    });
    setError('');
    revealForm();
  };

  const startNew = () => {
    setEditingId('');
    setDraft(emptyCategory);
    setError('');
    revealForm();
  };

  const submit = (event) => {
    event.preventDefault();
    const name = draft.name.trim();
    if (name.length < 2) {
      setError('Category name must be at least 2 characters.');
      return;
    }
    const duplicate = categories.some(
      (category) =>
        category.id !== editingId && category.name.trim().toLowerCase() === name.toLowerCase(),
    );
    if (duplicate) {
      setError('Another category already uses this name.');
      return;
    }

    const patch = {
      name,
      hindi: draft.hindi.trim(),
      emoji: draft.emoji.trim() || '🛍️',
      image: draft.image.trim(),
      blurb: draft.blurb.trim() || 'Explore our local selection',
      tint: draft.tint,
      accent: draft.accent,
    };

    try {
      if (isEditing) {
        updateCategory(editingId, patch);
        notify(`“${name}” updated across the storefront.`);
      } else {
        const base = slugify(name) || makeId('cat', 4).toLowerCase();
        let id = base;
        let suffix = 2;
        while (categories.some((category) => category.id === id)) {
          id = `${base}-${suffix}`;
          suffix += 1;
        }
        addCategory({ id, ...patch });
        notify(`“${name}” added to the storefront.`);
        setDraft(emptyCategory);
      }
      setError('');
    } catch (err) {
      setError(err.message || 'Could not save this category.');
    }
  };

  const handleReset = () => {
    if (
      !window.confirm(
        'Reset every category to the original names, photos and order? Categories you added or deleted will be restored; product categories stay linked by id.',
      )
    ) {
      return;
    }
    resetCategories();
    startNew();
    notify('Categories reset to the original list.');
  };

  const handleDelete = (category) => {
    if (categories.length <= 1) {
      notify('Keep at least one category on the storefront.', 'error');
      return;
    }
    const count = products.filter((product) => product.category === category.id).length;
    const message = count
      ? `Delete “${category.name}”? ${count} product${count === 1 ? '' : 's'} in this category stay in the catalogue and will appear under All products until you re-assign them in Manage full catalogue.`
      : `Delete “${category.name}” from the storefront for every visitor?`;
    if (!window.confirm(message)) return;

    try {
      deleteCategory(category.id);
      if (editingId === category.id) startNew();
      notify(`“${category.name}” deleted from the storefront.`);
    } catch (error) {
      setError(error.message || 'Could not delete this category.');
    }
  };

  return (
    <div className="seller-categories-layout">
      <section className="admin-panel seller-category-panel">
        <div className="admin-panel__head">
          <div>
            <h2>Categories on the storefront</h2>
            <p className="muted small">
              Upload a photo, rename a category or move it up and down. Every change is
              published to the live website for all visitors as soon as you press Save.
            </p>
          </div>
          <button type="button" className="btn btn--ghost btn--sm" onClick={startNew}>
            <Icon name="plus" size={15} /> Add category
          </button>
        </div>

        <div className={`seller-sync seller-sync--${sync.status}`} role="status" title={sync.error || ''}>
          <span className="seller-sync__dot" aria-hidden="true" />
          {sync.status === 'loading' && <span>Connecting to the live store…</span>}
          {sync.status === 'saving' && <span>Publishing to the live website…</span>}
          {sync.status === 'live' && (
            <span>
              Live on the website for every visitor
              {sync.at
                ? ` · saved ${new Date(sync.at).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}`
                : ''}
            </span>
          )}
          {sync.status === 'offline' && (
            <span>
              Saved on this device, not yet on the website.{' '}
              {sync.error ? <span className="seller-sync__error">{sync.error}</span> : null}{' '}
              <button type="button" className="text-button" onClick={retrySync}>
                Retry now
              </button>
            </span>
          )}
        </div>

        <ul className="seller-category-list">
          {categories.map((category, index) => {
            const count = products.filter((product) => product.category === category.id).length;
            return (
              <li
                key={category.id}
                className={`seller-category${editingId === category.id ? ' is-editing' : ''}`}
              >
                <span className="seller-category__index">{index + 1}</span>
                <span className="seller-category__thumb">
                  <CategoryIcon category={category} className="seller-category__photo" />
                </span>
                <div className="seller-category__copy">
                  <strong>{category.name}</strong>
                  <small>
                    {category.hindi ? `${category.hindi} · ` : ''}
                    {count} item{count === 1 ? '' : 's'}
                    {Array.isArray(category.subcategories) && category.subcategories.length > 0
                      ? ` · ${category.subcategories.length} sub`
                      : ''}
                  </small>
                  <span>{category.blurb}</span>
                </div>
                <div className="seller-category__actions">
                  <button
                    type="button"
                    className="seller-category__move"
                    onClick={() => moveCategory(category.id, -1)}
                    disabled={index === 0}
                    aria-label={`Move ${category.name} up`}
                    title="Move up"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="seller-category__move"
                    onClick={() => moveCategory(category.id, 1)}
                    disabled={index === categories.length - 1}
                    aria-label={`Move ${category.name} down`}
                    title="Move down"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--xs"
                    onClick={() => startEdit(category)}
                  >
                    <Icon name="edit" size={13} /> Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--xs seller-category__delete"
                    onClick={() => handleDelete(category)}
                    aria-label={`Delete ${category.name}`}
                    title="Delete this category"
                  >
                    <Icon name="trash" size={13} /> Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="seller-category-panel__foot">
          <p className="fineprint">
            Photos are compressed in your browser and published to the live website, so
            every visitor sees the same category tiles. Keep each photo under about 1 MB
            for a smooth checkout.
          </p>
          <button type="button" className="text-button" onClick={handleReset}>
            Reset to default categories
          </button>
        </div>
      </section>

      <form
        ref={formRef}
        className={`admin-panel seller-form seller-category-form${isEditing ? ' is-editing' : ''}`}
        onSubmit={submit}
      >
        <div className="admin-panel__head">
          <div>
            <h2>{isEditing ? 'Edit category' : 'Add a category'}</h2>
            <p className="muted small">
              {isEditing
                ? 'Change the name, Hindi label, photo or short description.'
                : 'Create a new shelf for products that do not fit the existing categories.'}
            </p>
          </div>
        </div>

        {error && (
          <div className="form-alert" role="alert">
            <Icon name="alert" size={16} /> {error}
          </div>
        )}

        <div className="form-row">
          <label className="field">
            <span>Category name *</span>
            <input
              ref={nameRef}
              type="text"
              value={draft.name}
              onChange={update('name')}
              placeholder="e.g. Handicrafts"
              required
            />
          </label>
          <label className="field">
            <span>Hindi label</span>
            <input
              type="text"
              value={draft.hindi}
              onChange={update('hindi')}
              placeholder="e.g. हस्तशिल्प"
            />
          </label>
        </div>

        <label className="field">
          <span>Short description</span>
          <input
            type="text"
            value={draft.blurb}
            onChange={update('blurb')}
            placeholder="e.g. Handmade wood, brass and textile crafts"
          />
        </label>

        <label className="field field--compact">
          <span>Emoji fallback</span>
          <input
            type="text"
            value={draft.emoji}
            onChange={update('emoji')}
            maxLength={4}
            placeholder="🛍️"
          />
        </label>

        <ImageField
          key={editingId || 'new-category'}
          value={draft.image}
          onChange={(value) => setDraft((current) => ({ ...current, image: value }))}
          label="Category photo"
          alt="Category preview"
          uploadAria="Upload category photo"
          urlAria="Category image URL"
          hint="Upload a real photo for the home page tile, header menu and shop filter. JPG, PNG or WebP up to 15 MB; it is compressed automatically. You can also paste a hosted image link."
        />

        <div className="seller-category-preview">
          <span className="seller-category-preview__media">
            {draft.image ? (
              <img src={draft.image} alt="" />
            ) : (
              <span aria-hidden="true">{draft.emoji || '🛍️'}</span>
            )}
          </span>
          <div>
            <small>{draft.hindi || 'हिंदी'}</small>
            <strong>{draft.name || 'Category name'}</strong>
            <p>{draft.blurb || 'Short description appears here'}</p>
          </div>
        </div>

        <div className="modal__actions">
          {isEditing && (
            <button type="button" className="btn btn--ghost" onClick={startNew}>
              Cancel edit
            </button>
          )}
          <button type="submit" className="btn btn--primary">
            <Icon name={isEditing ? 'check' : 'plus'} size={16} />
            {isEditing ? 'Save changes' : 'Add category'}
          </button>
        </div>
      </form>
    </div>
  );
}

function SubCategoriesPanel() {
  const { categories, updateCategory, sync, retrySync } = useCategories();
  const { notify } = useToast();
  const [selectedId, setSelectedId] = useState(categories[0]?.id || '');
  const [drafts, setDrafts] = useState({});
  const [newNames, setNewNames] = useState('');
  const [checked, setChecked] = useState([]);
  const [error, setError] = useState('');

  const category = categories.find((item) => item.id === selectedId) || categories[0];
  const subs = Array.isArray(category?.subcategories) ? category.subcategories : [];

  useEffect(() => {
    if (category && category.id !== selectedId) setSelectedId(category.id);
  }, [category, selectedId]);

  useEffect(() => {
    setDrafts(Object.fromEntries(subs.map((sub) => [sub.id, sub.name])));
    setChecked([]);
    setNewNames('');
    setError('');
    // Sub category names are reset only when the seller switches category.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category?.id]);

  const publish = (next, message) => {
    try {
      updateCategory(category.id, { subcategories: next });
      notify(message);
      setError('');
      return true;
    } catch (err) {
      setError(err.message || 'Could not save these sub categories.');
      return false;
    }
  };

  const handleAdd = (event) => {
    event.preventDefault();
    const names = String(newNames)
      .split(',')
      .map((name) => name.trim())
      .filter(Boolean);
    if (!names.length) {
      setError('Enter at least one sub category name.');
      return;
    }

    const seen = new Set(subs.map((sub) => sub.name.toLowerCase()));
    const additions = [];
    for (const name of names) {
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const base = slugify(name) || makeId('sub', 4).toLowerCase();
      let id = base;
      let suffix = 2;
      const usedIds = new Set([...subs, ...additions].map((sub) => sub.id));
      while (usedIds.has(id)) {
        id = `${base}-${suffix}`;
        suffix += 1;
      }
      additions.push({ id, name });
    }

    if (!additions.length) {
      setError('Those sub categories already exist under this category.');
      return;
    }
    if (
      publish(
        [...subs, ...additions],
        `${additions.length} sub categor${additions.length === 1 ? 'y' : 'ies'} added to ${category.name}.`,
      )
    ) {
      setNewNames('');
    }
  };

  const handleRename = (sub) => {
    const name = String(drafts[sub.id] ?? sub.name).trim();
    if (name.length < 2) {
      setError('Sub category name must be at least 2 characters.');
      return;
    }
    if (
      subs.some(
        (item) => item.id !== sub.id && item.name.toLowerCase() === name.toLowerCase(),
      )
    ) {
      setError('Another sub category already uses this name.');
      return;
    }
    const next = subs.map((item) => (item.id === sub.id ? { ...item, name } : item));
    if (publish(next, `“${name}” saved.`)) {
      setDrafts((current) => ({ ...current, [sub.id]: name }));
    }
  };

  const handleSaveAll = () => {
    const seen = new Set();
    const next = [];
    for (const sub of subs) {
      const name = String(drafts[sub.id] ?? sub.name).trim();
      if (name.length < 2) {
        setError('Every sub category name must be at least 2 characters.');
        return;
      }
      const key = name.toLowerCase();
      if (seen.has(key)) {
        setError('Sub category names must be unique.');
        return;
      }
      seen.add(key);
      next.push({ ...sub, name });
    }
    publish(next, 'All sub category names saved.');
  };

  const handleDelete = (ids) => {
    const list = ids
      .map((id) => subs.find((sub) => sub.id === id))
      .filter(Boolean);
    if (!list.length) return;
    const label =
      list.length === 1 ? `“${list[0].name}”` : `${list.length} sub categories`;
    if (!window.confirm(`Delete ${label} from ${category.name}? This cannot be undone.`)) return;
    const next = subs.filter((sub) => !ids.includes(sub.id));
    if (publish(next, `${label} deleted from ${category.name}.`)) setChecked([]);
  };

  const toggleCheck = (id) => {
    setChecked((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  };

  if (!category) return null;

  return (
    <div className="seller-subcategories-layout">
      <section className="admin-panel seller-subcategory-panel">
        <div className="admin-panel__head">
          <div>
            <h2>Sub categories</h2>
            <p className="muted small">
              Create, rename or delete multiple sub categories under each category.
              Every change is published to the live website for all visitors.
            </p>
          </div>
        </div>

        <div
          className={`seller-sync seller-sync--${sync.status}`}
          role="status"
          title={sync.error || ''}
        >
          <span className="seller-sync__dot" aria-hidden="true" />
          {sync.status === 'loading' && <span>Connecting to the live store…</span>}
          {sync.status === 'saving' && <span>Publishing to the live website…</span>}
          {sync.status === 'live' && (
            <span>
              Live on the website for every visitor
              {sync.at
                ? ` · saved ${new Date(sync.at).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}`
                : ''}
            </span>
          )}
          {sync.status === 'offline' && (
            <span>
              Saved on this device, not yet on the website.{' '}
              {sync.error ? <span className="seller-sync__error">{sync.error}</span> : null}{' '}
              <button type="button" className="text-button" onClick={retrySync}>
                Retry now
              </button>
            </span>
          )}
        </div>

        <label className="field field--compact">
          <span>Category</span>
          <select value={category.id} onChange={(event) => setSelectedId(event.target.value)}>
            {categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>

        <form className="seller-subcategory-add" onSubmit={handleAdd}>
          <label className="field">
            <span>New sub categor{subs.length === 1 ? 'y' : 'ies'}</span>
            <input
              type="text"
              value={newNames}
              onChange={(event) => setNewNames(event.target.value)}
              placeholder="e.g. Atta, Rice, Dal"
            />
          </label>
          <button type="submit" className="btn btn--primary btn--sm">
            <Icon name="plus" size={15} /> Add
          </button>
        </form>
        <p className="fineprint">
          Type several names separated by commas to create multiple sub categories at
          once. Duplicate names are skipped automatically.
        </p>

        {error && (
          <div className="form-alert" role="alert">
            <Icon name="alert" size={16} /> {error}
          </div>
        )}

        <div className="seller-subcategory-toolbar">
          <label className="seller-subcategory-check">
            <input
              type="checkbox"
              checked={subs.length > 0 && checked.length === subs.length}
              onChange={(event) => setChecked(event.target.checked ? subs.map((sub) => sub.id) : [])}
            />
            <span>Select all</span>
          </label>
          <span className="fineprint">
            {subs.length} sub categor{subs.length === 1 ? 'y' : 'ies'} under {category.name}
          </span>
          <button
            type="button"
            className="btn btn--ghost btn--xs"
            onClick={handleSaveAll}
            disabled={!subs.length}
          >
            <Icon name="check" size={13} /> Save all names
          </button>
          <button
            type="button"
            className="btn btn--ghost btn--xs seller-category__delete"
            onClick={() => handleDelete(checked)}
            disabled={!checked.length}
          >
            <Icon name="trash" size={13} /> Delete selected
          </button>
        </div>

        {subs.length ? (
          <ul className="seller-subcategory-list">
            {subs.map((sub, index) => (
              <li key={sub.id} className="seller-subcategory">
                <input
                  type="checkbox"
                  checked={checked.includes(sub.id)}
                  onChange={() => toggleCheck(sub.id)}
                  aria-label={`Select ${sub.name}`}
                />
                <span className="seller-subcategory__index">{index + 1}</span>
                <input
                  className="seller-subcategory__name"
                  type="text"
                  value={drafts[sub.id] ?? sub.name}
                  onChange={(event) =>
                    setDrafts((current) => ({ ...current, [sub.id]: event.target.value }))
                  }
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      handleRename(sub);
                    }
                  }}
                  aria-label={`Rename ${sub.name}`}
                />
                <button
                  type="button"
                  className="btn btn--ghost btn--xs"
                  onClick={() => handleRename(sub)}
                >
                  <Icon name="check" size={13} /> Save
                </button>
                <button
                  type="button"
                  className="btn btn--ghost btn--xs seller-category__delete"
                  onClick={() => handleDelete([sub.id])}
                  aria-label={`Delete ${sub.name}`}
                >
                  <Icon name="trash" size={13} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="seller-subcategory-empty">
            No sub categories under <strong>{category.name}</strong> yet. Add one above to
            start organising products.
          </div>
        )}
      </section>
    </div>
  );
}

function ListProduct({ products, sellerListings, addProduct, notify, onManageSubcategories, deliveryEnabled }) {
  const { categories, getCategory } = useCategories();
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [created, setCreated] = useState(null);

  const selectedCategory = getCategory(form.category);
  const subcategories = selectedCategory?.subcategories || [];
  const isRentalCategory = form.category === 'hotel';
  const isProperty = form.category === 'realestate';
  const mode = retailMode(form.category);
  const stockLabel = isProperty
    ? 'Listings available *'
    : isRentalCategory
      ? 'Rooms / slots available *'
      : mode?.mode === 'grocery'
        ? 'Stock quantity *'
        : mode?.mode === 'fashion'
          ? 'Pieces in stock *'
          : mode?.mode === 'electronics'
            ? 'Units in stock *'
            : 'Stock quantity *';
  const priceLabel = isProperty
    ? (form.transactionType === 'Rent' ? 'Monthly rent (₹) *' : 'Expected price (₹) *')
    : isRentalCategory ? 'Price per night (₹) *' : 'Selling price (₹) *';
  const unitLabel = isProperty
    ? 'Configuration / size label *'
    : mode?.mode === 'fashion'
      ? 'Size / fit label *'
      : mode?.mode === 'electronics'
        ? 'Variant / pack label *'
        : 'Pack size / unit *';
  const sizesLabel = mode?.mode === 'fashion'
    ? 'Sizes (comma separated, e.g. S, M, L, XL)'
    : mode?.mode === 'electronics'
      ? 'Variants (e.g. 4 GB / 64 GB, 6 GB / 128 GB)'
      : 'Sizes / variants (optional)';

  const update = (key) => (event) => {
    const value =
      event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setForm((current) => ({ ...current, [key]: value }));
  };

  // Changing the main category resets the sub category so a stale value from
  // the previous category can never be published.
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

  const applyDraft = (suggestions) => {
    setForm((current) => ({
      ...current,
      name: suggestions.name || current.name,
      category: suggestions.category || current.category,
      ...(suggestions.category && suggestions.category !== current.category
        ? { subcategoryId: '', subcategory: '' }
        : {}),
      colour: suggestions.colour || current.colour,
      desc: suggestions.description || current.desc,
      unit: suggestions.unit || current.unit,
      emoji: suggestions.emoji || current.emoji,
      badge: suggestions.badge || current.badge,
      ...(suggestions.price ? { price: String(suggestions.price) } : {}),
    }));
    setError('');
  };

  const applyPhoto = ({ dataUrl, photo }) => {
    setForm((current) => ({
      ...current,
      image: dataUrl,
      imageCredit: photo.credit || '',
      imageCreditUrl: photo.sourceUrl || '',
    }));
  };

  const submit = (event) => {
    event.preventDefault();
    setError('');
    setCreated(null);

    if (form.name.trim().length < 2) return setError('Product name is required.');
    if (!form.unit.trim()) return setError('Add a pack size or unit (for example 500 g).');
    if (form.desc.trim().length < 10) {
      return setError('Write a description of at least 10 characters.');
    }

    const price = Number(form.price);
    const mrp = Number(form.mrp) || price;
    const stock = Number(form.stock);
    if (!Number.isFinite(price) || price <= 0) return setError('Enter a valid selling price.');
    if (!Number.isFinite(mrp) || mrp < price) {
      return setError('MRP must be greater than or equal to the selling price.');
    }
    if (!Number.isFinite(stock) || stock < 0) return setError('Stock cannot be negative.');

    const id = `${form.category.slice(0, 2)}-${slugify(form.name) || makeId('', 6).toLowerCase()}`;
    if (products.some((product) => product.id === id)) {
      return setError('A product with a very similar name already exists. Change the name slightly.');
    }

    const chosenSub = subcategories.find((sub) => sub.id === form.subcategoryId);

    const product = {
      id,
      name: form.name.trim(),
      category: form.category,
      subcategoryId: chosenSub?.id || '',
      subcategory: chosenSub?.name || '',
      colour: form.colour.trim(),
      desc: form.desc.trim(),
      emoji: form.emoji.trim() || '🛍️',
      image: form.image.trim(),
      imageCredit: String(form.imageCredit || '').trim(),
      imageCreditUrl: String(form.imageCreditUrl || '').trim(),
      unit: form.unit.trim(),
      price,
      mrp,
      stock,
      rating: Number(form.rating) || 4.5,
      reviews: 0,
      sizes: String(form.sizes || '')
        .split(',')
        .map((size) => size.trim())
        .filter(Boolean),
      popular: Boolean(form.popular),
      traveller: Boolean(form.traveller),
      new: Boolean(form.new),
      badge: form.badge.trim(),
      sellerListed: true,
      listedAt: new Date().toISOString(),
      ...(form.category === 'realestate' ? {
        propertyType: form.propertyType,
        transactionType: form.transactionType,
        bhk: form.bhk,
        area: String(form.area || '').trim(),
        furnishing: form.furnishing,
        possession: String(form.possession || '').trim(),
        postedBy: form.postedBy,
      } : {}),
      ...(mode?.mode === 'grocery' ? {
        brand: String(form.brand || '').trim(),
        foodType: form.foodType,
        shelfLife: String(form.shelfLife || '').trim(),
        storage: String(form.storage || '').trim(),
        deliveryWindow: String(form.deliveryWindow || '').trim(),
      } : {}),
      ...(mode?.mode === 'fashion' ? {
        brand: String(form.brand || '').trim(),
        fabric: String(form.fabric || '').trim(),
        fit: String(form.fit || '').trim(),
        pattern: String(form.pattern || '').trim(),
        occasion: String(form.occasion || '').trim(),
        washCare: String(form.washCare || '').trim(),
      } : {}),
      ...(mode?.mode === 'electronics' ? {
        brand: String(form.brand || '').trim(),
        modelNumber: String(form.modelNumber || '').trim(),
        ramStorage: String(form.ramStorage || '').trim(),
        displaySize: String(form.displaySize || '').trim(),
        battery: String(form.battery || '').trim(),
        connectivity: String(form.connectivity || '').trim(),
        warranty: String(form.warranty || '').trim(),
      } : {}),
    };

    try {
      addProduct(product);
      setCreated(product);
      setForm(emptyForm);
      notify(`${product.name} is now live on the storefront.`);
    } catch (err) {
      setError(err.message || 'Could not list this product.');
    }
  };

  const preview = {
    ...form,
    price: Number(form.price) || 0,
    mrp: Number(form.mrp) || Number(form.price) || 0,
    stock: Number(form.stock) || 0,
  };

  return (
    <div className="seller-list-layout">
      <form className="admin-panel seller-form" onSubmit={submit}>
        <div className="admin-panel__head">
          <div>
            <h2>List a new product</h2>
            <p className="muted small">
              Everything customers need to see before they add it to their cart.
            </p>
          </div>
        </div>

        {error && (
          <div className="form-alert" role="alert">
            <Icon name="alert" size={16} /> {error}
          </div>
        )}

        {created && (
          <div className="form-alert form-alert--success" role="status">
            <Icon name="check" size={16} />
            <span>
              <strong>{created.name}</strong> is live.{' '}
              <Link to={`/product/${created.id}`} className="text-link">
                View on storefront
              </Link>
            </span>
          </div>
        )}

        <AiListingAssistant
          categories={categories}
          form={form}
          onApply={applyDraft}
          onPhoto={applyPhoto}
          notify={notify}
        />

        <div className="form-row">
          <label className="field">
            <span>Product name *</span>
            <input
              type="text"
              value={form.name}
              onChange={update('name')}
              placeholder="e.g. Hand-painted Buddha wall hanging"
              required
            />
          </label>
          <label className="field">
            <span>Category *</span>
            <select value={form.category} onChange={handleCategoryChange}>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="form-row">
          <label className="field">
            <span>Sub category (under {selectedCategory?.name || 'category'})</span>
            <select
              value={form.subcategoryId}
              onChange={handleSubcategoryChange}
              disabled={subcategories.length === 0}
            >
              <option value="">
                {subcategories.length
                  ? 'No specific sub category'
                  : 'No sub categories added yet'}
              </option>
              {subcategories.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </select>
          </label>
          <div className="field seller-subcategory-field">
            <span className="fineprint">
              {subcategories.length
                ? `${subcategories.length} sub categor${subcategories.length === 1 ? 'y' : 'ies'} live for ${selectedCategory?.name} · published on the website instantly`
                : 'Add sub categories under Categories → Sub Category and they appear here immediately.'}
              {onManageSubcategories && (
                <>
                  {' '}
                  <button
                    type="button"
                    className="text-button"
                    onClick={onManageSubcategories}
                  >
                    Manage sub categories
                  </button>
                </>
              )}
            </span>
          </div>
        </div>

        {form.category === 'realestate' && (
          <div className="seller-property-block">
            <p className="seller-property-block__title">Property details (Magicbricks-style)</p>
            <div className="form-row">
              <label className="field">
                <span>Listing type *</span>
                <select value={form.transactionType} onChange={update('transactionType')}>
                  <option value="Buy">Buy / Sale</option>
                  <option value="Rent">Rent</option>
                </select>
              </label>
              <label className="field">
                <span>Property type *</span>
                <select value={form.propertyType} onChange={update('propertyType')}>
                  <option>Independent House</option>
                  <option>Apartment / Flat</option>
                  <option>Residential Plot</option>
                  <option>Agricultural Land</option>
                  <option>Shop / Commercial</option>
                  <option>PG / Hostel</option>
                </select>
              </label>
            </div>
            <div className="form-row">
              <label className="field">
                <span>BHK / configuration</span>
                <select value={form.bhk} onChange={update('bhk')}>
                  <option>1 BHK</option><option>2 BHK</option><option>3 BHK</option><option>4+ BHK</option>
                  <option>Plot</option><option>Commercial</option><option>PG</option>
                </select>
              </label>
              <label className="field">
                <span>Carpet / plot area</span>
                <input type="text" value={form.area} onChange={update('area')} placeholder="e.g. 1,450 sq ft / 1 acre" />
              </label>
            </div>
            <div className="form-row">
              <label className="field">
                <span>Furnishing</span>
                <select value={form.furnishing} onChange={update('furnishing')}>
                  <option>Unfurnished</option><option>Semi-furnished</option><option>Furnished</option><option>—</option>
                </select>
              </label>
              <label className="field">
                <span>Possession / availability</span>
                <input type="text" value={form.possession} onChange={update('possession')} placeholder="e.g. Ready to move / Available now" />
              </label>
            </div>
            <div className="form-row">
              <label className="field">
                <span>Posted by</span>
                <select value={form.postedBy} onChange={update('postedBy')}>
                  <option>Owner</option><option>Dealer</option><option>Builder</option>
                </select>
              </label>
              <div className="field">
                <span className="fineprint">Use sub categories like Buy Residential, Rent Residential, Plots &amp; Land, Commercial Property and PG / Hostel for Magicbricks-style browsing.</span>
              </div>
            </div>
          </div>
        )}

        {mode?.mode === 'grocery' && (
          <div className="seller-details-block">
            <p className="seller-details-block__title">Grocery details</p>
            <div className="form-row">
              <label className="field">
                <span>Brand</span>
                <input type="text" value={form.brand} onChange={update('brand')} placeholder="e.g. Amul, Aashirvaad, Local Farm" />
              </label>
              <label className="field">
                <span>Food type</span>
                <select value={form.foodType} onChange={update('foodType')}>
                  <option>Veg</option><option>Non-veg</option><option>Not applicable</option>
                </select>
              </label>
            </div>
            <div className="form-row form-row--three">
              <label className="field">
                <span>Shelf life</span>
                <input type="text" value={form.shelfLife} onChange={update('shelfLife')} placeholder="e.g. 3 months / 2 days" />
              </label>
              <label className="field">
                <span>Storage</span>
                <input type="text" value={form.storage} onChange={update('storage')} placeholder="e.g. Cool & dry / Refrigerate" />
              </label>
              {deliveryEnabled && (
                <label className="field">
                  <span>Delivery window</span>
                  <input type="text" value={form.deliveryWindow} onChange={update('deliveryWindow')} placeholder="e.g. 30-min local delivery" />
                </label>
              )}
            </div>
          </div>
        )}

        {mode?.mode === 'fashion' && (
          <div className="seller-details-block">
            <p className="seller-details-block__title">Apparel details (Flipkart-style)</p>
            <div className="form-row form-row--three">
              <label className="field">
                <span>Brand / label</span>
                <input type="text" value={form.brand} onChange={update('brand')} placeholder="e.g. Jaiswal Vastralaya" />
              </label>
              <label className="field">
                <span>Fabric</span>
                <input type="text" value={form.fabric} onChange={update('fabric')} placeholder="e.g. Pure Cotton, Chanderi" />
              </label>
              <label className="field">
                <span>Fit</span>
                <select value={form.fit} onChange={update('fit')}>
                  <option>Regular Fit</option><option>Straight Fit</option><option>Slim Fit</option>
                  <option>Relaxed Fit</option><option>Comfort Fit</option><option>Free Size</option>
                </select>
              </label>
            </div>
            <div className="form-row form-row--three">
              <label className="field">
                <span>Pattern / work</span>
                <input type="text" value={form.pattern} onChange={update('pattern')} placeholder="e.g. Hand Block Print, Zari Border" />
              </label>
              <label className="field">
                <span>Occasion</span>
                <input type="text" value={form.occasion} onChange={update('occasion')} placeholder="e.g. Daily Wear, Festive" />
              </label>
              <label className="field">
                <span>Wash care</span>
                <input type="text" value={form.washCare} onChange={update('washCare')} placeholder="e.g. Gentle machine wash" />
              </label>
            </div>
          </div>
        )}

        {mode?.mode === 'electronics' && (
          <div className="seller-details-block">
            <p className="seller-details-block__title">Electronics details (Flipkart-style)</p>
            <div className="form-row form-row--three">
              <label className="field">
                <span>Brand</span>
                <input type="text" value={form.brand} onChange={update('brand')} placeholder="e.g. Xiaomi, Samsung, boAt" />
              </label>
              <label className="field">
                <span>Model number</span>
                <input type="text" value={form.modelNumber} onChange={update('modelNumber')} placeholder="e.g. Redmi 12C" />
              </label>
              <label className="field">
                <span>RAM / Storage</span>
                <input type="text" value={form.ramStorage} onChange={update('ramStorage')} placeholder="e.g. 4 GB RAM · 64 GB Storage" />
              </label>
            </div>
            <div className="form-row form-row--three">
              <label className="field">
                <span>Display</span>
                <input type="text" value={form.displaySize} onChange={update('displaySize')} placeholder="e.g. 6.71 inch HD+" />
              </label>
              <label className="field">
                <span>Battery</span>
                <input type="text" value={form.battery} onChange={update('battery')} placeholder="e.g. 5000 mAh" />
              </label>
              <label className="field">
                <span>Connectivity</span>
                <input type="text" value={form.connectivity} onChange={update('connectivity')} placeholder="e.g. 4G · Dual SIM · Wi-Fi" />
              </label>
            </div>
            <label className="field">
              <span>Warranty</span>
              <input type="text" value={form.warranty} onChange={update('warranty')} placeholder="e.g. 1 year brand warranty" />
            </label>
          </div>
        )}

        <div className="form-row">
          <label className="field">
            <span>{form.category==='realestate' ? 'Locality / area *' : mode?.mode === 'fashion' ? 'Colour / shade' : mode?.mode === 'electronics' ? 'Colour / finish' : 'Colour / finish'}</span>
            <input
              type="text"
              value={form.colour}
              onChange={update('colour')}
              placeholder={form.category==='realestate' ? 'e.g. Jetavana Road, Shravasti' : 'e.g. Maroon, gold, natural wood'}
            />
          </label>
          <label className="field">
            <span>Offer badge (optional)</span>
            <input
              type="text"
              value={form.badge}
              onChange={update('badge')}
              placeholder="e.g. Handmade, Limited stock"
            />
          </label>
        </div>

        <label className="field">
          <span>Description *</span>
          <textarea
            rows={4}
            value={form.desc}
            onChange={update('desc')}
            placeholder="Tell customers about the material, size, care and story of this product."
            required
          />
        </label>

        <div className="form-row form-row--three">
          <label className="field">
            <span>{priceLabel}</span>
            <input type="number" min="1" value={form.price} onChange={update('price')} required />
          </label>
          <label className="field">
            <span>MRP (₹)</span>
            <input type="number" min="1" value={form.mrp} onChange={update('mrp')} />
          </label>
          <label className="field">
            <span>{stockLabel}</span>
            <input type="number" min="0" value={form.stock} onChange={update('stock')} required />
          </label>
        </div>

        <div className="form-row">
          <label className="field">
            <span>{unitLabel}</span>
            <input
              type="text"
              value={form.unit}
              onChange={update('unit')}
              placeholder={mode?.mode === 'fashion' ? 'e.g. Women · Cotton / Men · Linen' : mode?.mode === 'electronics' ? 'e.g. 4 GB / 64 GB · Dual SIM' : 'e.g. 1 piece, 500 g, 1 litre'}
              required
            />
          </label>
          <label className="field">
            <span>{sizesLabel}</span>
            <input
              type="text"
              value={form.sizes}
              onChange={update('sizes')}
              placeholder={mode?.mode === 'electronics' ? '4 GB / 64 GB, 6 GB / 128 GB' : 'S, M, L, XL'}
            />
          </label>
        </div>

        <div className="form-row">
          <label className="field">
            <span>Emoji tile</span>
            <input type="text" value={form.emoji} onChange={update('emoji')} maxLength={4} />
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

        <ImageField
          value={form.image}
          onChange={(value) =>
            setForm((current) => ({
              ...current,
              image: value,
              imageCredit: '',
              imageCreditUrl: '',
            }))
          }
          hint="Upload a real photo from your phone or computer — it is compressed automatically. You can also paste a hosted image link."
        />

        <div className="check-row-group">
          <label className="check-row">
            <input type="checkbox" checked={form.popular} onChange={update('popular')} />
            <span>Bestseller</span>
          </label>
          <label className="check-row">
            <input type="checkbox" checked={form.traveller} onChange={update('traveller')} />
            <span>Traveller favourite</span>
          </label>
          <label className="check-row">
            <input type="checkbox" checked={form.new} onChange={update('new')} />
            <span>New arrival</span>
          </label>
        </div>

        <div className="modal__actions">
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => {
              setForm(emptyForm);
              setError('');
              setCreated(null);
            }}
          >
            Clear form
          </button>
          <button type="submit" className="btn btn--primary">
            <Icon name="plus" size={16} /> Publish product
          </button>
        </div>
      </form>

      <aside className="seller-side">
        <section className="admin-panel">
          <div className="admin-panel__head">
            <h2>Live preview</h2>
            <span className="muted small">Storefront tile</span>
          </div>
          <div className="seller-preview">
            <div className="seller-preview__media">
              {preview.image ? (
                <img src={preview.image} alt="" />
              ) : (
                <span aria-hidden="true">{preview.emoji || '🛍️'}</span>
              )}
            </div>
            <div className="seller-preview__body">
              <small>
                {getCategory(preview.category)?.name}
                {preview.subcategory ? ` · ${preview.subcategory}` : ''}
              </small>
              <strong>{preview.name || 'Your product name'}</strong>
              <p>{preview.colour || 'Colour / finish appears here'}</p>
              <div>
                <span>{formatMoney(preview.price)}</span>
                {preview.mrp > preview.price && <s>{formatMoney(preview.mrp)}</s>}
              </div>
              <span className="tag">{preview.unit || 'Pack size'}</span>
            </div>
          </div>
          <p className="fineprint">
            Products are published to the shared catalogue and appear on the live
            storefront for every visitor within a few seconds.
          </p>
        </section>

        <section className="admin-panel">
          <div className="admin-panel__head">
            <h2>Your listings</h2>
            <span className="muted small">{sellerListings.length} added here</span>
          </div>
          {sellerListings.length === 0 ? (
            <p className="muted small">
              New products you publish from this panel will appear here.
            </p>
          ) : (
            <ul className="seller-listings">
              {sellerListings.slice(0, 8).map((product) => (
                <li key={product.id}>
                  <span className="seller-listings__emoji" aria-hidden="true">
                    {product.image ? (
                      <img src={product.image} alt="" />
                    ) : (
                      product.emoji
                    )}
                  </span>
                  <div>
                    <Link to={`/product/${product.id}`}>{product.name}</Link>
                    <small>
                      {formatMoney(product.price)} · {product.stock} in stock
                      {resolveSubcategory(product, getCategory)?.name
                        ? ` · ${resolveSubcategory(product, getCategory).name}`
                        : ''}
                    </small>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Link to="/admin/products" className="btn btn--ghost btn--block btn--sm">
            Manage full catalogue <Icon name="arrow" size={14} />
          </Link>
        </section>
      </aside>
    </div>
  );
}

function OrdersPanel({
  orders,
  notificationLog,
  emailingId,
  onAdvance,
  onDispatch,
  onCancel,
  onEmail,
}) {
  const [filter, setFilter] = useState('All');
  const visible = orders.filter((order) => matchesFilter(order, filter));
  const counts = {
    new: orders.filter((order) => order.status === 'Placed').length,
    progress: orders.filter((order) =>
      ['Accepted', 'Packed', 'Out for delivery'].includes(order.status),
    ).length,
    delivered: orders.filter((order) => order.status === 'Delivered').length,
    cancelled: orders.filter((order) => order.status === 'Cancelled').length,
  };

  return (
    <div className="seller-orders">
      <div className="seller-mini-stats">
        <div>
          <span>New orders</span>
          <strong>{counts.new}</strong>
        </div>
        <div>
          <span>In progress</span>
          <strong>{counts.progress}</strong>
        </div>
        <div>
          <span>Delivered</span>
          <strong>{counts.delivered}</strong>
        </div>
        <div>
          <span>Cancelled</span>
          <strong>{counts.cancelled}</strong>
        </div>
      </div>

      <div className="admin-panel">
        <div className="table-toolbar">
          <div className="seller-filter-row">
            {statusFilters.map((option) => (
              <button
                key={option}
                type="button"
                className={`seller-filter${filter === option ? ' is-active' : ''}`}
                onClick={() => setFilter(option)}
              >
                {option}
              </button>
            ))}
          </div>
          <span className="muted small">
            {visible.length} of {orders.length} orders
          </span>
        </div>

        {visible.length === 0 ? (
          <div className="admin-empty">
            <span aria-hidden="true">🧾</span>
            <h3>No orders in this view</h3>
            <p>New customer orders will appear here automatically.</p>
          </div>
        ) : (
          <div className="seller-order-list">
            {visible.map((order) => (
              <SellerOrderCard
                key={`${order.id}-${order.updatedAt}`}
                order={order}
                emailing={emailingId === order.id}
                onAdvance={onAdvance}
                onDispatch={onDispatch}
                onCancel={onCancel}
                onEmail={onEmail}
              />
            ))}
          </div>
        )}
      </div>

      <section className="admin-panel">
        <div className="admin-panel__head">
          <div>
            <h2>Email alerts</h2>
            <p className="muted small">
              New orders go to SHOPSHRAVASTI@GMAIL.COM. On the very first email,
              FormSubmit sends a one-time activation link to that inbox — click
              it once and every later alert arrives automatically. Customer
              updates are sent through the same form with the customer in CC;
              use <strong>Mail app</strong> or WhatsApp for a guaranteed send.
            </p>
          </div>
        </div>
        {notificationLog.length === 0 ? (
          <p className="muted small">No email attempts recorded yet.</p>
        ) : (
          <ul className="seller-notifications">
            {notificationLog.slice(0, 10).map((entry) => (
              <li key={entry.id}>
                <span className={`tag ${entry.status === 'sent' ? 'tag--green' : ''}`}>
                  {entry.status}
                </span>
                <div>
                  <strong>{entry.type.replace(/-/g, ' ')}</strong>
                  <small>
                    {entry.orderId} → {entry.to} · {formatDate(entry.at)}
                  </small>
                  {entry.detail && <small>{entry.detail}</small>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function SellerOrderCard({ order, emailing, onAdvance, onDispatch, onCancel, onEmail }) {
  const [dispatchOpen, setDispatchOpen] = useState(false);
  const [tracking, setTracking] = useState({
    partner: order.tracking?.partner || DELIVERY_PARTNERS[0],
    trackingId: order.tracking?.trackingId || '',
    eta: order.tracking?.eta || suggestEta(),
    riderPhone: order.tracking?.riderPhone || '',
    note: order.tracking?.note || '',
  });
  const message = buildTrackingMessage(order);
  const itemCount = order.items.reduce((sum, item) => sum + item.qty, 0);

  const submitDispatch = (event) => {
    event.preventDefault();
    if (!tracking.trackingId.trim()) return;
    onDispatch(order, {
      partner: tracking.partner.trim(),
      trackingId: tracking.trackingId.trim(),
      eta: tracking.eta.trim(),
      riderPhone: tracking.riderPhone.trim(),
      note: tracking.note.trim(),
    });
    setDispatchOpen(false);
  };

  return (
    <article className="seller-order">
      <header className="seller-order__head">
        <div>
          <Link to={`/admin/orders/${order.id}`} className="mono seller-order__id">
            {order.id}
          </Link>
          <span className="muted small">
            {formatDate(order.createdAt)} · {itemCount} items · {formatPayment(order.payment)}
          </span>
        </div>
        <div className="seller-order__head-right">
          <StatusChip status={order.status} />
          <strong>{formatMoney(order.totals.total)}</strong>
        </div>
      </header>

      <div className="seller-order__grid">
        <div>
          <span className="admin-label">Customer</span>
          <strong>{order.customer.name}</strong>
          <p>
            <a href={`tel:${order.customer.phone}`}>{order.customer.phone}</a>
          </p>
          <p className="muted small">{order.customer.email || 'No email provided'}</p>
          {order.userId ? (
            <span className="tag tag--green">Registered</span>
          ) : (
            <span className="tag">Guest</span>
          )}
        </div>
        <div>
          <span className="admin-label">Delivery address</span>
          <address className="address-display address-display--compact">
            <span>{order.address.line1}</span>
            {order.address.line2 && <span>{order.address.line2}</span>}
            {order.address.landmark && <span>{landmarkText(order.address.landmark)}</span>}
            <span>
              {order.address.area}, {order.address.city} — {order.address.pincode}
            </span>
          </address>
        </div>
        <div>
          <span className="admin-label">Items</span>
          <ul className="seller-order__items">
            {order.items.map((item) => (
              <li key={`${item.id}-${item.size}`}>
                <span aria-hidden="true">{item.emoji}</span>
                <span>
                  {item.name}
                  {item.size ? ` · ${item.size}` : ''}
                  {item.colour ? ` · ${item.colour}` : ''}
                  <strong> × {item.qty}</strong>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <span className="admin-label">Tracking</span>
          {order.tracking ? (
            <div className="seller-order__tracking">
              <p>
                <strong>{order.tracking.partner || 'Store rider'}</strong>
              </p>
              <p className="mono">{order.tracking.trackingId || '—'}</p>
              <p className="muted small">Expected by {order.tracking.eta || '—'}</p>
              {order.tracking.riderPhone && (
                <p className="muted small">Rider: {order.tracking.riderPhone}</p>
              )}
            </div>
          ) : (
            <p className="muted small">Not dispatched yet.</p>
          )}
          {order.orderNote && (
            <p className="seller-order__note">
              <strong>Note:</strong> {order.orderNote}
            </p>
          )}
        </div>
      </div>

      {dispatchOpen && (
        <form className="dispatch-form seller-dispatch" onSubmit={submitDispatch}>
          <h3>Dispatch this order</h3>
          <div className="form-row form-row--three">
            <label className="field field--compact">
              <span>Partner</span>
              <select
                value={tracking.partner}
                onChange={(event) =>
                  setTracking((current) => ({ ...current, partner: event.target.value }))
                }
              >
                {DELIVERY_PARTNERS.map((partner) => (
                  <option key={partner}>{partner}</option>
                ))}
              </select>
            </label>
            <label className="field field--compact">
              <span>Tracking ID</span>
              <input
                type="text"
                value={tracking.trackingId}
                onChange={(event) =>
                  setTracking((current) => ({ ...current, trackingId: event.target.value }))
                }
                placeholder="e.g. TRK8F2K91"
                required
              />
            </label>
            <label className="field field--compact">
              <span>Expected by</span>
              <input
                type="text"
                value={tracking.eta}
                onChange={(event) =>
                  setTracking((current) => ({ ...current, eta: event.target.value }))
                }
                placeholder="e.g. 7:45 PM"
              />
            </label>
          </div>
          <div className="form-row">
            <label className="field field--compact">
              <span>Rider phone</span>
              <input
                type="tel"
                value={tracking.riderPhone}
                onChange={(event) =>
                  setTracking((current) => ({ ...current, riderPhone: event.target.value }))
                }
                placeholder="Rider contact"
              />
            </label>
            <label className="field field--compact">
              <span>Note for customer</span>
              <input
                type="text"
                value={tracking.note}
                onChange={(event) =>
                  setTracking((current) => ({ ...current, note: event.target.value }))
                }
                placeholder="Rider is 5 minutes away"
              />
            </label>
          </div>
          <div className="form-row form-row--buttons">
            <button type="submit" className="btn btn--primary btn--sm">
              <Icon name="truck" size={15} /> Start delivery &amp; email tracking
            </button>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => setDispatchOpen(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <footer className="seller-order__actions">
        <div className="seller-order__primary">
          {order.status === 'Placed' && (
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() =>
                onAdvance(order, 'Accepted', 'Store accepted your order and started packing.')
              }
            >
              <Icon name="check" size={15} /> Accept order
            </button>
          )}
          {order.status === 'Accepted' && (
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() =>
                onAdvance(order, 'Packed', 'Your order is packed and waiting for a rider.')
              }
            >
              <Icon name="package" size={15} /> Mark packed
            </button>
          )}
          {order.status === 'Packed' && (
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() => setDispatchOpen((value) => !value)}
            >
              <Icon name="truck" size={15} /> Dispatch
            </button>
          )}
          {order.status === 'Out for delivery' && (
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() =>
                onAdvance(order, 'Delivered', 'Order delivered. Thank you for shopping local!')
              }
            >
              <Icon name="check" size={15} /> Mark delivered
            </button>
          )}
          {CANCELLABLE.includes(order.status) && (
            <button
              type="button"
              className="btn btn--danger-ghost btn--sm"
              onClick={() => onCancel(order)}
            >
              <Icon name="close" size={15} /> Cancel
            </button>
          )}
          <Link to={`/admin/orders/${order.id}`} className="btn btn--ghost btn--sm">
            Full order &amp; invoice <Icon name="arrow" size={14} />
          </Link>
        </div>
        <div className="seller-order__share">
          <a
            href={whatsappLink(order, message)}
            target="_blank"
            rel="noreferrer"
            className="btn btn--ghost btn--xs"
            aria-label={`WhatsApp tracking to ${order.customer.name}`}
          >
            <Icon name="whatsapp" size={14} /> WhatsApp
          </a>
          <a
            href={smsLink(order, message)}
            className="btn btn--ghost btn--xs"
            aria-label={`SMS tracking to ${order.customer.name}`}
          >
            <Icon name="phone" size={14} /> SMS
          </a>
          <button
            type="button"
            className="btn btn--ghost btn--xs"
            onClick={() => onEmail(order)}
            disabled={!order.customer.email || emailing}
          >
            <Icon name="mail" size={14} /> {emailing ? 'Sending…' : 'Auto-email'}
          </button>
          {order.customer.email && (
            <a
              href={mailtoLink(order, undefined, message)}
              className="btn btn--ghost btn--xs"
              aria-label={`Open mail app to email ${order.customer.name}`}
            >
              <Icon name="arrow" size={14} /> Mail app
            </a>
          )}
        </div>
      </footer>
    </article>
  );
}

function HomeBannersPanel({ settings, setHomeBanners, notify }) {
  const savedKey = JSON.stringify(Array.isArray(settings.homeBanners) ? settings.homeBanners : []);
  const buildSlots = () => {
    const saved = JSON.parse(savedKey);
    return Array.from({ length: MAX_HOME_BANNERS }, (_, index) =>
      sanitizeBanner(saved[index] || DEFAULT_HOME_BANNERS[index], index),
    );
  };
  const [slots, setSlots] = useState(buildSlots);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setSlots(buildSlots());
  }, [savedKey]);

  const updateSlot = (index, patch) => {
    setSlots((current) =>
      current.map((slot, i) => (i === index ? { ...slot, ...patch } : slot)),
    );
  };

  const save = async () => {
    setBusy(true);
    try {
      await setHomeBanners(slots);
      notify('Home banner images saved. Website and app will show them now.', 'success');
    } catch (err) {
      notify(err.message || 'Could not save banner images.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    setBusy(true);
    try {
      await setHomeBanners(DEFAULT_HOME_BANNERS.map((banner, index) => sanitizeBanner(banner, index)));
      notify('Home banners reset to the default offer posters.', 'success');
    } catch (err) {
      notify(err.message || 'Could not reset banners.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-panel banner-editor">
      <div className="banner-editor__intro">
        <div>
          <h2>Home banner posters</h2>
          <p className="muted small">
            Add up to 3 catalogue or offer images to the floating banner between the quick line
            and “Shop By Category”. Uploaded images appear on the website and in the app.
          </p>
        </div>
        <div className="banner-editor__actions">
          <button
            type="button"
            className="btn btn--primary"
            onClick={save}
            disabled={busy}
          >
            <Icon name="check" size={15} /> {busy ? 'Saving…' : 'Save banner images'}
          </button>
          <button
            type="button"
            className="btn btn--outline"
            onClick={reset}
            disabled={busy}
          >
            Reset to defaults
          </button>
        </div>
      </div>

      <div className="banner-editor__grid">
        {slots.map((slot, index) => (
          <div key={slot.id || index} className="banner-slot">
            <div className="banner-slot__head">
              <strong>Poster {index + 1}</strong>
              <label className="banner-slot__toggle">
                <input
                  type="checkbox"
                  checked={slot.enabled}
                  onChange={(event) => updateSlot(index, { enabled: event.target.checked })}
                />
                Show on home
              </label>
            </div>

            <ImageField
              value={slot.image}
              onChange={(image) => updateSlot(index, { image })}
              label="Banner poster image"
              alt={`Home banner ${index + 1}`}
              uploadAria={`Upload home banner image ${index + 1}`}
              urlAria={`Home banner image link ${index + 1}`}
              maxSize={1400}
              targetBytes={85 * 1024}
              hint="Upload a wide poster (offer, product catalogue or announcement), or paste an image link. JPG / PNG / WebP up to 15 MB."
            />

            <div className="banner-slot__fields">
              <label className="field">
                <span>Headline / offer title</span>
                <input
                  type="text"
                  value={slot.title}
                  onChange={(event) => updateSlot(index, { title: event.target.value })}
                  placeholder="e.g. Fresh Grocery Deals"
                  maxLength={80}
                />
              </label>
              <label className="field">
                <span>Small label</span>
                <input
                  type="text"
                  value={slot.eyebrow}
                  onChange={(event) => updateSlot(index, { eyebrow: event.target.value })}
                  placeholder="e.g. LIMITED OFFER"
                  maxLength={48}
                />
              </label>
              <label className="field">
                <span>Offer line / subtitle</span>
                <input
                  type="text"
                  value={slot.subtitle}
                  onChange={(event) => updateSlot(index, { subtitle: event.target.value })}
                  placeholder="e.g. Up to 20% off till Sunday"
                  maxLength={120}
                />
              </label>
              <label className="field">
                <span>Button text</span>
                <input
                  type="text"
                  value={slot.cta}
                  onChange={(event) => updateSlot(index, { cta: event.target.value })}
                  placeholder="e.g. Shop now"
                  maxLength={40}
                />
              </label>
              <label className="field">
                <span>Button link (optional)</span>
                <input
                  type="text"
                  value={slot.link}
                  onChange={(event) => updateSlot(index, { link: event.target.value })}
                  placeholder="/shop?category=grocery"
                  maxLength={300}
                />
              </label>
              <label className="field">
                <span>Poster theme (when no image)</span>
                <select
                  value={slot.theme}
                  onChange={(event) => updateSlot(index, { theme: event.target.value })}
                >
                  <option value="green">Store green</option>
                  <option value="wine">Katra wine</option>
                  <option value="gold">Festive gold</option>
                </select>
              </label>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
