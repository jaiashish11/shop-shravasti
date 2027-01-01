import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { seedProducts } from '../data/products';
import {
  commitDocuments,
  ensureSyncDoc,
  listDocuments,
  readCatalogSnapshot,
  readSync,
  subscribeSync,
  SYNC_PATH,
  writeCatalogSnapshot,
} from '../lib/firestoreRest';
import { syncCatalogToGit } from '../lib/gitSync';
import { readJSON, writeJSON } from '../lib/storage';

const ProductsContext = createContext(null);
const KEY = 'products_v2';
const DELETED_KEY = 'deleted_products_v1';
const SHARED_KEY = 'products_shared_v1';
const COLLECTION = 'products';
const SEED_IDS = new Set(seedProducts.map((product) => product.id));

const readDeleted = () => {
  const list = readJSON(DELETED_KEY, []);
  return new Set(Array.isArray(list) ? list : []);
};

const withOrder = (list) => list.map((product, index) => ({ ...product, sort: list.length - index }));

function mergeSeed(stored) {
  const deleted = readDeleted();
  const seeds = seedProducts.filter((product) => !deleted.has(product.id));
  if (!Array.isArray(stored) || stored.length === 0) return withOrder(seeds);
  const existing = new Set(stored.map((p) => p.id));
  const missing = seeds.filter((p) => !existing.has(p.id));
  const list = missing.length ? [...stored, ...missing] : stored;
  // Older caches do not have a sort key; derive one from their current order.
  return list.map((product, index) => ({
    ...product,
    sort: Number.isFinite(product.sort) ? product.sort : list.length - index,
  }));
}

const bySort = (a, b) => (Number(b.sort) || 0) - (Number(a.sort) || 0);

function remotePayload(product) {
  return {
    id: product.id,
    json: JSON.stringify(product),
    sort: Number(product.sort) || 0,
    updatedAt: Date.now(),
  };
}

/** Turn the REST documents into the product list used by the storefront. */
function parseRemote(documents) {
  return documents
    .map((document) => {
      try {
        const product = JSON.parse(document.json || '{}');
        if (!product || !product.id) return null;
        return {
          ...product,
          id: product.id,
          sort: Number(document.sort ?? product.sort) || 0,
        };
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .sort(bySort);
}

async function fetchRemoteProducts() {
  // Prefer the compact snapshot (a handful of reads) over reading 800+
  // individual product documents on every browser load.
  try {
    const sync = await readSync();
    const snapshot = await readCatalogSnapshot();
    if (
      snapshot &&
      Number(snapshot.productsAt) >= Number(sync.productsAt || 0) &&
      snapshot.products.length
    ) {
      return [...snapshot.products].sort(bySort);
    }
  } catch (error) {
    if (error?.status === 429) throw error;
    console.warn('Catalogue snapshot unavailable, falling back to collection:', error?.message || error);
  }
  const remote = parseRemote(await listDocuments(COLLECTION));
  if (remote.length) {
    const sync = await readSync();
    writeCatalogSnapshot(remote, Number(sync.productsAt) || Date.now()).catch(() => {});
  }
  return remote;
}

const syncOp = (field, extra = {}) => ({
  type: 'update',
  path: SYNC_PATH,
  fields: { [field]: Date.now(), ...extra },
});

async function saveRemoteProduct(product, nextList) {
  await ensureSyncDoc();
  const productsAt = Date.now();
  await commitDocuments([
    { type: 'set', path: `${COLLECTION}/${product.id}`, fields: remotePayload(product) },
    { type: 'update', path: SYNC_PATH, fields: { productsAt } },
  ]);
  if (Array.isArray(nextList)) {
    await writeCatalogSnapshot(nextList, productsAt).catch(() => {});
  }
}

async function removeRemoteProduct(id, nextList) {
  await ensureSyncDoc();
  const productsAt = Date.now();
  await commitDocuments([
    { type: 'delete', path: `${COLLECTION}/${id}` },
    { type: 'update', path: SYNC_PATH, fields: { productsAt } },
  ]);
  if (Array.isArray(nextList)) {
    await writeCatalogSnapshot(nextList, productsAt).catch(() => {});
  }
}

async function replaceAllRemote(products, { initialise = false } = {}) {
  await ensureSyncDoc();
  const existing = await listDocuments(COLLECTION);
  const keep = new Set(products.map((product) => product.id));
  const operations = [
    ...products.map((product) => ({
      type: 'set',
      path: `${COLLECTION}/${product.id}`,
      fields: remotePayload(product),
    })),
    ...existing
      .filter((item) => !keep.has(item.id))
      .map((item) => ({ type: 'delete', path: `${COLLECTION}/${item.id}` })),
  ];
  // Firestore caps a commit at 500 writes. Photos are stored inline, so keep
  // the number of documents per request small.
  for (let index = 0; index < operations.length; index += 20) {
    await commitDocuments(operations.slice(index, index + 20));
  }
  const productsAt = Date.now();
  await commitDocuments([
    {
      type: 'update',
      path: SYNC_PATH,
      fields: { productsAt, ...(initialise ? { productsInitialisedAt: productsAt } : {}) },
    },
  ]);
  await writeCatalogSnapshot(products, productsAt).catch(() => {});
}

export function ProductsProvider({ children }) {
  const [products, setProducts] = useState(() => {
    const stored = readJSON(KEY, null);
    const merged = mergeSeed(stored);
    if (!stored) writeJSON(KEY, merged);
    return [...merged].sort(bySort);
  });
  const productsRef = useRef(products);
  const startedRef = useRef(false);
  const initialisedRef = useRef(false);
  const busyRef = useRef(false);
  const gitTimerRef = useRef(0);

  const scheduleGitProductsSync = useCallback((reason) => {
    window.clearTimeout(gitTimerRef.current);
    gitTimerRef.current = window.setTimeout(() => {
      void syncCatalogToGit({ products: productsRef.current, reason });
    }, 1200);
  }, []);

  useEffect(() => {
    productsRef.current = products;
    writeJSON(KEY, products);
  }, [products]);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    let active = true;

    const apply = (list) => {
      if (!active) return;
      productsRef.current = list;
      setProducts(list);
    };

    const load = async () => {
      if (!active || busyRef.current) return;
      busyRef.current = true;
      try {
        let remote = await fetchRemoteProducts();

        if (!remote.length) {
          if (initialisedRef.current) {
            apply([]);
            return;
          }
          const sync = await readSync();
          initialisedRef.current = Number(sync.productsInitialisedAt || 0) > 0;
          if (initialisedRef.current) {
            apply([]);
            return;
          }
          // Nothing shared yet: publish this device's catalogue once.
          await replaceAllRemote(productsRef.current, { initialise: true });
          initialisedRef.current = true;
          writeJSON(SHARED_KEY, true);
          return;
        }

        initialisedRef.current = true;

        if (!readJSON(SHARED_KEY, false)) {
          // Products deleted on this device before shared storage existed must
          // stay deleted once the shared catalogue is adopted.
          const deleted = readDeleted();
          const hidden = remote.filter((product) => deleted.has(product.id));
          if (hidden.length) {
            try {
              await ensureSyncDoc();
              await commitDocuments([
                ...hidden.map((product) => ({
                  type: 'delete',
                  path: `${COLLECTION}/${product.id}`,
                })),
                syncOp('productsAt'),
              ]);
              await writeCatalogSnapshot(remote.filter((product) => !deleted.has(product.id)), Date.now()).catch(() => {});
            } catch {
              /* try again on a later load */
            }
            remote = remote.filter((product) => !deleted.has(product.id));
          }

          // Products added on this device before shared storage existed should
          // not disappear just because another device seeded the collection.
          const remoteIds = new Set(remote.map((product) => product.id));
          const localOnly = productsRef.current.filter(
            (product) => !SEED_IDS.has(product.id) && !remoteIds.has(product.id),
          );
          writeJSON(SHARED_KEY, true);
          if (localOnly.length) {
            try {
              await ensureSyncDoc();
              const writes = localOnly.map((product) => ({
                type: 'set',
                path: `${COLLECTION}/${product.id}`,
                fields: remotePayload(product),
              }));
              for (let index = 0; index < writes.length; index += 20) {
                await commitDocuments(writes.slice(index, index + 20));
              }
              await commitDocuments([syncOp('productsAt')]);
              await writeCatalogSnapshot([...remote, ...localOnly].sort(bySort), Date.now()).catch(() => {});
            } catch {
              /* the next change will retry through the live listener */
            }
            apply([...remote, ...localOnly].sort(bySort));
            return;
          }
        }

        apply(remote);
      } catch (error) {
        console.warn('Product sync unavailable:', error?.message || error);
      } finally {
        busyRef.current = false;
      }
    };

    void load();
    const unsubscribe = subscribeSync(['productsAt'], () => {
      void load();
    });

    return () => {
      active = false;
      unsubscribe();
      startedRef.current = false;
    };
  }, []);

  const updateProduct = useCallback((id, patch) => {
    const next = productsRef.current.map((product) =>
      product.id === id ? { ...product, ...patch, id: product.id } : product,
    );
    productsRef.current = next;
    setProducts(next);
    const updated = next.find((product) => product.id === id);
    if (updated) void saveRemoteProduct(updated, next).catch(() => {});
    scheduleGitProductsSync(`product updated: ${id}`);
  }, [scheduleGitProductsSync]);

  const addProduct = useCallback((product) => {
    const current = productsRef.current;
    if (current.some((p) => p.id === product.id)) {
      throw new Error('A product with this id already exists.');
    }
    const top = current.reduce((max, item) => Math.max(max, Number(item.sort) || 0), 0);
    const next = [{ ...product, sort: top + 1 }, ...current];
    productsRef.current = next;
    setProducts(next);
    void saveRemoteProduct({ ...product, sort: top + 1 }, next).catch(() => {});
    const deleted = readDeleted();
    if (deleted.has(product.id)) {
      deleted.delete(product.id);
      writeJSON(DELETED_KEY, [...deleted]);
    }
    scheduleGitProductsSync(`product added: ${product.id}`);
  }, [scheduleGitProductsSync]);

  const removeProduct = useCallback((id) => {
    const next = productsRef.current.filter((product) => product.id !== id);
    productsRef.current = next;
    setProducts(next);
    void removeRemoteProduct(id, next).catch(() => {});
    const deleted = readDeleted();
    if (!deleted.has(id)) {
      deleted.add(id);
      writeJSON(DELETED_KEY, [...deleted]);
    }
    scheduleGitProductsSync(`product removed: ${id}`);
  }, [scheduleGitProductsSync]);

  const resetCatalogue = useCallback(() => {
    writeJSON(DELETED_KEY, []);
    const next = withOrder(seedProducts);
    productsRef.current = next;
    setProducts(next);
    void replaceAllRemote(next, { initialise: true }).catch(() => {});
    scheduleGitProductsSync('catalogue reset to seed');
  }, [scheduleGitProductsSync]);

  const getProduct = useCallback(
    (id) => products.find((product) => product.id === id) || null,
    [products],
  );

  const visibleProducts = useMemo(() => products.filter((product) => !product.hidden), [products]);

  const value = useMemo(
    () => ({
      products,
      visibleProducts,
      getProduct,
      updateProduct,
      addProduct,
      removeProduct,
      resetCatalogue,
    }),
    [products, visibleProducts, getProduct, updateProduct, addProduct, removeProduct, resetCatalogue],
  );

  return <ProductsContext.Provider value={value}>{children}</ProductsContext.Provider>;
}

export function useProducts() {
  const context = useContext(ProductsContext);
  if (!context) throw new Error('useProducts must be used within ProductsProvider');
  return context;
}
