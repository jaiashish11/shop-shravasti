/**
 * Shared Blinkit / Flipkart-style retail configuration used by the storefront
 * and the admin seller forms, so category modes, filters and spec fields stay
 * consistent on both sides.
 */

export const RETAIL_MODES = {
  grocery: {
    mode: 'grocery',
    label: 'Grocery',
    accent: '#0c831f',
    short: 'Blinkit-style essentials',
    bannerTitle: 'Everyday grocery, delivered fast in Shravasti',
    bannerText: 'Fresh staples, snacks, dairy & home care from Katra Bazar. Pay on delivery.',
    promise: ['30-min local delivery', 'Fresh daily stock', 'Pay on delivery'],
    subcategoryIcons: {
      'atta-rice': '🌾',
      'dals-pulses': '🫘',
      'oils-ghee': '🫙',
      'spices-sugar': '🌶️',
      'tea-beverages': '☕',
      'snacks-biscuits': '🥨',
      'dairy-eggs': '🥛',
      'personal-care': '🧴',
      'home-cleaning': '🧹',
      'pooja-essentials': '🪔',
    },
  },
  fashion: {
    mode: 'fashion',
    label: 'Clothing',
    accent: '#2874f0',
    short: 'Flipkart-style fashion',
    bannerTitle: 'Cotton, Chanderi & handloom styles for every day',
    bannerText: 'Sarees, kurtas, shirts and kidswear at local-store prices. Easy size exchange in Shravasti.',
    promise: ['Easy size exchange', 'Quality checked', 'Local store pickup'],
    subcategoryIcons: {
      saree: '🥻',
      'kurtas-suits': '👗',
      'tops-palazzos': '👚',
      'shirts-tshirts': '👔',
      'mens-wear': '👔',
      'kids-wear': '🧒',
      girls: '👧',
      'ethnic-stoles': '🧣',
      footwear: '👟',
    },
  },
  toys: {
    mode: 'electronics',
    label: 'Mobile & Electronics',
    accent: '#2874f0',
    short: 'Flipkart-style electronics',
    bannerTitle: 'Mobiles, audio & home electronics you can trust',
    bannerText: 'Assured products with warranty, local support and quick delivery across Shravasti.',
    promise: ['1-year brand warranty', 'Assured quality', 'Easy store support'],
    subcategoryIcons: {
      smartphones: '📱',
      'feature-phones': '☎️',
      'earbuds-headphones': '🎧',
      'chargers-cables': '🔌',
      'power-banks': '🔋',
      smartwatches: '⌚',
      'tv-home-appliances': '📺',
      'mobile-accessories': '🛡️',
    },
  },
};

export const retailMode = (categoryId) => RETAIL_MODES[categoryId] || null;

export const PRICE_BUCKETS = [
  { value: 'under-100', label: 'Under ₹100', min: 0, max: 100 },
  { value: '100-500', label: '₹100 – ₹500', min: 100, max: 500 },
  { value: '500-1000', label: '₹500 – ₹1,000', min: 500, max: 1000 },
  { value: '1000-plus', label: '₹1,000 & above', min: 1000, max: Infinity },
];

export const APPAREL_SIZES = ['S', 'M', 'L', 'XL', 'XXL', 'Free Size'];

export function priceBucketMatches(price, value) {
  const bucket = PRICE_BUCKETS.find((item) => item.value === value);
  if (!bucket) return true;
  const n = Number(price) || 0;
  return n >= bucket.min && (bucket.value === 'under-100' ? n < bucket.max : n <= bucket.max);
}

/** Unique brands represented in a product list, sorted for sidebar filters. */
export function uniqueBrands(list) {
  return [...new Set(list.map((p) => String(p.brand || '').trim()).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b),
  );
}

/** Shared specification fields for product detail and admin forms. */
export const SPEC_FIELDS = {
  grocery: [
    ['brand', 'Brand'],
    ['foodType', 'Food type'],
    ['shelfLife', 'Shelf life'],
    ['storage', 'Storage'],
    ['deliveryWindow', 'Delivery window'],
  ],
  fashion: [
    ['brand', 'Brand'],
    ['fabric', 'Fabric'],
    ['fit', 'Fit'],
    ['pattern', 'Pattern / work'],
    ['occasion', 'Occasion'],
    ['washCare', 'Wash care'],
  ],
  electronics: [
    ['brand', 'Brand'],
    ['modelNumber', 'Model'],
    ['ramStorage', 'RAM / Storage'],
    ['displaySize', 'Display'],
    ['battery', 'Battery'],
    ['connectivity', 'Connectivity'],
    ['warranty', 'Warranty'],
  ],
};

export function specRows(product) {
  const mode = retailMode(product?.category);
  if (!mode) return [];
  return (SPEC_FIELDS[mode.mode] || [])
    .map(([key, label]) => [label, product[key]])
    .filter(([, value]) => value && value !== '—');
}
