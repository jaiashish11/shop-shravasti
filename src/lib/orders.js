import { commitDocuments, ensureSyncDoc, listDocuments, subscribeSync, SYNC_PATH } from './firestoreRest';
import { readJSON, writeJSON } from './storage';
import { formatPayment, makeId } from './format';
import { computeTaxBreakdown } from './gst';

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
const COLLECTION = 'orders';
export const ORDERS_EVENT = 'ss-orders-updated';

/** Normalise legacy/foreign order shapes so no page can crash on unexpected fields. */
export function normalizeOrder(order) {
  if (!order || typeof order !== 'object' || !order.id) return null;
  return {
    ...order,
    customer: { name: '', phone: '', email: '', ...(order.customer || {}) },
    address: { line1: '', area: '', city: '', state: '', pincode: '', ...(order.address || {}) },
    items: Array.isArray(order.items) ? order.items : [],
    totals: { subtotal: 0, delivery: 0, total: 0, ...(order.totals || {}) },
    payment: formatPayment(order.payment),
    paymentStatus:
      order.paymentStatus ||
      (/prepaid/i.test(formatPayment(order.payment)) ? 'Paid' : 'Pay on delivery / pickup'),
    paymentRef: order.paymentRef || '',
    upiId: order.upiId || '',
    paidAmount: order.paidAmount ?? null,
    paidAt: order.paidAt || null,
    timeline: Array.isArray(order.timeline) ? order.timeline : [],
    status: String(order.status || 'Placed'),
    fulfillment: order.fulfillment || (order.pickupStore ? 'Pickup' : 'Delivery'),
    pickupStore: order.pickupStore || null,
    deliveryLocation: order.deliveryLocation || null,
    isGroceryOrder: Boolean(order.isGroceryOrder),
    tax: order.tax || null,
  };
}

export function readOrders() {
  const orders = readJSON(ORDERS_KEY, []);
  if (!Array.isArray(orders)) return [];
  return orders
    .map(normalizeOrder)
    .filter(Boolean)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function saveOrders(orders) {
  writeJSON(ORDERS_KEY, orders);
}

const announce = () => {
  try {
    window.dispatchEvent(new Event(ORDERS_EVENT));
  } catch {
    /* server-side rendering / no window */
  }
};

const syncOp = () => ({
  type: 'update',
  path: SYNC_PATH,
  fields: { ordersAt: Date.now() },
});

async function pushRemoteOrder(order) {
  await ensureSyncDoc();
  await commitDocuments([
    {
      type: 'set',
      path: `${COLLECTION}/${order.id}`,
      fields: {
        id: order.id,
        json: JSON.stringify(order),
        updatedAt: Date.now(),
      },
    },
    syncOp(),
  ]);
}

const pushOrder = (order) => {
  void pushRemoteOrder(order).catch(() => {
    /* keep the local copy; it is retried on the next sync */
  });
};

/**
 * Keep the local order cache in step with the shared database. Orders placed on
 * a customer's phone therefore appear in the seller panel, and status changes
 * made by the store show up on the customer's tracking page without a refresh.
 */
let syncStarted = false;

async function pullOrders() {
  const documents = await listDocuments(COLLECTION);
  const remote = documents
    .map((item) => {
      try {
        return normalizeOrder(JSON.parse(item.json || '{}'));
      } catch {
        return null;
      }
    })
    .filter(Boolean);

  const byId = new Map(remote.map((order) => [order.id, order]));
  const local = readJSON(ORDERS_KEY, []);
  const localOrders = Array.isArray(local) ? local : [];

  for (const order of localOrders) {
    const shared = byId.get(order.id);
    if (!shared) {
      // This order was created offline or on a previous deploy. Publish it.
      byId.set(order.id, order);
      pushOrder(order);
    } else if (
      new Date(order.updatedAt).getTime() > new Date(shared.updatedAt).getTime()
    ) {
      byId.set(order.id, order);
      pushOrder(order);
    }
  }

  saveOrders(
    [...byId.values()].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
  );
  announce();
}

export function startOrdersSync() {
  if (syncStarted) return;
  syncStarted = true;

  void pullOrders().catch(() => {
    /* offline: keep using the local cache */
  });
  subscribeSync(['ordersAt'], () => {
    void pullOrders().catch(() => {
      /* offline: keep using the local cache */
    });
  });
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
  paymentStatus,
  paymentRef = '',
  upiId = '',
  paidAmount = 0,
  paidAt = null,
  orderNote = '',
  fulfillment = 'Delivery',
  pickupStore = null,
  deliveryLocation = null,
  isGroceryOrder = false,
  tax = null,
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
      ...(item.gstRate != null ? { gstRate: item.gstRate } : {}),
      ...(item.hsn ? { hsn: item.hsn } : {}),
      ...(item.taxable != null ? { taxable: item.taxable } : {}),
      ...(item.taxAmount != null ? { taxAmount: item.taxAmount } : {}),
    })),
    totals: { ...totals, tax: undefined },
    tax: tax || computeTaxBreakdown(items, address?.state || ''),
    payment: formatPayment(payment),
    paymentStatus:
      paymentStatus ||
      (/prepaid/i.test(formatPayment(payment)) ? 'Paid' : 'Pay on delivery / pickup'),
    paymentRef,
    upiId,
    paidAmount: Number(paidAmount) || 0,
    paidAt: paidAt || null,
    orderNote,
    fulfillment,
    pickupStore,
    deliveryLocation,
    isGroceryOrder: Boolean(isGroceryOrder),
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
  pushOrder(order);
  announce();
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
  pushOrder(updated);
  announce();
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
  pushOrder(updated);
  announce();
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
