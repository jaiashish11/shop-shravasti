import { store } from '../data/store';
import { computeTaxBreakdown } from './gst';

export function computeBill(items, placeOfSupplyState = '', { deliveryEnabled = true } = {}) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const mrpTotal = items.reduce(
    (sum, item) => sum + (item.mrp || item.price) * item.qty,
    0,
  );
  const productSavings = mrpTotal - subtotal;
  // No home delivery charge when the seller has switched home delivery off.
  const deliveryFee =
    !deliveryEnabled || subtotal >= store.freeDeliveryAbove || subtotal === 0
      ? 0
      : store.deliveryFee;
  const total = subtotal + deliveryFee;
  // Displayed prices are GST-inclusive; compute the tax paid from the items.
  const tax = computeTaxBreakdown(items, placeOfSupplyState);

  return {
    subtotal,
    mrpTotal,
    productSavings,
    couponDiscount: 0,
    coupon: null,
    deliveryFee,
    total,
    savings: productSavings,
    freeDeliveryGap: deliveryEnabled ? Math.max(store.freeDeliveryAbove - subtotal, 0) : 0,
    tax,
  };
}
