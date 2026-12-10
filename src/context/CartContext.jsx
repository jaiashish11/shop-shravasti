import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { computeBill } from '../lib/pricing';
import { readJSON, writeJSON } from '../lib/storage';
import { useProducts } from './ProductsContext';
import { useToast } from './ToastContext';

const CartContext = createContext(null);
const CART_KEY = 'cart_v1';
const COUPON_KEY = 'coupon_v1';

const lineKey = (id, size) => (size ? `${id}::${size}` : id);

export function CartProvider({ children }) {
  const { products } = useProducts();
  const { notify } = useToast();
  const [rawItems, setRawItems] = useState(() => {
    const stored = readJSON(CART_KEY, []);
    return Array.isArray(stored) ? stored : [];
  });
  const [coupon, setCoupon] = useState(() => readJSON(COUPON_KEY, null));

  const persist = useCallback((items) => {
    setRawItems(items);
    writeJSON(CART_KEY, items);
  }, []);

  const lines = useMemo(
    () =>
      rawItems
        .map((item) => {
          const product = products.find((p) => p.id === item.id);
          if (!product) return null;
          return {
            ...product,
            size: item.size || '',
            qty: item.qty,
            lineKey: lineKey(item.id, item.size),
          };
        })
        .filter(Boolean),
    [rawItems, products],
  );

  const bill = useMemo(
    () => computeBill(lines, coupon?.code),
    [lines, coupon],
  );

  const count = useMemo(
    () => lines.reduce((sum, item) => sum + item.qty, 0),
    [lines],
  );

  const addItem = useCallback(
    (product, size = '', qty = 1) => {
      if (!product || product.stock <= 0) {
        notify('This product is out of stock.', 'error');
        return;
      }
      const key = lineKey(product.id, size);
      const existing = rawItems.find(
        (item) => lineKey(item.id, item.size) === key,
      );
      if (existing && existing.qty + qty > product.stock) {
        notify(`Only ${product.stock} units available.`, 'error');
        return;
      }
      let next;
      if (existing) {
        next = rawItems.map((item) =>
          lineKey(item.id, item.size) === key
            ? { ...item, qty: item.qty + qty }
            : item,
        );
      } else {
        next = [...rawItems, { id: product.id, size, qty }];
      }
      persist(next);
      notify(`${product.name} added to cart`);
    },
    [rawItems, persist, notify],
  );

  const setQty = useCallback(
    (key, qty) => {
      const item = rawItems.find(
        (line) => lineKey(line.id, line.size) === key,
      );
      if (!item) return;
      if (qty <= 0) {
        persist(rawItems.filter((line) => lineKey(line.id, line.size) !== key));
        return;
      }
      const product = products.find((p) => p.id === item.id);
      if (product && qty > product.stock) {
        notify(`Only ${product.stock} units available.`, 'error');
        return;
      }
      persist(
        rawItems.map((line) =>
          lineKey(line.id, line.size) === key ? { ...line, qty } : line,
        ),
      );
    },
    [rawItems, products, persist, notify],
  );

  const removeItem = useCallback(
    (key) => {
      persist(rawItems.filter((line) => lineKey(line.id, line.size) !== key));
    },
    [rawItems, persist],
  );

  const clear = useCallback(() => {
    persist([]);
    setCoupon(null);
    writeJSON(COUPON_KEY, null);
  }, [persist]);

  const applyCoupon = useCallback(
    (nextCoupon) => {
      setCoupon(nextCoupon);
      writeJSON(COUPON_KEY, nextCoupon);
    },
    [],
  );

  const clearCoupon = useCallback(() => {
    setCoupon(null);
    writeJSON(COUPON_KEY, null);
  }, []);

  const qtyFor = useCallback(
    (id, size = '') => {
      const found = rawItems.find(
        (item) => lineKey(item.id, item.size) === lineKey(id, size),
      );
      return found ? found.qty : 0;
    },
    [rawItems],
  );

  const value = useMemo(
    () => ({
      lines,
      count,
      bill,
      coupon,
      addItem,
      setQty,
      removeItem,
      clear,
      applyCoupon,
      clearCoupon,
      qtyFor,
    }),
    [
      lines,
      count,
      bill,
      coupon,
      addItem,
      setQty,
      removeItem,
      clear,
      applyCoupon,
      clearCoupon,
      qtyFor,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within CartProvider');
  return context;
}
