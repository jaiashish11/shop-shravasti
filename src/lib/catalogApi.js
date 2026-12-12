/**
 * Shared storefront categories.
 *
 * The rest of the demo store keeps its data in localStorage, which means a
 * seller's edits only exist on their own phone. Categories are the one thing
 * that must be identical for every visitor, so they are also written to a
 * small public Firestore collection. Reads are public; writes are restricted
 * to the document shape by firestore.rules (the seller panel has no server-
 * side login, so the rules cannot authenticate individual sellers).
 */

const PROJECT_ID = 'shop-shravasti';
const DATABASE_ID = 'default';
const API_KEY = 'AIzaSyDNyTMVpFJtIzXf_VhuWaqKYPyrxzzsi1w';
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents`;

const string = (value) => ({ stringValue: String(value ?? '') });
const integer = (value) => ({ integerValue: String(value) });

function toFields(category, order) {
  return {
    id: string(category.id),
    name: string(category.name),
    hindi: string(category.hindi),
    emoji: string(category.emoji),
    image: string(category.image),
    blurb: string(category.blurb),
    tint: string(category.tint),
    accent: string(category.accent),
    order: integer(order),
  };
}

function fromDoc(doc) {
  const fields = doc.fields || {};
  const value = (key) => fields[key]?.stringValue ?? '';
  const id = value('id') || String(doc.name || '').split('/').pop();
  return {
    id,
    name: value('name'),
    hindi: value('hindi'),
    emoji: value('emoji'),
    image: value('image'),
    blurb: value('blurb'),
    tint: value('tint') || '#eef7ee',
    accent: value('accent') || '#2e7d32',
    order: Number(fields.order?.integerValue ?? 0),
  };
}

async function request(url, options) {
  const response = await fetch(url, { cache: 'no-store', ...options });
  if (!response.ok) {
    let message = `Store server responded with ${response.status}.`;
    try {
      const body = await response.json();
      message = body?.error?.message || message;
    } catch {
      /* keep the status message */
    }
    throw new Error(message);
  }
  return response.json();
}

export async function fetchSharedCategories() {
  const data = await request(`${BASE}/categories?key=${API_KEY}&pageSize=300`);
  return (data.documents || [])
    .map(fromDoc)
    .sort((a, b) => a.order - b.order)
    .map(({ order, ...category }) => category);
}

export async function saveSharedCategory(category, order) {
  const id = encodeURIComponent(category.id);
  return request(`${BASE}/categories/${id}?key=${API_KEY}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: toFields(category, order) }),
  });
}

export async function deleteSharedCategory(id) {
  return request(`${BASE}/categories/${encodeURIComponent(id)}?key=${API_KEY}`, {
    method: 'DELETE',
  });
}

/** Write every category (used for reset and first-run seeding). */
export async function saveAllSharedCategories(categories) {
  const existing = await fetchSharedCategories().catch(() => []);
  const keep = new Set(categories.map((category) => category.id));
  await Promise.all([
    ...categories.map((category, index) => saveSharedCategory(category, index)),
    ...existing
      .filter((category) => !keep.has(category.id))
      .map((category) => deleteSharedCategory(category.id)),
  ]);
}
