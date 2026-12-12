import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { seedCategories } from '../data/categories';
import {
  fetchSharedCategories,
  saveAllSharedCategories,
  saveSharedCategory,
} from '../lib/catalogApi';
import { readJSON, writeJSON } from '../lib/storage';

const CategoriesContext = createContext(null);
const KEY = 'categories_v1';
const SHARED_KEY = 'categories_shared_v1';
const SEED_FIELDS = ['name', 'hindi', 'emoji', 'image', 'blurb'];

const normalise = (category) => ({
  id: category.id,
  name: category.name || 'New category',
  hindi: category.hindi || '',
  emoji: category.emoji || '🛍️',
  image: category.image || '',
  blurb: category.blurb || '',
  tint: category.tint || '#eef7ee',
  accent: category.accent || '#2e7d32',
});

function mergeSeed(stored) {
  if (!Array.isArray(stored) || stored.length === 0) return seedCategories.map(normalise);
  const list = stored.map(normalise);
  const existing = new Set(list.map((category) => category.id));
  const missing = seedCategories.filter((category) => !existing.has(category.id));
  return missing.length ? [...list, ...missing.map(normalise)] : list;
}

/**
 * Move edits made on this device (before shared storage existed) into the
 * shared copy, but only where the shared copy still matches the default.
 */
function migrateLocalEdits(shared, local, alreadySynced) {
  if (alreadySynced) return { categories: shared, changed: [] };
  const seeds = new Map(seedCategories.map((category) => [category.id, category]));
  const changed = [];
  const categories = shared.map((category) => {
    const localCopy = local.find((item) => item.id === category.id);
    if (!localCopy) return category;
    const seed = seeds.get(category.id);
    const patch = {};
    if (seed) {
      for (const field of SEED_FIELDS) {
        const localValue = localCopy[field] || '';
        const sharedValue = category[field] || '';
        const seedValue = seed[field] || '';
        if (localValue !== seedValue && sharedValue === seedValue) {
          patch[field] = localValue;
        }
      }
    } else if (
      localCopy.image?.startsWith('data:') &&
      (!category.image || category.image.startsWith('/'))
    ) {
      patch.image = localCopy.image;
    }
    if (!Object.keys(patch).length) return category;
    changed.push({ ...category, ...patch });
    return { ...category, ...patch };
  });
  return { categories, changed };
}

export function CategoriesProvider({ children }) {
  const [categories, setCategories] = useState(() => {
    const stored = readJSON(KEY, null);
    const merged = mergeSeed(stored);
    if (!stored) writeJSON(KEY, merged);
    return merged;
  });
  const [sync, setSync] = useState({ status: 'loading', error: '', at: 0 });
  const categoriesRef = useRef(categories);
  const startedRef = useRef(false);

  useEffect(() => {
    categoriesRef.current = categories;
    writeJSON(KEY, categories);
  }, [categories]);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    (async () => {
      try {
        const shared = await fetchSharedCategories();
        const local = categoriesRef.current;

        if (shared.length) {
          const migrated = migrateLocalEdits(shared, local, readJSON(SHARED_KEY, false));
          const localOnly = local.filter(
            (category) => !migrated.categories.some((item) => item.id === category.id),
          );
          const next = [...migrated.categories, ...localOnly];

          categoriesRef.current = next;
          setCategories(next);

          const writes = [...migrated.changed, ...localOnly];
          if (writes.length) {
            await Promise.all(
              writes.map((category) =>
                saveSharedCategory(
                  category,
                  next.findIndex((item) => item.id === category.id),
                ),
              ),
            );
          }
        } else {
          // First run on this project: publish the current (seed or edited) list.
          await saveAllSharedCategories(local);
        }

        writeJSON(SHARED_KEY, true);
        setSync({ status: 'live', error: '', at: Date.now() });
      } catch (error) {
        setSync({
          status: 'offline',
          error: error.message || 'Could not reach the store server.',
          at: 0,
        });
      }
    })();
  }, []);

  const publish = useCallback(async (list, changedIds) => {
    setSync((current) => ({ ...current, status: 'saving', error: '' }));
    try {
      const items = list
        .map((category, index) => ({ category, index }))
        .filter(({ category }) => !changedIds || changedIds.includes(category.id));
      await Promise.all(items.map(({ category, index }) => saveSharedCategory(category, index)));
      setSync({ status: 'live', error: '', at: Date.now() });
    } catch (error) {
      setSync({
        status: 'offline',
        error: error.message || 'Could not publish the change.',
        at: 0,
      });
    }
  }, []);

  const commit = useCallback((next, changedIds) => {
    categoriesRef.current = next;
    setCategories(next);
    writeJSON(KEY, next);
    if (changedIds) void publish(next, changedIds);
    else void publish(next);
  }, [publish]);

  const getCategory = useCallback(
    (id) => categories.find((category) => category.id === id) || null,
    [categories],
  );

  const updateCategory = useCallback(
    (id, patch) => {
      const next = categoriesRef.current.map((category) =>
        category.id === id ? normalise({ ...category, ...patch, id: category.id }) : category,
      );
      commit(next, [id]);
    },
    [commit],
  );

  const addCategory = useCallback(
    (category) => {
      if (categoriesRef.current.some((item) => item.id === category.id)) {
        throw new Error('A category with this id already exists.');
      }
      commit([...categoriesRef.current, normalise(category)], [category.id]);
    },
    [commit],
  );

  const moveCategory = useCallback(
    (id, direction) => {
      const current = categoriesRef.current;
      const index = current.findIndex((category) => category.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.length) return;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      commit(next, [next[index].id, next[target].id]);
    },
    [commit],
  );

  const resetCategories = useCallback(() => {
    const next = seedCategories.map(normalise);
    categoriesRef.current = next;
    setCategories(next);
    writeJSON(KEY, next);
    setSync((current) => ({ ...current, status: 'saving', error: '' }));
    saveAllSharedCategories(next)
      .then(() => {
        writeJSON(SHARED_KEY, true);
        setSync({ status: 'live', error: '', at: Date.now() });
      })
      .catch((error) => {
        setSync({
          status: 'offline',
          error: error.message || 'Could not reset the shared categories.',
          at: 0,
        });
      });
  }, []);

  const retrySync = useCallback(() => {
    const current = categoriesRef.current;
    setSync((syncState) => ({ ...syncState, status: 'saving', error: '' }));
    saveAllSharedCategories(current)
      .then(() => {
        writeJSON(SHARED_KEY, true);
        setSync({ status: 'live', error: '', at: Date.now() });
      })
      .catch((error) => {
        setSync({
          status: 'offline',
          error: error.message || 'Could not reach the store server.',
          at: 0,
        });
      });
  }, []);

  const value = useMemo(
    () => ({
      categories,
      getCategory,
      addCategory,
      updateCategory,
      moveCategory,
      resetCategories,
      sync,
      retrySync,
    }),
    [
      categories,
      getCategory,
      addCategory,
      updateCategory,
      moveCategory,
      resetCategories,
      sync,
      retrySync,
    ],
  );

  return <CategoriesContext.Provider value={value}>{children}</CategoriesContext.Provider>;
}

export function useCategories() {
  const context = useContext(CategoriesContext);
  if (!context) {
    throw new Error('useCategories must be used within CategoriesProvider');
  }
  return context;
}
