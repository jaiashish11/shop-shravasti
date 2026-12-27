/**
 * Minimal Firestore REST client.
 *
 * The storefront is a static app, so there is no server to hold a socket open.
 * Firestore's REST API is used for reads and writes, and a tiny "version"
 * document is polled to know when another device changed something. This keeps
 * the live-sync behaviour working on mobile networks and restrictive proxies
 * where the Firestore streaming SDK cannot connect.
 */

const PROJECT_ID = 'shop-shravasti';
const DATABASE_ID = 'default';
const API_KEY = 'AIzaSyDNyTMVpFJtIzXf_VhuWaqKYPyrxzzsi1w';
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents`;
const DOC_ROOT = `projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents`;

export const encodeString = (value) => ({ stringValue: String(value ?? '') });
export const encodeInteger = (value) => ({ integerValue: String(Math.trunc(Number(value) || 0)) });

export function decodeValue(value) {
  if (!value || typeof value !== 'object') return null;
  if ('stringValue' in value) return value.stringValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return Number(value.doubleValue);
  if ('booleanValue' in value) return Boolean(value.booleanValue);
  if ('nullValue' in value) return null;
  if ('timestampValue' in value) return value.timestampValue;
  if ('arrayValue' in value) {
    return (value.arrayValue.values || []).map(decodeValue);
  }
  if ('mapValue' in value) {
    return decodeFields(value.mapValue.fields || {});
  }
  return null;
}

export function decodeFields(fields = {}) {
  const result = {};
  for (const [key, value] of Object.entries(fields)) {
    result[key] = decodeValue(value);
  }
  return result;
}

const encodeValue = (value) => {
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') {
    return Number.isInteger(value) ? encodeInteger(value) : { doubleValue: value };
  }
  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map(encodeValue) } };
  }
  if (value && typeof value === 'object') {
    return { mapValue: { fields: encodeFields(value) } };
  }
  return encodeString(value);
};

export const encodeFields = (object = {}) => {
  const fields = {};
  for (const [key, value] of Object.entries(object)) {
    fields[key] = encodeValue(value);
  }
  return fields;
};

const api = (path, query = '') => `${BASE}${path}?key=${API_KEY}${query}`;

async function request(url, options) {
  const response = await fetch(url, { cache: 'no-store', ...options });
  if (!response.ok) {
    let message = `Store server responded with ${response.status}.`;
    if (response.status === 429) {
      const error = new Error('Store server quota exceeded (429). Retrying with cached data.');
      error.status = 429;
      throw error;
    }
    try {
      const body = await response.json();
      message = body?.error?.message || message;
    } catch {
      /* keep the status message */
    }
    throw new Error(message);
  }
  if (response.status === 204) return null;
  return response.json();
}

/** Read a single document, returning decoded fields or null if it is missing. */
export async function getDocument(path) {
  try {
    const data = await request(api(`/${path}`));
    return decodeFields(data.fields || {});
  } catch (error) {
    if (String(error.message).includes('NOT_FOUND')) return null;
    if (String(error.message).includes('not found')) return null;
    throw error;
  }
}

/** Read every document in a collection (small store catalogue). */
export async function listDocuments(collection, pageSize = 1000) {
  const documents = [];
  let token = '';
  do {
    const query = `${token ? `&pageToken=${encodeURIComponent(token)}` : ''}&pageSize=${pageSize}`;
    const data = await request(api(`/${collection}`, query));
    documents.push(
      ...(data.documents || []).map((document) => ({
        id: String(document.name || '').split('/').pop(),
        ...decodeFields(document.fields || {}),
      })),
    );
    token = data.nextPageToken || '';
  } while (token);
  return documents;
}

/** Replace a document with the given fields. */
export async function setDocument(path, fields) {
  return request(api(`/${path}`), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: encodeFields(fields) }),
  });
}

/** Update only the given fields, leaving the rest of the document alone. */
export async function updateDocument(path, fields) {
  const mask = Object.keys(fields)
    .map((key) => `updateMask.fieldPaths=${encodeURIComponent(key)}`)
    .join('&');
  return request(api(`/${path}`, `&${mask}`), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: encodeFields(fields) }),
  });
}

export async function deleteDocument(path) {
  return request(api(`/${path}`), { method: 'DELETE' });
}

/**
 * Commit creates/updates/deletes in one round trip. A batch avoids one request
 * per product when the catalogue is first published or reset.
 *
 * An operation is `{ type: 'set' | 'update' | 'delete', path, fields }`.
 * `update` only touches the listed fields; `set` replaces the document.
 */
export async function commitDocuments(operations) {
  for (let index = 0; index < operations.length; index += 20) {
    const writes = operations.slice(index, index + 20).map((operation) => {
      if (operation.type === 'delete') {
        return { delete: `${DOC_ROOT}/${operation.path}` };
      }
      const write = {
        update: {
          name: `${DOC_ROOT}/${operation.path}`,
          fields: encodeFields(operation.fields),
        },
      };
      if (operation.type === 'update') {
        write.updateMask = { fieldPaths: Object.keys(operation.fields) };
      }
      return write;
    });
    await request(api(':commit'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ writes }),
    });
  }
}


/**
 * Compact catalogue snapshot. Reading 809 individual product documents on
 * every page load exhausts the Spark-plan daily document-read quota, so the
 * full product list is also kept in a few chunked documents under `store/`.
 * One or three reads replace hundreds, while the `products` collection stays
 * the authoritative per-product store for admin edits.
 */
const SNAPSHOT_MANIFEST = 'store/catalogSnapshot';
const SNAPSHOT_PART = (index) => `store/catalogPart${index}`;
const SNAPSHOT_CHUNK = 240000;

export async function readCatalogSnapshot() {
  const manifest = await getDocument(SNAPSHOT_MANIFEST);
  if (!manifest || !Number(manifest.parts)) return null;
  const parts = Number(manifest.parts);
  const chunks = await Promise.all(
    Array.from({ length: parts }, (_, index) => getDocument(SNAPSHOT_PART(index))),
  );
  const json = chunks.map((chunk) => chunk?.text || '').join('');
  if (!json) return null;
  const products = JSON.parse(json);
  if (!Array.isArray(products)) return null;
  return { products, productsAt: Number(manifest.productsAt || 0), count: Number(manifest.count || products.length) };
}

export async function writeCatalogSnapshot(products, productsAt) {
  const json = JSON.stringify(products);
  const parts = Math.max(1, Math.ceil(json.length / SNAPSHOT_CHUNK));
  const operations = Array.from({ length: parts }, (_, index) => ({
    type: 'set',
    path: SNAPSHOT_PART(index),
    fields: {
      text: json.slice(index * SNAPSHOT_CHUNK, (index + 1) * SNAPSHOT_CHUNK),
      part: index,
      productsAt,
    },
  }));
  operations.push({
    type: 'set',
    path: SNAPSHOT_MANIFEST,
    fields: {
      productsAt,
      parts,
      count: products.length,
      bytes: json.length,
      updatedAt: Date.now(),
    },
  });
  // Delete leftover chunks if the catalogue shrank.
  const stale = await listDocuments('store', 1000);
  for (const doc of stale) {
    const match = /^catalogPart(\d+)$/.exec(doc.id);
    if (match && Number(match[1]) >= parts) {
      operations.push({ type: 'delete', path: `store/${doc.id}` });
    }
  }
  for (let index = 0; index < operations.length; index += 20) {
    await commitDocuments(operations.slice(index, index + 20));
  }
}

/**
 * `store/sync` holds one timestamp per shared collection. Every device polls
 * this tiny document and reloads the collection that changed, which is how a
 * phone upload reaches a visitor's browser without a page refresh.
 */
export const SYNC_PATH = 'store/sync';
const SYNC_FIELDS = ['categoriesAt', 'productsAt', 'ordersAt'];

export async function readSync() {
  try {
    return (await getDocument(SYNC_PATH)) || {};
  } catch {
    return {};
  }
}

export async function bumpSync(field) {
  await ensureSyncDoc();
  await updateDocument(SYNC_PATH, { [field]: Date.now() });
}

let ensurePromise = null;

/** Create the bookkeeping document once, so later writes can patch it. */
export async function ensureSyncDoc() {
  if (!ensurePromise) {
    ensurePromise = getDocument(SYNC_PATH)
      .then((document) =>
        document
          ? true
          : setDocument(SYNC_PATH, {
              categoriesAt: 0,
              productsAt: 0,
              ordersAt: 0,
              productsInitialisedAt: 0,
            }).then(() => true),
      )
      .catch(() => {
        ensurePromise = null;
        return false;
      });
  }
  return ensurePromise;
}

const POLL_MS = 30000;
let pollBackoffUntil = 0;
const changeListeners = new Set();
let pollTimer = null;
let pollBusy = false;
let lastSync = null;
let visibilityBound = false;

async function pollOnce() {
  if (pollBusy || !changeListeners.size) return;
  if (Date.now() < pollBackoffUntil) return;
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
  pollBusy = true;
  try {
    const sync = await getDocument(SYNC_PATH);
    const current = sync || {};
    const previous = lastSync;
    lastSync = current;
    if (!previous) return; // first read is only the baseline
    for (const listener of [...changeListeners]) {
      if (listener.fields.some((field) => Number(current[field] || 0) !== Number(previous[field] || 0))) {
        try {
          listener.callback();
        } catch {
          /* a failed refresh must not stop the other listeners */
        }
      }
    }
  } catch (error) {
    /* offline or quota-limited: keep the last known data and back off on 429 */
    if (error?.status === 429 || /429|quota exceeded/i.test(String(error?.message || ''))) {
      pollBackoffUntil = Date.now() + 5 * 60 * 1000;
    }
  } finally {
    pollBusy = false;
  }
}

/**
 * Watch one or more collections for changes published by any device.
 * Returns an unsubscribe function.
 */
export function subscribeSync(fields, callback) {
  const listener = { fields, callback };
  changeListeners.add(listener);

  if (!pollTimer) {
    void pollOnce();
    pollTimer = setInterval(() => void pollOnce(), POLL_MS);
  }
  if (!visibilityBound && typeof document !== 'undefined') {
    visibilityBound = true;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void pollOnce();
    });
  }

  return () => {
    changeListeners.delete(listener);
    if (!changeListeners.size && pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
      lastSync = null;
    }
  };
}

/** Refresh now (used right after this device publishes a change). */
export const refreshSync = () => {
  void pollOnce();
};

export { SYNC_FIELDS };
