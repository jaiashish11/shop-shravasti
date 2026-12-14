/**
 * Listing assistant used by the seller panel.
 *
 * It runs entirely in the browser: no API key, no sign-in and no network call.
 * The seller types rough notes ("hand painted wooden buddha wall hanging,
 * about ₹499") and the assistant turns them into a product name, category,
 * unit, colour, badge and a ready-to-publish description. The photo helper in
 * `photoSearch.js` then finds real, openly licensed reference photos.
 */

const CATEGORY_EMOJI = {
  grocery: '🛒',
  clothing: '👗',
  toys: '📱',
  snacks: '🍪',
  souvenirs: '🛕',
  hotel: '🏨',
  realestate: '🏠',
  dairy: '🥛',
  beauty: '💄',
  cleaning: '🧹',
  pooja: '🪔',
};

const CATEGORY_HINTS = {
  grocery: [
    'grocery', 'atta', 'flour', 'rice', 'dal', 'pulse', 'oil', 'sugar', 'salt',
    'spice', 'masala', 'kitchen', 'food', 'tea', 'coffee', 'ghee', 'snack',
  ],
  clothing: [
    'saree', 'sari', 'kurta', 'kurti', 'shirt', 'suit', 'cloth', 'clothing',
    'dress', 'dupatta', 'lehenga', 'jeans', 'fabric', 'cotton', 'silk', 'wear',
  ],
  toys: [
    'mobile', 'phone', 'charger', 'cable', 'tv', 'television', 'appliance',
    'electronic', 'headphone', 'earbud', 'laptop', 'speaker', 'battery', 'toy',
    'toys', 'game', 'remote',
  ],
  snacks: [
    'snack', 'chips', 'biscuit', 'namkeen', 'juice', 'drink', 'tea', 'coffee',
    'chocolate', 'cold drink', 'soda', 'mithai', 'sweets',
  ],
  souvenirs: [
    'souvenir', 'buddha', 'handicraft', 'statue', 'memento', 'gift', 'shravasti',
    'wooden', 'brass', 'painting', 'wall hanging', 'keychain', 'postcard',
  ],
  hotel: ['hotel', 'stay', 'room', 'travel', 'booking', 'guest house', 'tour', 'package'],
  realestate: ['plot', 'land', 'house', 'property', 'real estate', 'flat', 'rent', 'commercial'],
  dairy: ['milk', 'curd', 'paneer', 'ghee', 'butter', 'dairy', 'cheese', 'lassi', 'yogurt'],
  beauty: ['cream', 'soap', 'shampoo', 'beauty', 'cosmetic', 'face', 'skin', 'hair', 'perfume'],
  cleaning: ['clean', 'detergent', 'broom', 'mop', 'wash', 'floor', 'disinfect', 'scrub'],
  pooja: ['pooja', 'puja', 'incense', 'agarbatti', 'diya', 'idol', 'tilak', 'worship', 'havan', 'mandir'],
};

const CATEGORY_NOUN = {
  grocery: 'kitchen staple',
  clothing: 'clothing pick',
  toys: 'electronics pick',
  snacks: 'snack',
  souvenirs: 'keepsake',
  hotel: 'stay',
  realestate: 'property listing',
  dairy: 'dairy item',
  beauty: 'self-care product',
  cleaning: 'home-care product',
  pooja: 'pooja essential',
};

const CATEGORY_LINE = {
  grocery: 'Hand-checked for quality before it reaches your door.',
  clothing: 'Easy to wear and easy to care for, it works for everyday and festive days.',
  toys: 'Checked before dispatch and ready for everyday use.',
  snacks: 'A handy pack for tea-time, travel and sharing with family.',
  souvenirs: 'A small piece of Shravasti to keep, display or gift.',
  hotel: 'Book directly with our local team for a smooth, comfortable stay.',
  realestate: 'Visit by appointment and see the location for yourself.',
  dairy: 'Kept fresh and delivered with care.',
  beauty: 'A gentle, everyday addition to your routine.',
  cleaning: 'A practical helper for a cleaner, fresher home.',
  pooja: 'Perfect for daily rituals and festive occasions.',
};

const CATEGORY_USE = {
  grocery: 'for everyday cooking and family meals',
  clothing: 'for everyday wear and festive occasions',
  toys: 'for work, travel and everyday use',
  snacks: 'for tea-time, travel and sharing',
  souvenirs: 'as a gift or a reminder of Shravasti',
  hotel: 'for a comfortable visit to Shravasti',
  realestate: 'for buyers exploring Shravasti',
  dairy: 'for breakfast, cooking and everyday meals',
  beauty: 'for a simple everyday routine',
  cleaning: 'for a cleaner, fresher home',
  pooja: 'for daily rituals and festival days',
};

const CATEGORY_UNIT = {
  grocery: '500 g',
  dairy: '500 ml',
  snacks: '1 pack',
  beauty: '1 piece',
  cleaning: '1 piece',
  pooja: '1 pack',
  clothing: '1 piece',
  souvenirs: '1 piece',
  toys: '1 piece',
};

const COLOURS = [
  'maroon', 'red', 'blue', 'green', 'yellow', 'gold', 'golden', 'silver',
  'black', 'white', 'pink', 'purple', 'orange', 'brown', 'beige', 'cream',
  'grey', 'gray', 'multicolour', 'multicolor', 'natural', 'ivory', 'navy',
  'turquoise', 'peach', 'mustard',
];

const MATERIALS = [
  'wooden', 'wood', 'brass', 'cotton', 'silk', 'steel', 'stainless steel',
  'iron', 'clay', 'ceramic', 'glass', 'leather', 'jute', 'bamboo', 'wool',
  'marble', 'stone', 'plastic', 'copper', 'aluminium', 'aluminum', 'handloom',
  'terracotta', 'brassware',
];

const TITLE_SMALL = new Set(['a', 'an', 'and', 'for', 'of', 'the', 'with', 'in', 'on', 'to', '&']);

const MATERIAL_LABEL = {
  wooden: 'wood',
  handloom: 'handloom fabric',
  brassware: 'brass',
};

const normalise = (value) => String(value || '').toLowerCase().replace(/\s+/g, ' ').trim();

const titleCase = (value) =>
  String(value || '')
    .split(' ')
    .filter(Boolean)
    .map((word, index) =>
      index > 0 && TITLE_SMALL.has(word.toLowerCase())
        ? word.toLowerCase()
        : word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join(' ');

const unique = (list) => [...new Set(list.filter(Boolean))];

const cleanName = (notes) => {
  let value = notes;
  const quoted = value.match(/["“']([^"”']{3,90})["”']/);
  if (quoted) value = quoted[1];
  else value = value.split(/[.,;\n]/)[0];

  value = value
    .replace(/(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d+)?/gi, ' ')
    .replace(/\b(?:price|priced at|mrp)\b[^,.;]*/gi, ' ')
    .replace(/\b(?:i (?:want|would like) to|please|can you|could you|help me)\b/gi, ' ')
    .replace(/^(?:add|list|sell|create|make)\s+(?:a|an|the)?\s*/i, '')
    .replace(/^(?:new\s+)?product[:\s-]*/i, '')
    .replace(/\bfor sale\b/gi, ' ')
    .replace(/\b\d+(?:\.\d+)?\s*(?:kg|g|gm|gms|gram|grams|ml|l|litre|liter|pc|pcs|piece|pieces|pack|packs)\b.*$/i, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const words = value.split(' ').filter(Boolean).slice(0, 9);
  value = words.join(' ').replace(/[\s,;:.!?-]+$/, '');
  if (!value) return 'New product';
  return titleCase(value);
};

const detectCategory = (notes, categories, fallback) => {
  const haystack = ` ${normalise(notes)} `;
  let best = fallback || categories[0]?.id || '';
  let bestScore = 0;

  categories.forEach((category) => {
    let score = 0;
    const id = normalise(category.id);
    const name = normalise(category.name);
    if (name && haystack.includes(name)) score += 6;
    if (id && haystack.includes(id)) score += 4;
    name.split(' ').forEach((word) => {
      if (word.length > 3 && haystack.includes(word)) score += 2;
    });
    (CATEGORY_HINTS[id] || []).forEach((hint) => {
      if (haystack.includes(hint)) score += 2;
    });
    if (score > bestScore) {
      best = category.id;
      bestScore = score;
    }
  });

  return best || fallback || '';
};

const detectColour = (notes) => {
  const haystack = normalise(notes);
  return unique(COLOURS.filter((colour) => new RegExp(`\\b${colour}\\b`).test(haystack)))
    .slice(0, 2)
    .join(', ');
};

const detectMaterial = (notes) => {
  const haystack = normalise(notes);
  const sorted = [...MATERIALS].sort((a, b) => b.length - a.length);
  return sorted.find((material) => new RegExp(`\\b${material}\\b`).test(haystack)) || '';
};

const detectUnit = (notes, category) => {
  const text = normalise(notes);
  const pack = text.match(/\bpack\s+of\s+(\d+)\b/);
  if (pack) return `Pack of ${pack[1]}`;

  const match = text.match(
    /\b(\d+(?:\.\d+)?)\s*(kg|kgs|kilograms?|g|gm|gms|grams?|litres?|liters?|l|ml|pieces?|pcs?|packs?|sets?|dozen|pairs?|bottles?|box(?:es)?)\b/,
  );
  if (match) {
    const value = match[1].replace(/\.0$/, '');
    const raw = match[2];
    let unit = raw;
    if (/^kgs?$|^kilograms?$/.test(raw)) unit = 'kg';
    else if (/^gms?$|^grams?$/.test(raw)) unit = 'g';
    else if (/^litres?$|^liters?$|^l$/.test(raw)) unit = 'L';
    else if (raw === 'ml') unit = 'ml';
    else if (/^pieces?$|^pcs?$/.test(raw)) unit = 'piece';
    else if (/^packs?$/.test(raw)) unit = 'pack';
    else if (/^sets?$/.test(raw)) unit = 'set';
    else if (/^dozen$/.test(raw)) unit = 'dozen';
    else if (/^pairs?$/.test(raw)) unit = 'pair';
    else if (/^bottles?$/.test(raw)) unit = 'bottle';
    else if (/^box(?:es)?$/.test(raw)) unit = 'box';
    return `${value} ${unit}`;
  }

  return CATEGORY_UNIT[category] || '';
};

const detectPrice = (notes) => {
  const text = normalise(notes);
  const currency = text.match(/(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d+)?)/);
  if (currency) return Number(currency[1].replace(/,/g, '')) || 0;
  const priced = text.match(/\b(?:price|priced at|selling at)\s*(?:is\s*)?([\d,]{2,7})\b/);
  if (priced) return Number(priced[1].replace(/,/g, '')) || 0;
  const bare = text.match(
    /\b(?:for|at|only)\s*([\d,]{2,7})\b(?!\s*(?:g|kg|ml|l|pc|pcs|piece|pieces|pack|packs|set|sets|bottle|bottles|box|boxes)\b)/,
  );
  if (bare && Number(bare[1].replace(/,/g, '')) >= 10) {
    return Number(bare[1].replace(/,/g, '')) || 0;
  }
  return 0;
};

const detectBadge = (notes) => {
  const text = normalise(notes);
  if (/handmade|hand[- ]crafted|hand[- ]painted/.test(text)) return 'Handmade';
  if (/limited|few left|small batch/.test(text)) return 'Limited stock';
  if (/organic|natural/.test(text)) return 'Organic';
  if (/fresh/.test(text)) return 'Fresh stock';
  if (/bestseller|best seller|popular/.test(text)) return 'Bestseller';
  return '';
};

const detectEmoji = (notes) => {
  const match = String(notes).match(/\p{Extended_Pictographic}/u);
  return match ? match[0] : '';
};

const buildDescription = ({ name, category, material, colour, unit, tone, short }) => {
  const noun = CATEGORY_NOUN[category] || 'product';
  const descriptor =
    tone === 'premium' ? 'premium' : tone === 'budget' ? 'great-value' : 'carefully selected';
  const use = CATEGORY_USE[category] || 'for everyday use';
  const materialName = MATERIAL_LABEL[material] || material;
  const materialBit = materialName ? ` made with ${materialName}` : '';
  const colourBit = colour ? ` in ${colour}` : '';
  const lead = `${name} is a ${descriptor} ${noun}${materialBit}${colourBit}, ideal ${use}.`;
  const close = CATEGORY_LINE[category] || 'Stocked with care by Shop Shravasti.';
  const unitLine = unit ? ` Comes as ${unit}.` : '';

  if (short) return lead;
  return `${lead} ${close}${unitLine}`;
};

const followUpTone = (message) => {
  const text = normalise(message);
  if (/premium|luxury|high[- ]end|expensive|rich/.test(text)) return 'premium';
  if (/budget|cheap|affordable|value|low price/.test(text)) return 'budget';
  return '';
};

/**
 * Build a listing draft from the seller's notes.
 *
 * @param {string} message       What the seller typed.
 * @param {object} options
 * @param {Array}  options.categories  Current storefront categories.
 * @param {string} options.fallbackCategory  Category currently selected in the form.
 * @param {object} options.previous  The last draft, so follow-ups keep its fields.
 * @param {string} options.previousNotes  Notes that produced the last draft.
 */
export function draftListing(message, options = {}) {
  const raw = String(message || '').trim();
  if (!raw) throw new Error('Type a few words about the product first.');

  const categories = options.categories || [];
  const previous = options.previous || null;
  const previousNotes = options.previousNotes || '';
  const text = normalise(raw);

  const isFollowUp =
    Boolean(previous) &&
    (raw.length < 28 ||
      /^(make it|shorter|longer|more|less|premium|budget|cheaper|another|rewrite|try again|change|use|add|remove)/.test(
        text,
      ));

  const notes = isFollowUp && previousNotes ? previousNotes : raw;
  const tone = followUpTone(raw) || (isFollowUp ? previous?.tone : '') || '';
  const short = /short|brief|concise|one line|one sentence/.test(text) ? true : Boolean(previous?.short);
  const long = /long|detail|more words|paragraph/.test(text);
  const category = isFollowUp
    ? previous?.category || detectCategory(notes, categories, options.fallbackCategory)
    : detectCategory(notes, categories, options.fallbackCategory);

  const name = cleanName(notes);
  const material = detectMaterial(notes);
  const colour = detectColour(notes);
  const unit = detectUnit(notes, category);
  const price = detectPrice(notes);
  const badge = detectBadge(notes);
  const emoji = detectEmoji(notes) || CATEGORY_EMOJI[category] || '🛍️';
  const description = buildDescription({
    name,
    category,
    material,
    colour,
    unit,
    tone,
    short: short && !long,
  });
  const categoryName =
    categories.find((item) => item.id === category)?.name || 'the store';
  const photoQuery = [material, colour, name]
    .filter(Boolean)
    .join(' ')
    .replace(/\b(new|shop|shravasti|product)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const bits = [];
  if (unit) bits.push(unit);
  if (colour) bits.push(`${colour} finish`);
  if (price) bits.push(`₹${price}`);
  const detail = bits.length ? ` I filled in ${bits.join(', ')}.` : '';

  const opener = isFollowUp
    ? tone === 'premium'
      ? 'Here is a more premium version.'
      : tone === 'budget'
        ? 'Here is a more affordable version.'
        : short
          ? 'Here is a shorter version.'
          : long
            ? 'Here is a fuller version.'
            : 'Here is another version.'
    : `I’ve drafted “${name}” for ${categoryName}.`;

  return {
    reply: `${opener}${isFollowUp ? '' : detail} Tap “Use this draft” to fill the form, or ask me to make it shorter, more premium or more affordable.`,
    notes,
    category,
    tone,
    short: short && !long,
    photoQuery,
    suggestions: {
      name,
      category,
      colour,
      unit,
      price: price || '',
      description,
      badge,
      emoji,
    },
  };
}

export const assistantGreeting =
  'Tell me what you want to sell — for example “hand-painted wooden Buddha wall hanging, about ₹499”. I’ll draft the name, description and details, then help you find a photo.';
