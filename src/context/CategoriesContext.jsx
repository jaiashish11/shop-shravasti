import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { seedCategories } from '../data/categories';
import {
  deleteSharedCategory,
  fetchSharedCategories,
  normaliseSubcategories,
  saveAllSharedCategories,
  saveSharedCategory,
  subscribeSharedCategories,
} from '../lib/catalogApi';
import { syncCatalogToGit } from '../lib/gitSync';
import { readJSON, writeJSON } from '../lib/storage';

const CategoriesContext = createContext(null);
const KEY = 'categories_v1';
const SHARED_KEY = 'categories_shared_v1';
const DELETED_KEY = 'deleted_categories_v1';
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
  subcategories: normaliseSubcategories(category.subcategories),
});

function mergeSeed(stored) {
  if (!Array.isArray(stored) || stored.length === 0) return seedCategories.map(normalise);
  const list = stored.map(normalise);
  const existing = new Set(list.map((category) => category.id));
  // Deleted default categories must stay deleted after a refresh.
  const deleted = new Set(readJSON(DELETED_KEY, []));
  const missing = seedCategories.filter(
    (category) => !existing.has(category.id) && !deleted.has(category.id),
  );
  let merged = missing.length ? [...list, ...missing.map(normalise)] : list;

  // Add any new seed subcategories that don't exist yet (keeps user-added ones).
  const seedById = new Map(seedCategories.map((c) => [c.id, c]));
  merged = merged.map((category) => {
    const seed = seedById.get(category.id);
    const seedSubs = normaliseSubcategories(seed?.subcategories);
    if (!seedSubs.length) return category;
    const have = new Set((category.subcategories || []).map((s) => s.id));
    const extras = seedSubs.filter((s) => !have.has(s.id));
    return extras.length ? { ...category, subcategories: [...category.subcategories, ...extras] } : category;
  });

  return merged;
}

function rememberDeleted(id) {
  const deleted = new Set(readJSON(DELETED_KEY, []));
  deleted.add(id);
  writeJSON(DELETED_KEY, [...deleted]);
}

function forgetDeleted(id) {
  const deleted = new Set(readJSON(DELETED_KEY, []));
  if (deleted.delete(id)) writeJSON(DELETED_KEY, [...deleted]);
}

// Merge new seed subcategories into the shared list (non-destructive: keeps
// seller-added/renamed subcategories, only appends missing seed ones).
function mergeSeedSubcategories(categories) {
  const seedById = new Map(seedCategories.map((c) => [c.id, c]));
  let changed = false;
  const merged = categories.map((category) => {
    const seed = seedById.get(category.id);
    const seedSubs = normaliseSubcategories(seed?.subcategories);
    if (!seedSubs.length) return category;
    const have = new Set((category.subcategories || []).map((s) => s.id));
    const extras = seedSubs.filter((s) => !have.has(s.id));
    if (!extras.length) return category;
    changed = true;
    return { ...category, subcategories: [...(category.subcategories || []), ...extras] };
  });
  return { categories: merged, changed };
}

// The shared list is the source of truth. Remember any built-in category the
// server no longer has so mergeSeed() cannot bring it back on another device;
// clear the marker again if a later reset publishes the category.
function syncDeletedMarkers(shared) {
  const present = new Set(shared.map((category) => category.id));
  const deleted = new Set(readJSON(DELETED_KEY, []));
  let changed = false;
  for (const seed of seedCategories) {
    if (present.has(seed.id)) {
      if (deleted.delete(seed.id)) changed = true;
    } else if (!deleted.has(seed.id)) {
      deleted.add(seed.id);
      changed = true;
    }
  }
  if (changed) writeJSON(DELETED_KEY, [...deleted]);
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
  const savingRef = useRef(false);
  const gitTimerRef = useRef(0);

  const scheduleGitCategoriesSync = useCallback((reason) => {
    window.clearTimeout(gitTimerRef.current);
    gitTimerRef.current = window.setTimeout(() => {
      void syncCatalogToGit({ categories: categoriesRef.current, reason });
    }, 1200);
  }, []);

  useEffect(() => {
    categoriesRef.current = categories;
    writeJSON(KEY, categories);
  }, [categories]);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    let active = true;

    const applyRemote = (shared) => {
      if (!active) return;
      syncDeletedMarkers(shared);
      const { categories: next, changed } = mergeSeedSubcategories(shared);
      categoriesRef.current = next;
      setCategories(next);
      writeJSON(KEY, next);
      setSync({ status: 'live', error: '', at: Date.now() });
      // Persist newly added seed subcategories (e.g. real estate) to shared store.
      if (changed && !savingRef.current) {
        const seedIds = new Set(seedCategories.map((c) => c.id));
        const toSave = next.filter((c) => seedIds.has(c.id) && (c.subcategories || []).length);
        savingRef.current = true;
        Promise.all(toSave.map((c, index) => saveSharedCategory(c, Number.isFinite(c.order) ? c.order : index))).catch(() => {}).finally(() => { savingRef.current = false; });
      }
    };

    const handleSnapshot = async (shared) => {
      if (!active || savingRef.current) return;

      // No categories on the server yet: publish this device's copy once.
      if (!shared.length) {
        savingRef.current = true;
        try {
          setSync((current) => ({ ...current, status: 'saving', error: '' }));
          await saveAllSharedCategories(categoriesRef.current);
          writeJSON(SHARED_KEY, true);
          setSync({ status: 'live', error: '', at: Date.now() });
        } catch (error) {
          setSync({
            status: 'offline',
            error: error.message || 'Could not reach the store server.',
            at: 0,
          });
        } finally {
          savingRef.current = false;
        }
        return;
      }

      // First run after the shared store was introduced: fold this device's
      // older local edits into the shared copy, but never overwrite newer
      // server data. Never resurrect a built-in category that the server does
      // not have (it was deleted by admin on another device).
      if (!readJSON(SHARED_KEY, false)) {
        savingRef.current = true;
        try {
          const migrated = migrateLocalEdits(shared, categoriesRef.current, false);
          const seedIds = new Set(seedCategories.map((category) => category.id));
          const localOnly = categoriesRef.current.filter(
            (category) =>
              !seedIds.has(category.id) &&
              !migrated.categories.some((item) => item.id === category.id),
          );
          const next = [...migrated.categories, ...localOnly];
          syncDeletedMarkers(next);
          categoriesRef.current = next;
          setCategories(next);
          writeJSON(KEY, next);

          const writes = [...migrated.changed, ...localOnly];
          if (writes.length) {
            for (const category of writes) {
              await saveSharedCategory(
                category,
                next.findIndex((item) => item.id === category.id),
              );
            }
          }
          writeJSON(SHARED_KEY, true);
          setSync({ status: 'live', error: '', at: Date.now() });
        } catch (error) {
          setSync({
            status: 'offline',
            error: error.message || 'Could not reach the store server.',
            at: 0,
          });
        } finally {
          savingRef.current = false;
        }
        return;
      }

      applyRemote(shared);
    };

    const refresh = async () => {
      if (!active || savingRef.current) return;
      try {
        await handleSnapshot(await fetchSharedCategories());
      } catch (error) {
        if (!active) return;
        setSync({
          status: 'offline',
          error: error.message || 'Could not reach the store server.',
          at: 0,
        });
      }
    };

    void refresh();
    const unsubscribe = subscribeSharedCategories(() => {
      void refresh();
    });

    return () => {
      active = false;
      unsubscribe();
      startedRef.current = false;
    };
  }, []);

  const publish = useCallback(async (list, changedIds) => {
    savingRef.current = true;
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
    } finally {
      savingRef.current = false;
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
      scheduleGitCategoriesSync(`category updated: ${id}`);
    },
    [commit, scheduleGitCategoriesSync],
  );

  const addCategory = useCallback(
    (category) => {
      if (categoriesRef.current.some((item) => item.id === category.id)) {
        throw new Error('A category with this id already exists.');
      }
      forgetDeleted(category.id);
      commit([...categoriesRef.current, normalise(category)], [category.id]);
      scheduleGitCategoriesSync(`category added: ${category.id}`);
    },
    [commit, scheduleGitCategoriesSync],
  );

  const deleteCategory = useCallback((id) => {
    const current = categoriesRef.current;
    if (current.length <= 1) {
      throw new Error('Keep at least one category on the storefront.');
    }
    const next = current.filter((category) => category.id !== id);
    if (next.length === current.length) return;

    rememberDeleted(id);
    categoriesRef.current = next;
    setCategories(next);
    writeJSON(KEY, next);
    scheduleGitCategoriesSync(`category deleted: ${id}`);

    savingRef.current = true;
    setSync((currentSync) => ({ ...currentSync, status: 'saving', error: '' }));
    // Delete only this category. Rewriting the whole list could overwrite
    // newer names or photos saved by the seller on another device.
    deleteSharedCategory(id)
      .then(() => {
        writeJSON(SHARED_KEY, true);
        setSync({ status: 'live', error: '', at: Date.now() });
      })
      .catch((error) => {
        setSync({
          status: 'offline',
          error: error.message || 'Could not delete this category from the website.',
          at: 0,
        });
      })
      .finally(() => {
        savingRef.current = false;
      });
  }, [scheduleGitCategoriesSync]);

  const moveCategory = useCallback(
    (id, direction) => {
      const current = categoriesRef.current;
      const index = current.findIndex((category) => category.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.length) return;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      commit(next, [next[index].id, next[target].id]);
      scheduleGitCategoriesSync(`category moved: ${id}`);
    },
    [commit, scheduleGitCategoriesSync],
  );

  const resetCategories = useCallback(() => {
    const next = seedCategories.map(normalise);
    writeJSON(DELETED_KEY, []);
    categoriesRef.current = next;
    setCategories(next);
    writeJSON(KEY, next);
    scheduleGitCategoriesSync('categories reset to seed');
    savingRef.current = true;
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
      })
      .finally(() => {
        savingRef.current = false;
      });
  }, [scheduleGitCategoriesSync]);

  const retrySync = useCallback(() => {
    const current = categoriesRef.current;
    savingRef.current = true;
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
      })
      .finally(() => {
        savingRef.current = false;
      });
  }, []);

  const value = useMemo(
    () => ({
      categories,
      getCategory,
      addCategory,
      updateCategory,
      deleteCategory,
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
      deleteCategory,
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
