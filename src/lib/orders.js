import { readJSON, writeJSON } from './storage';
import { makeId } from './format';

export const STATUS_FLOW = ['Placed', 'Accepted', 'Packed', 'Out for delivery', 'Delivered'];

export const STATUS_META = {
  Placed: { label: 'Order placed', tone: 'info', icon: '🧾' },
  Accepted: { label: 'Order accepted', tone: 'accent', icon: '✅' },
  Packed: { label: 'Packed & ready', tone: 'accent', icon: '📦' },
  'Out for delivery': { label: 'Out for delivery', tone: 'warn', icon: '🛵' },
  Delivered: { label: 'Delivered', tone: 'success', icon: '🏡' },
  Cancelled: { label: 'Cancelled', tone: 'danger', icon: '✕' },
};

export const CANCELLABLE = ['Placed', 'Accepted', 'Packed'];

const ORDERS_KEY = 'orders_v1';

export function readOrders() {
  const orders = readJSON(ORDERS_KEY, []);
  if (!Array.isArray(orders)) return [];
  return [...orders].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
  );
}

function saveOrders(orders) {
  writeJSON(ORDERS_KEY, orders);
}

export function findOrder(orderId) {
  return readOrders().find(
    (order) => order.id.toUpperCase() === String(orderId || '').trim().toUpperCase(),
  );
}

export function createOrder({
  userId = null,
  customer,
  address,
  items,
  totals,
  payment,
  orderNote = '',
}) {
  const orders = readOrders();
  let id = `SS-${makeId('', 6)}`;
  while (orders.some((o) => o.id === id)) {
    id = `SS-${makeId('', 6)}`;
  }

  const now = new Date().toISOString();
  const order = {
    id,
    createdAt: now,
    updatedAt: now,
    userId: userId || null,
    customer,
    address,
    items: items.map((item) => ({
      id: item.id,
      name: item.name,
      emoji: item.emoji,
      unit: item.unit,
      colour: item.colour || '',
      size: item.size || '',
      price: item.price,
      mrp: item.mrp,
      qty: item.qty,
    })),
    totals,
    payment,
    orderNote,
    status: 'Placed',
    tracking: null,
    timeline: [
      {
        status: 'Placed',
        at: now,
        note: 'Order received by Shop Shravasti.',
        by: 'System',
      },
    ],
    cancelReason: null,
  };

  saveOrders([order, ...orders]);
  return order;
}

export function updateOrderStatus(orderId, status, { note = '', tracking = null, by = 'Admin' } = {}) {
  const orders = readOrders();
  const index = orders.findIndex(
    (order) => order.id.toUpperCase() === String(orderId).toUpperCase(),
  );
  if (index === -1) throw new Error('Order not found.');
  const order = orders[index];
  if (order.status === 'Cancelled') {
    throw new Error('A cancelled order cannot be updated.');
  }
  if (order.status === 'Delivered') {
    throw new Error('This order is already delivered.');
  }

  const now = new Date().toISOString();
  const updated = {
    ...order,
    status,
    updatedAt: now,
    tracking: tracking ? { ...(order.tracking || {}), ...tracking } : order.tracking,
    timeline: [
      ...order.timeline,
      {
        status,
        at: now,
        note:
          note ||
          (status === 'Accepted'
            ? 'Store has accepted your order and started packing.'
            : status === 'Packed'
              ? 'Your order is packed and waiting for a delivery partner.'
              : status === 'Out for delivery'
                ? 'Your order is on the way.'
                : status === 'Delivered'
                  ? 'Order delivered. Thank you for shopping locally!'
                  : ''),
        by,
      },
    ],
  };
  orders[index] = updated;
  saveOrders(orders);
  return updated;
}

export function cancelOrder(orderId, reason, by = 'Admin') {
  const orders = readOrders();
  const index = orders.findIndex(
    (order) => order.id.toUpperCase() === String(orderId).toUpperCase(),
  );
  if (index === -1) throw new Error('Order not found.');
  const order = orders[index];
  if (order.status === 'Delivered') {
    throw new Error('Delivered orders cannot be cancelled.');
  }
  if (order.status === 'Cancelled') {
    throw new Error('This order is already cancelled.');
  }
  const now = new Date().toISOString();
  const updated = {
    ...order,
    status: 'Cancelled',
    cancelReason: String(reason || 'Cancelled by the store.').trim(),
    updatedAt: now,
    timeline: [
      ...order.timeline,
      {
        status: 'Cancelled',
        at: now,
        note: String(reason || 'Cancelled by the store.').trim(),
        by,
      },
    ],
  };
  orders[index] = updated;
  saveOrders(orders);
  return updated;
}

export function nextStatus(status) {
  const index = STATUS_FLOW.indexOf(status);
  if (index === -1 || index === STATUS_FLOW.length - 1) return null;
  return STATUS_FLOW[index + 1];
}

export function customerOrders(userId) {
  return readOrders().filter((order) => order.userId === userId);
}

export function findGuestOrder(orderId, phone) {
  const cleanPhone = String(phone || '').replace(/\D/g, '').slice(-10);
  const order = findOrder(orderId);
  if (!order) return null;
  const orderPhone = String(order.customer?.phone || '').replace(/\D/g, '').slice(-10);
  return orderPhone === cleanPhone ? order : null;
}
