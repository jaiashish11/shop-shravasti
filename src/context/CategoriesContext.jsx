import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { seedCategories } from '../data/categories';
import { readJSON, writeJSON } from '../lib/storage';

const CategoriesContext = createContext(null);
const KEY = 'categories_v1';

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

export function CategoriesProvider({ children }) {
  const [categories, setCategories] = useState(() => {
    const stored = readJSON(KEY, null);
    const merged = mergeSeed(stored);
    if (!stored) writeJSON(KEY, merged);
    return merged;
  });

  useEffect(() => {
    writeJSON(KEY, categories);
  }, [categories]);

  const getCategory = useCallback(
    (id) => categories.find((category) => category.id === id) || null,
    [categories],
  );

  const updateCategory = useCallback((id, patch) => {
    setCategories((current) =>
      current.map((category) =>
        category.id === id ? normalise({ ...category, ...patch, id: category.id }) : category,
      ),
    );
  }, []);

  const addCategory = useCallback((category) => {
    setCategories((current) => {
      if (current.some((item) => item.id === category.id)) {
        throw new Error('A category with this id already exists.');
      }
      return [...current, normalise(category)];
    });
  }, []);

  const moveCategory = useCallback((id, direction) => {
    setCategories((current) => {
      const index = current.findIndex((category) => category.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }, []);

  const resetCategories = useCallback(() => {
    setCategories(seedCategories.map(normalise));
  }, []);

  const value = useMemo(
    () => ({
      categories,
      getCategory,
      addCategory,
      updateCategory,
      moveCategory,
      resetCategories,
    }),
    [categories, getCategory, addCategory, updateCategory, moveCategory, resetCategories],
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
