import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { seedProducts } from '../data/products';
import { readJSON, writeJSON } from '../lib/storage';

const ProductsContext = createContext(null);
const KEY = 'products_v2';
const DELETED_KEY = 'deleted_products_v1';

const readDeleted = () => {
  const list = readJSON(DELETED_KEY, []);
  return new Set(Array.isArray(list) ? list : []);
};

function mergeSeed(stored) {
  const deleted = readDeleted();
  const seeds = seedProducts.filter((product) => !deleted.has(product.id));
  if (!Array.isArray(stored) || stored.length === 0) return seeds;
  const existing = new Set(stored.map((p) => p.id));
  const missing = seeds.filter((p) => !existing.has(p.id));
  return missing.length ? [...stored, ...missing] : stored;
}

export function ProductsProvider({ children }) {
  const [products, setProducts] = useState(() => {
    const stored = readJSON(KEY, null);
    const merged = mergeSeed(stored);
    if (!stored) writeJSON(KEY, merged);
    return merged;
  });

  useEffect(() => {
    writeJSON(KEY, products);
  }, [products]);

  const updateProduct = useCallback((id, patch) => {
    setProducts((current) =>
      current.map((product) =>
        product.id === id ? { ...product, ...patch, id: product.id } : product,
      ),
    );
  }, []);

  const addProduct = useCallback((product) => {
    setProducts((current) => {
      if (current.some((p) => p.id === product.id)) {
        throw new Error('A product with this id already exists.');
      }
      return [{ ...product }, ...current];
    });
    const deleted = readDeleted();
    if (deleted.has(product.id)) {
      deleted.delete(product.id);
      writeJSON(DELETED_KEY, [...deleted]);
    }
  }, []);

  const removeProduct = useCallback((id) => {
    setProducts((current) => current.filter((product) => product.id !== id));
    const deleted = readDeleted();
    if (!deleted.has(id)) {
      deleted.add(id);
      writeJSON(DELETED_KEY, [...deleted]);
    }
  }, []);

  const resetCatalogue = useCallback(() => {
    writeJSON(DELETED_KEY, []);
    setProducts(seedProducts);
  }, []);

  const getProduct = useCallback(
    (id) => products.find((product) => product.id === id) || null,
    [products],
  );

  const value = useMemo(
    () => ({
      products,
      getProduct,
      updateProduct,
      addProduct,
      removeProduct,
      resetCatalogue,
    }),
    [products, getProduct, updateProduct, addProduct, removeProduct, resetCatalogue],
  );

  return <ProductsContext.Provider value={value}>{children}</ProductsContext.Provider>;
}

export function useProducts() {
  const context = useContext(ProductsContext);
  if (!context) throw new Error('useProducts must be used within ProductsProvider');
  return context;
}
