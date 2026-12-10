import { store, findCoupon } from '../data/store';

export function computeBill(items, couponCode) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const mrpTotal = items.reduce(
    (sum, item) => sum + (item.mrp || item.price) * item.qty,
    0,
  );
  const productSavings = mrpTotal - subtotal;

  const coupon = couponCode ? findCoupon(couponCode) : null;
  let couponDiscount = 0;
  if (coupon && subtotal >= coupon.minOrder) {
    if (coupon.type === 'percent') {
      couponDiscount = Math.min(
        Math.round((subtotal * coupon.value) / 100),
        coupon.maxDiscount,
      );
    } else {
      couponDiscount = coupon.value;
    }
  }

  const afterCoupon = Math.max(subtotal - couponDiscount, 0);
  const deliveryFee =
    afterCoupon >= store.freeDeliveryAbove || subtotal === 0 ? 0 : store.deliveryFee;
  const total = afterCoupon + deliveryFee;

  return {
    subtotal,
    mrpTotal,
    productSavings,
    couponDiscount,
    coupon: couponDiscount > 0 ? coupon : null,
    deliveryFee,
    total,
    savings: productSavings + couponDiscount,
    freeDeliveryGap: Math.max(store.freeDeliveryAbove - afterCoupon, 0),
  };
}
