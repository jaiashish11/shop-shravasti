import { store } from '../data/store';
import { computeTaxBreakdown } from './gst';

export function computeBill(items, placeOfSupplyState = '') {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const mrpTotal = items.reduce(
    (sum, item) => sum + (item.mrp || item.price) * item.qty,
    0,
  );
  const productSavings = mrpTotal - subtotal;
  const deliveryFee = subtotal >= store.freeDeliveryAbove || subtotal === 0 ? 0 : store.deliveryFee;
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
    freeDeliveryGap: Math.max(store.freeDeliveryAbove - subtotal, 0),
    tax,
  };
}
