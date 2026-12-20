/**
 * Shared storefront categories.
 *
 * Categories must be identical for every visitor, so they live in a small
 * public Firestore collection instead of only in the seller's browser. Reads go
 * through the REST API (works on mobile networks where the streaming SDK cannot
 * connect) and a tiny sync document is polled, so a rename, reorder or new photo
 * appears on the storefront and on other devices without a refresh.
 */
import {
  bumpSync,
  commitDocuments,
  deleteDocument,
  ensureSyncDoc,
  listDocuments,
  setDocument,
  subscribeSync,
  SYNC_PATH,
} from './firestoreRest';

const COLLECTION = 'categories';

/** Keep sub categories as stable { id, name } pairs across Firestore round trips. */
export function normaliseSubcategories(value) {
  if (!Array.isArray(value)) return [];
  const used = new Set();
  return value
    .map((item, index) => {
      const name = String(item?.name ?? item ?? '')
        .trim()
        .slice(0, 60);
      if (!name) return null;
      let id = String(item?.id ?? '').trim() || `sub-${index + 1}`;
      while (used.has(id)) id = `${id}-${index + 1}`;
      used.add(id);
      return { id, name };
    })
    .filter(Boolean);
}

function toFields(category, order) {
  return {
    id: String(category.id ?? ''),
    name: String(category.name ?? ''),
    hindi: String(category.hindi ?? ''),
    emoji: String(category.emoji ?? ''),
    image: String(category.image ?? ''),
    blurb: String(category.blurb ?? ''),
    tint: String(category.tint ?? ''),
    accent: String(category.accent ?? ''),
    subcategories: normaliseSubcategories(category.subcategories),
    order: Number(order) || 0,
  };
}

function fromData(data) {
  const value = (key) => String(data[key] ?? '');
  return {
    id: value('id'),
    name: value('name'),
    hindi: value('hindi'),
    emoji: value('emoji'),
    image: value('image'),
    blurb: value('blurb'),
    tint: value('tint') || '#eef7ee',
    accent: value('accent') || '#2e7d32',
    subcategories: normaliseSubcategories(data.subcategories),
    order: Number(data.order) || 0,
  };
}

const sortCategories = (list) =>
  [...list]
    .sort((a, b) => a.order - b.order)
    .map(({ order, ...category }) => category);

export async function fetchSharedCategories() {
  const documents = await listDocuments(COLLECTION);
  return sortCategories(documents.map(fromData));
}

/** Live updates from every device. Returns an unsubscribe function. */
export function subscribeSharedCategories(onChange) {
  return subscribeSync(['categoriesAt'], () => {
    fetchSharedCategories()
      .then(onChange)
      .catch(() => {
        /* offline: the next change or a retry will refresh again */
      });
  });
}

export async function saveSharedCategory(category, order) {
  await setDocument(`${COLLECTION}/${category.id}`, toFields(category, order));
  await bumpSync('categoriesAt');
}

export async function deleteSharedCategory(id) {
  await deleteDocument(`${COLLECTION}/${id}`);
  await bumpSync('categoriesAt');
}

/** Write every category (used for reset and first-run seeding). */
export async function saveAllSharedCategories(categories) {
  const existing = await fetchSharedCategories().catch(() => []);
  const keep = new Set(categories.map((category) => category.id));
  await ensureSyncDoc();
  const operations = [
    ...categories.map((category, index) => ({
      type: 'set',
      path: `${COLLECTION}/${category.id}`,
      fields: toFields(category, index),
    })),
    ...existing
      .filter((category) => !keep.has(category.id))
      .map((category) => ({ type: 'delete', path: `${COLLECTION}/${category.id}` })),
    {
      type: 'update',
      path: SYNC_PATH,
      fields: { categoriesAt: Date.now() },
    },
  ];
  await commitDocuments(operations);
}
