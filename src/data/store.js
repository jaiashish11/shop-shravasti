export const store = {
  name: 'Shop Shravasti',
  hindiName: 'श्रावस्ती की अपनी दुकान',
  tagline: 'Everyday essentials and sacred keepsakes, delivered in minutes.',
  city: 'Shravasti',
  state: 'Uttar Pradesh',
  phone: '+91 98765 43210',
  email: 'hello@shopshravasti.in',
  address: 'Main Market Road, near Jetavana Gate, Shravasti, U.P. 271801',
  deliveryPromise: '15 minutes',
  freeDeliveryAbove: 199,
  deliveryFee: 25,
  areas: ['Shravasti City', 'Bhinga', 'Ikauna', 'Jamunaha', 'Jetavana', 'Katra'],
  hours: '7:00 AM – 10:00 PM, all days',
};

export const coupons = [
  {
    code: 'WELCOME20',
    label: '20% off up to ₹100',
    minOrder: 299,
    type: 'percent',
    value: 20,
    maxDiscount: 100,
  },
  {
    code: 'LOCAL50',
    label: '₹50 off on ₹499+',
    minOrder: 499,
    type: 'flat',
    value: 50,
    maxDiscount: 50,
  },
];

export const findCoupon = (code) =>
  coupons.find((c) => c.code === String(code || '').trim().toUpperCase()) || null;

export const DELIVERY_PARTNERS = [
  'Shravasti Express',
  'Jetavana Runners',
  'Local Bike Partner',
  'Store Rider',
];
