import { store } from '../data/store';
import { getStoreGstin } from './storeSettings';

/**
 * GST 2.0 slabs effective 22 September 2025 (CBIC Notification 09/2025-CT-Rate):
 * 0% (exempt essentials), 5% (packaged food, everyday personal care, clothing
 * up to Rs 2,500/piece, toys, pooja essentials), 18% (electronics, mobiles,
 * accessories, detergents, cosmetics, apparel above Rs 2,500/piece), 40% (sin/
 * luxury goods). Intra-state supplies in Uttar Pradesh (state code 09) are
 * split equally into CGST + SGST; other states attract IGST.
 */

export const GST_STATE_CODE = '09'; // Uttar Pradesh
export const GST_HOME_STATE = 'Uttar Pradesh';
export const GST_EFFECTIVE_FROM = '22 Sep 2025';

const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

const textOf = (line) =>
  [
    line?.name,
    line?.category,
    line?.subcategory,
    line?.subcategoryId,
    ...(Array.isArray(line?.subcategoryIds) ? line.subcategoryIds : []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

const FASHION_SUBCATEGORIES = [
  'saree', 'kurtas-suits', 'tops-palazzos', 'shirts-tshirts',
  'mens-wear', 'kids-wear', 'girls', 'ethnic-stoles', 'footwear',
  'saree & dupatta', 'kurtas & suits', 'tops & palazzos',
  'shirts & t-shirts', 'mens wear', 'kids wear', 'stole & accessories',
];

const FOOD_HSN = {
  'atta-rice': '1001 / 1006',
  'atta, rice & grains': '1001 / 1006',
  'dals-pulses': '0713',
  'dals & pulses': '0713',
  'oils-ghee': '1512 / 0405',
  'oils & ghee': '1512 / 0405',
  'spices-sugar': '0909 / 1701',
  'spices, salt & sugar': '0909 / 1701',
  'tea-beverages': '0901 / 0902',
  'tea & beverages': '0901 / 0902',
  'snacks-biscuits': '1905 / 2106',
  'snacks & biscuits': '1905 / 2106',
  'dairy-eggs': '0401 / 0405 / 1905',
  'dairy, bread & eggs': '0401 / 0405 / 1905',
  'drinks-juices': '2009 / 2202',
  'drinks & juices': '2009 / 2202',
  'sweets-chocolates': '1704 / 1806',
  'sweets & chocolates': '1704 / 1806',
  'dry-fruits-cereals': '0802 / 1904',
  'dry fruits & cereals': '0802 / 1904',
  'instant-food': '1902 / 2106',
  'sauces-spreads': '2103 / 2106',
  'sauces & spreads': '2103 / 2106',
};

/** Resolve the GST rate (%) and HSN/SAC code for a single catalog line. */
export function gstForLine(line) {
  const text = textOf(line);
  const category = String(line?.category || '').toLowerCase().trim();
  const subcategory = String(line?.subcategory || '').toLowerCase().trim();
  const subId = String(line?.subcategoryId || '').toLowerCase().trim();
  const price = Number(line?.price) || 0;

  if (Number.isFinite(Number(line?.gstRate)) && line.gstRate !== '' && line.gstRate != null) {
    return { rate: Number(line.gstRate), hsn: line.hsn || 'HSN not specified', basis: 'Product override' };
  }

  // Exempt essentials (unbranded / loose staples, fresh produce, sanitary pads, idols)
  if (
    /unbranded|loose (atta|rice|dal|wheat)|fresh (milk|fruit|vegetable|curd|paneer)|non[- ]precious idol/.test(text) ||
    /sanitary (pad|napkin|towel)|tampons?|menstrual/.test(text)
  ) {
    return { rate: 0, hsn: '9619 / Exempt', basis: 'Nil-rated essential' };
  }

  // Razors and razor blades remain 18% (HSN 8212).
  if (/\brazor\b|shaving blade|cartridge blade/.test(text)) {
    return { rate: 18, hsn: '8212', basis: 'Razors & blades (18%)' };
  }

  // Kids toys & games moved from 12% to 5% under GST 2.0 (HSN 9503).
  if (
    subId === 'kids-toys' ||
    text.includes('kids toys') ||
    /\b(toy|teddy|puzzle|soft toy|doll|building block|board game)\b/.test(text)
  ) {
    return { rate: 5, hsn: '9503', basis: 'Toys & games (5%)' };
  }

  // Mobile phones, accessories, audio, appliances, batteries, trimmers → 18%.
  if (
    category === 'toys' ||
    subId === 'smartphones' ||
    /\b(mobile|smartphone|iphone|galaxy|redmi|poco|oneplus|realme|vivo|oppo|motorola|pixel|iqoo|infinix|tecno|feature phone|charger|adapter|cable|power bank|earbud|headphone|speaker|soundbar|smartwatch|battery|trimmer|groomer|shaver|television|\btv\b|appliance|air conditioner|refrigerator|washing machine|microwave|mixer|juicer|laptop)\b/.test(text)
  ) {
    let hsn = '8517';
    if (/charger|adapter|power bank/.test(text)) hsn = '8504';
    else if (/cable/.test(text)) hsn = '8544';
    else if (/earbud|headphone|speaker|soundbar/.test(text)) hsn = '8518';
    else if (/smartwatch/.test(text)) hsn = '9102';
    else if (/battery/.test(text)) hsn = '8506 / 8507';
    else if (/trimmer|groomer|shaver/.test(text)) hsn = '8510';
    else if (/television|\btv\b/.test(text)) hsn = '8528';
    else if (/appliance|air conditioner|refrigerator|washing machine|microwave|mixer|juicer/.test(text)) hsn = '8415 / 8418 / 8509';
    return { rate: 18, hsn, basis: 'Electronics & accessories (18%)' };
  }

  // Apparel & footwear: 5% up to Rs 2,500 per piece/pair, 18% above (HSN 61/62/64).
  if (category === 'fashion' || FASHION_SUBCATEGORIES.includes(subId) || FASHION_SUBCATEGORIES.includes(subcategory)) {
    const rate = price > 2500 ? 18 : 5;
    const hsn = /footwear|shoe|sandal|sneaker|chappal|slipper|heel/.test(text)
      ? '6404'
      : /saree|dupatta|stole|scarf/.test(text)
        ? '6214'
        : /shirt|t-?shirt|kurt|suit|palazzo|top|dress|jeans|trouser|pant/.test(text)
          ? '6204 / 6205'
          : '6109 / 6110';
    return { rate, hsn, basis: rate === 5 ? 'Apparel ≤ ₹2,500 (5%)' : 'Apparel > ₹2,500 (18%)' };
  }

  // Laundry detergents, dishwash & surface cleaners remain 18% (HSN 3402).
  if (
    subId === 'home-cleaning' ||
    category === 'household' ||
    /detergent|dishwash|floor cleaner|toilet cleaner|bleach|phenyl|surface cleaner|washing powder|washing liquid|surf\b/.test(text)
  ) {
    return { rate: 18, hsn: '3402', basis: 'Detergents & cleaners (18%)' };
  }

  // Cosmetics / sun care / makeup at 18%; soaps, shampoos, hair oil,
  // toothpaste and toothbrushes at 5% under GST 2.0.
  if (/sunscreen|spf|makeup|lipstick|kajal|foundation|compact|nail polish|perfume|deodorant|body spray|serum|bleach cream|hair colour|hair dye/.test(text)) {
    return { rate: 18, hsn: '3303 / 3304', basis: 'Cosmetics & sun care (18%)' };
  }
  if (
    subId === 'personal-care' ||
    category === 'personal' ||
    /soap|shampoo|hair oil|toothpaste|toothbrush|handwash|hand wash|sanitiser|sanitizer|talc|conditioner|face wash|cleanser|lotion|cream|oil|comb/.test(text)
  ) {
    let hsn = '3304';
    if (/soap|handwash|hand wash/.test(text)) hsn = '3401';
    else if (/shampoo|conditioner/.test(text)) hsn = '3305';
    else if (/toothpaste|toothbrush/.test(text)) hsn = '3306';
    else if (/hair oil|lotion|cream/.test(text)) hsn = '3305 / 3304';
    return { rate: 5, hsn, basis: 'Personal care (5%)' };
  }

  // Agarbatti, dhoop, diyas and candles: 5% (HSN 3307); idols nil-rated.
  if (subId === 'pooja-essentials' || category === 'pooja' || /agarbatti|incense|dhoop|diya|candle|lobhan|sambrani|pooja|puja/.test(text)) {
    return { rate: 5, hsn: '3307 / 9505', basis: 'Pooja essentials (5%)' };
  }

  // Health supplements & protein powders stay 18%.
  if (/supplement|protein powder|vitamin|energy drink|health tonic/.test(text)) {
    return { rate: 18, hsn: '2106', basis: 'Supplements (18%)' };
  }

  // Packaged grocery, snacks, biscuits, namkeen, dairy, chocolates, drinks: 5%.
  if (
    category === 'grocery' ||
    category === 'snacks' ||
    category === 'dairy' ||
    Object.keys(FOOD_HSN).includes(subId) ||
    Object.keys(FOOD_HSN).includes(subcategory)
  ) {
    return {
      rate: 5,
      hsn: FOOD_HSN[subId] || FOOD_HSN[subcategory] || '2106 / 1905',
      basis: 'Packaged food & grocery (5%)',
    };
  }

  if (category === 'souvenirs' || /souvenir|keepsake|memento|handicraft|idol|murti/.test(text)) {
    return { rate: 5, hsn: '9505', basis: 'Souvenirs & keepsakes (5%)' };
  }

  if (category === 'realestate' || category === 'hotel') {
    return {
      rate: 18,
      hsn: category === 'hotel' ? 'SAC 9966' : 'SAC 9963',
      basis: 'Services (18%)',
    };
  }

  return { rate: 5, hsn: '2106', basis: 'Standard 5% slab' };
}

function splitTax(taxAmount, isInterState) {
  if (isInterState) {
    return { cgst: 0, sgst: 0, igst: round2(taxAmount) };
  }
  const cgst = round2(taxAmount / 2);
  return { cgst, sgst: round2(taxAmount - cgst), igst: 0 };
}

/**
 * Compute GST-inclusive line tax and grouped slab summary.
 * Retail prices on Shop Shravasti include GST, so the taxable value is backed
 * out of the paid price and the grand total stays exactly what the customer paid.
 */
export function computeTaxBreakdown(items = [], placeOfSupplyState = '') {
  const supplyState = String(placeOfSupplyState || '').trim();
  const isInterState = Boolean(supplyState) && supplyState.toLowerCase() !== GST_HOME_STATE.toLowerCase();

  const byRate = new Map();
  let taxableValue = 0;
  let cgst = 0;
  let sgst = 0;
  let igst = 0;
  let totalGst = 0;
  let gross = 0;

  const lines = (Array.isArray(items) ? items : []).map((item) => {
    const qty = Number(item.qty) || 0;
    const grossAmount = round2((Number(item.price) || 0) * qty);
    const { rate, hsn, basis } = gstForLine(item);
    const taxable = rate > 0 ? round2(grossAmount / (1 + rate / 100)) : grossAmount;
    const taxAmount = round2(grossAmount - taxable);
    const split = splitTax(taxAmount, isInterState);
    const line = {
      id: item.id,
      name: item.name,
      hsn,
      rate,
      qty,
      grossAmount,
      taxable,
      ...split,
      taxAmount,
      basis,
    };

    gross = round2(gross + grossAmount);
    taxableValue = round2(taxableValue + taxable);
    cgst = round2(cgst + split.cgst);
    sgst = round2(sgst + split.sgst);
    igst = round2(igst + split.igst);
    totalGst = round2(totalGst + taxAmount);

    const bucket = byRate.get(rate) || {
      rate,
      hsn,
      taxable: 0,
      cgst: 0,
      sgst: 0,
      igst: 0,
      taxAmount: 0,
      grossAmount: 0,
    };
    bucket.taxable = round2(bucket.taxable + taxable);
    bucket.cgst = round2(bucket.cgst + split.cgst);
    bucket.sgst = round2(bucket.sgst + split.sgst);
    bucket.igst = round2(bucket.igst + split.igst);
    bucket.taxAmount = round2(bucket.taxAmount + taxAmount);
    bucket.grossAmount = round2(bucket.grossAmount + grossAmount);
    byRate.set(rate, bucket);

    return line;
  });

  return {
    lines,
    taxableValue,
    cgst,
    sgst,
    igst,
    totalGst,
    gross,
    isInterState,
    stateCode: GST_STATE_CODE,
    gstin: getStoreGstin() || store.gstin || '',
    byRate: [...byRate.values()].sort((a, b) => a.rate - b.rate),
  };
}

export const gstRateLabel = (rate) => `${Number(rate) || 0}%`;
