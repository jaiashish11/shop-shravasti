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
  appDownloadUrl: 'https://shop-shravasti.web.app/apk/shop-shravasti.bin?v=2',
  appInstallUrl: 'https://shop-shravasti.web.app',
  deliveryPromise: '15 minutes',
  freeDeliveryAbove: 199,
  deliveryFee: 25,
  areas: ['Shravasti City', 'Bhinga', 'Ikauna', 'Jamunaha', 'Jetavana', 'Katra'],
  hours: '7:00 AM – 10:00 PM, all days',
  // Registered GSTIN printed on every GST tax invoice.
  gstin: '09ABGPJ3336H1ZP',
  stateCode: '09',
  upiId: '8874477016@indianbank',
  upiQr: '/qrshop.jpg',
};

// Checkout payment methods: pay when the order arrives/is collected, or pay upfront by UPI.
export const PAYMENT_PAY_LATER = 'Cash / UPI on delivery';
export const PAYMENT_PICKUP_LATER = 'Cash / UPI at store pickup';
export const PAYMENT_COD_DELIVERY = 'Cash on delivery';
export const PAYMENT_COD_PICKUP = 'Cash at store pickup';
export const PAYMENT_PREPAID_UPI = 'Prepaid UPI';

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
    lat: 27.5069511,
    lng: 82.029893,
    mapsUrl: 'https://maps.app.goo.gl/5XRUQdr1qL7P3it98',
  },
  other: {
    id: 'jaiswal-vastralaya',
    name: 'Jaiswal Vastralaya',
    address: 'Jaiswal Vastralaya, Katra Bazar, Shravasti 271805, Uttar Pradesh',
    line1: 'Jaiswal Vastralaya, Katra Bazar',
    area: 'Katra Bazar',
    city: 'Shravasti',
    pincode: '271805',
    lat: 27.5073894,
    lng: 82.0273573,
    mapsUrl: 'https://maps.app.goo.gl/iboV657D4LhjUpEB7',
  },
};

export const DELIVERY_PARTNERS = [
  'Shravasti Express',
  'Jetavana Runners',
  'Local Bike Partner',
  'Store Rider',
];
