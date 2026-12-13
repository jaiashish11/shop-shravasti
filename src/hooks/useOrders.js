import { useEffect, useState } from 'react';
import { ORDERS_EVENT, readOrders, startOrdersSync } from '../lib/orders';

/**
 * Orders that stay in sync with the shared database while the page is open.
 * The seller panel and the customer's tracking page both use this so a status
 * change on one device appears on the other without a refresh.
 */
export function useOrders() {
  const [orders, setOrders] = useState(() => readOrders());

  useEffect(() => {
    startOrdersSync();
    const refresh = () => setOrders(readOrders());
    refresh();
    window.addEventListener(ORDERS_EVENT, refresh);
    window.addEventListener('focus', refresh);
    const timer = window.setInterval(refresh, 20000);
    return () => {
      window.removeEventListener(ORDERS_EVENT, refresh);
      window.removeEventListener('focus', refresh);
      window.clearInterval(timer);
    };
  }, []);

  return orders;
}
