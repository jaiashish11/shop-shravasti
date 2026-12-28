export const store = {
  name: 'Shop Shravasti',
  hindiName: 'श्रावस्ती की अपनी दुकान',
  tagline: 'Everyday essentials and sacred keepsakes, delivered in minutes.',
  city: 'Shravasti',
  state: 'Uttar Pradesh',
  phone: '+91 78956 78378',
  phoneHref: '+917895678378',
  whatsapp: '917895678378',
  whatsappUrl: 'https://wa.me/917895678378',
  email: 'SHOPSHRAVASTI@GMAIL.COM',
  address:
    'Jaiswal Vastralaya, Jaiswal General Store, Katra Bazar, Shravasti 271805, Uttar Pradesh, India',
  mapsUrl: 'https://maps.app.goo.gl/iboV657D4LhjUpEB7',
  appDownloadUrl: 'https://shop-shravasti.web.app/apk/shop-shravasti.bin',
  appInstallUrl: 'https://shop-shravasti.web.app',
  deliveryPromise: '15 minutes',
  freeDeliveryAbove: 199,
  deliveryFee: 25,
  areas: ['Shravasti City', 'Bhinga', 'Ikauna', 'Jamunaha', 'Jetavana', 'Katra'],
  hours: '7:00 AM – 10:00 PM, all days',
};

// Pickup counter used when a customer chooses "Pick from Our Store, Near to you".
// Grocery orders are packed at Jaiswal General Store; everything else at
// Jaiswal Vastralaya.
export const PICKUP_LOCATIONS = {
  grocery: {
    id: 'jaiswal-general-store',
    name: 'Jaiswal General Store',
    address:
      'Jaiswal General Store, Beside Indian Bank, Katra, Shravasti 271805, Uttar Pradesh',
    line1: 'Jaiswal General Store, Beside Indian Bank',
    area: 'Katra',
    city: 'Shravasti',
    pincode: '271805',
    mapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Jaiswal+General+Store+Beside+Indian+Bank+Katra+Shravasti',
  },
  other: {
    id: 'jaiswal-vastralaya',
    name: 'Jaiswal Vastralaya',
    address: 'Jaiswal Vastralaya, Katra Bazar, Shravasti 271805, Uttar Pradesh',
    line1: 'Jaiswal Vastralaya, Katra Bazar',
    area: 'Katra Bazar',
    city: 'Shravasti',
    pincode: '271805',
    mapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Jaiswal+Vastralaya+Katra+Bazar+Shravasti',
  },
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
