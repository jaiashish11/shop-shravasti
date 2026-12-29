/**
 * Shared retail configuration used by the storefront and admin seller forms,
 * so category modes, filters and spec fields stay consistent on both sides.
 */

export const RETAIL_MODES = {
  grocery: {
    mode: 'grocery',
    label: 'Grocery',
    accent: '#0c831f',
    short: 'Fresh daily essentials',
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
    short: 'Mobiles by brand & category',
    bannerTitle: 'Mobiles, audio & home electronics you can trust',
    bannerText: 'Shop 5G, budget & flagship phones by brand with warranty, local support and quick delivery across Shravasti.',
    promise: ['1-year brand warranty', 'Assured quality', 'Easy store support'],
    subcategoryIcons: {
      smartphones: '📱',
      '5g-smartphones': '🚀',
      'budget-mobiles': '💰',
      'flagship-mobiles': '👑',
      'feature-phones': '☎️',
      'mobiles-samsung': '📲',
      'mobiles-apple': '🍎',
      'mobiles-xiaomi': '⚡',
      'mobiles-oneplus': '1️⃣',
      'mobiles-realme': '💙',
      'mobiles-vivo': '💜',
      'mobiles-oppo': '💚',
      'mobiles-motorola': '🔵',
      'mobiles-nothing': '◉',
      'mobiles-google-pixel': '🔍',
      'mobiles-iqoo': '🏁',
      'mobiles-infinix': '🟠',
      'mobiles-tecno': '🔷',
      'earbuds-headphones': '🎧',
      'chargers-cables': '🔌',
      'power-banks': '🔋',
      smartwatches: '⌚',
      'tv-home-appliances': '📺',
      'mobile-accessories': '🛡️',
    },
    // Real brand logos & product photos sourced from online listings, replacing emoji
    // icons on the Mobile & Electronics category and brand tiles.
    subcategoryImages: {
      all: 'https://m.media-amazon.com/images/I/61135j8fPJL.jpg',
      smartphones: 'https://m.media-amazon.com/images/I/61135j8fPJL.jpg',
      '5g-smartphones': 'https://m.media-amazon.com/images/I/614tE-mOJeL.jpg',
      'budget-mobiles': 'https://m.media-amazon.com/images/I/71PeXm7vbFL.jpg',
      'flagship-mobiles': 'https://m.media-amazon.com/images/I/71JGCn1z1TL.jpg',
      'feature-phones': 'https://cdn.grofers.com/da/cms-assets/cms/product/19a3a6c6-643f-4837-9959-7c921ebf4252.png',
      'mobiles-samsung': 'https://m.media-amazon.com/images/S/al-eu-726f4d26-7fdb/35121c29-b83f-4eec-a433-73f747d6ccd0._CR0,0,400,400_AC_SX130_SY60_CB1169409_QL70_.jpg',
      'mobiles-apple': 'https://m.media-amazon.com/images/S/al-eu-726f4d26-7fdb/1b54ea04-00a2-4e4f-9554-dae9f7a3174c._CR0,0,400,400_AC_SX278_SY200_CB1169409_QL70_.png',
      'mobiles-xiaomi': 'https://m.media-amazon.com/images/S/al-eu-726f4d26-7fdb/ca1f84c9-c64f-455c-97ed-eadf4b1e3a0d._CR0,0,4513,4513_AC_SX278_SY200_CB1169409_QL70_.png',
      'mobiles-oneplus': 'https://m.media-amazon.com/images/S/al-eu-726f4d26-7fdb/a719f6e4-e213-49eb-aff2-2f1a0d0f9171._CR0,0,1000,1000_AC_SX278_SY200_CB1169409_QL70_.png',
      'mobiles-oppo': 'https://m.media-amazon.com/images/S/al-eu-726f4d26-7fdb/468933f3-3ceb-4317-a118-76d8b1212200._CR0,0,400,400_AC_SX278_SY200_CB1169409_QL70_.jpg',
      'mobiles-iqoo': 'https://m.media-amazon.com/images/S/al-eu-726f4d26-7fdb/92685d41-ef3f-4865-9c1a-b40afca9a8c6._CR0,0,400,400_AC_SX278_SY200_CB1169409_QL70_.jpg',
      // Brand wordmarks from brand stores.
      'mobiles-realme': 'https://m.media-amazon.com/images/S/al-eu-726f4d26-7fdb/9982d5db-5ffd-473e-a3a8-96eda3e73e78._CR0%2C143%2C400%2C80_SX1500_.png',
      'mobiles-vivo': 'https://m.media-amazon.com/images/S/al-eu-726f4d26-7fdb/d8262df9-47f1-411f-9d46-4a50330bd66f._CR372%2C74%2C2256%2C452_SX1500_.jpg',
      'mobiles-tecno': 'https://m.media-amazon.com/images/S/al-eu-726f4d26-7fdb/52c53bda-8380-4831-930b-6261149816e3._CR0%2C0%2C3000%2C600_SX1500_.jpg',
      // Real product photos for brands without a square logo tile.
      'mobiles-motorola': 'https://m.media-amazon.com/images/I/710Xo0A-OPL.jpg',
      'mobiles-nothing': 'https://m.media-amazon.com/images/I/51gtdr2AaoL.jpg',
      'mobiles-google-pixel': 'https://m.media-amazon.com/images/I/41rjOIqU5pL.jpg',
      'mobiles-infinix': 'https://m.media-amazon.com/images/I/31hz+RffIDL.jpg',
      'earbuds-headphones': 'https://cdn.grofers.com/da/cms-assets/cms/product/rc-upload-1785925864549-240.png',
      'chargers-cables': 'https://cdn.grofers.com/da/cms-assets/cms/product/4bfd1bb7-afdc-43c8-b537-fbc63a48e069.png',
      'power-banks': 'https://cdn.grofers.com/da/cms-assets/cms/product/9010483d-f80c-4c0f-8cc3-1fdbe156953f.png',
      smartwatches: 'https://cdn.grofers.com/da/cms-assets/cms/product/599b1fa9-095d-4548-b8fd-c6bbb768e499.png',
      'tv-home-appliances': 'https://images.samsung.com/is/image/samsung/p6pim/in/ua32h4550fuxxl/gallery/in-hd-h4500-548529-ua32h4550fuxxl-546541629?$624_468_PNG$',
      'mobile-accessories': 'https://cdn.grofers.com/da/cms-assets/cms/product/17cabe0e4cc54c769ebd9a4b42bb2681.png',
      'speakers-audio': 'https://cdn.grofers.com/da/cms-assets/cms/product/rc-upload-1781076427833-1641.png',
      'batteries-power': 'https://cdn.grofers.com/da/cms-assets/cms/product/0349c6d0-0c1d-42a9-9bf5-d94f248c5404.png',
      'grooming-trimmers': 'https://cdn.grofers.com/da/cms-assets/cms/product/34bcb596-dff1-4a5f-b473-d93d683dcf33.png',
      'kids-toys': 'https://cdn.grofers.com/da/cms-assets/cms/product/rc-upload-1781839718536-1749.png',
    },
    // Brand tiles use contain with padding so wide wordmark logos stay legible.
    brandLogoIds: [
      'mobiles-samsung',
      'mobiles-apple',
      'mobiles-xiaomi',
      'mobiles-oneplus',
      'mobiles-realme',
      'mobiles-vivo',
      'mobiles-oppo',
      'mobiles-motorola',
      'mobiles-nothing',
      'mobiles-google-pixel',
      'mobiles-iqoo',
      'mobiles-infinix',
      'mobiles-tecno',
    ],
  },
};

export const retailMode = (categoryId) => RETAIL_MODES[categoryId] || null;

/** Retail mode copy adjusted when the seller turns off home delivery. */
export function retailModeFor(categoryId, deliveryEnabled = true) {
  const mode = retailMode(categoryId);
  if (!mode || deliveryEnabled) return mode;
  const pickupCopy = {
    grocery: {
      bannerTitle: 'Everyday grocery, ready for store pickup in Shravasti',
      bannerText: 'Fresh staples, snacks, dairy & home care from Katra Bazar. Pay at the store.',
      promise: ['Store pickup at Katra Bazar', 'Fresh daily stock', 'Pay at the store'],
    },
    fashion: {
      bannerText: 'Sarees, kurtas, shirts and kidswear at local-store prices. Easy size exchange in Shravasti.',
    },
    toys: {
      bannerText: 'Shop 5G, budget & flagship phones by brand with warranty and local support in Shravasti.',
    },
  }[mode.mode] || {};
  return { ...mode, ...pickupCopy };
}

/** Resolve a real image (when available) or fallback emoji for a sub category tile. */
export function subcategoryVisual(mode, sub, index = 0) {
  const id = sub?.id || 'all';
  const image = mode?.subcategoryImages?.[id];
  if (image) {
    return { image, isBrandLogo: Boolean(mode?.brandLogoIds?.includes(id)) };
  }
  return {
    image: '',
    isBrandLogo: false,
    emoji: mode?.subcategoryIcons?.[id] || ['✨', '🛍️', '⭐', '🎁'][index % 4],
  };
}

export const PRICE_BUCKETS = [
  { value: 'under-100', label: 'Under ₹100', min: 0, max: 100 },
  { value: '100-500', label: '₹100 – ₹500', min: 100, max: 500 },
  { value: '500-1000', label: '₹500 – ₹1,000', min: 500, max: 1000 },
  { value: '1000-plus', label: '₹1,000 & above', min: 1000, max: Infinity },
];

export const MOBILE_PRICE_BUCKETS = [
  { value: 'under-15000', label: 'Under ₹15,000', min: 0, max: 15000 },
  { value: '15000-25000', label: '₹15,000 – ₹25,000', min: 15000, max: 25000 },
  { value: '25000-40000', label: '₹25,000 – ₹40,000', min: 25000, max: 40000 },
  { value: '40000-plus', label: '₹40,000 & above', min: 40000, max: Infinity },
];

export const APPAREL_SIZES = ['S', 'M', 'L', 'XL', 'XXL', 'Free Size'];

export function priceBucketMatches(price, value, buckets = PRICE_BUCKETS) {
  const bucket = buckets.find((item) => item.value === value);
  if (!bucket) return true;
  const n = Number(price) || 0;
  return n >= bucket.min && n < bucket.max;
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
