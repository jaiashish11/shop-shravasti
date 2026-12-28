import { seedCategories } from '../data/categories';
import { PICKUP_LOCATIONS } from '../data/store';

const grocerySeed = seedCategories.find((category) => category.id === 'grocery');
const GROCERY_SUB_IDS = new Set(
  (grocerySeed?.subcategories || []).map((sub) => String(sub.id).toLowerCase()),
);
const GROCERY_SUB_NAMES = new Set(
  (grocerySeed?.subcategories || []).map((sub) => String(sub.name).toLowerCase().trim()),
);

const isGroceryText = (value) => {
  const text = String(value || '').toLowerCase().trim();
  return (
    text === 'grocery' ||
    text.includes('grocery') ||
    text.includes('kirana') ||
    text.includes('किराना')
  );
};

/** Identify whether a cart/product line belongs to the Grocery section. */
export function isGroceryLine(line, categories = []) {
  const categoryId = String(line?.category || '').toLowerCase().trim();
  const subId = String(line?.subcategoryId || '').toLowerCase().trim();
  const subName = String(line?.subcategory || '').toLowerCase().trim();

  if (categoryId === 'grocery' || isGroceryText(categoryId)) return true;
  if (GROCERY_SUB_IDS.has(subId) || GROCERY_SUB_NAMES.has(subId)) return true;
  if (GROCERY_SUB_NAMES.has(subName)) return true;

  // Respect admin-renamed categories and custom subcategories under Grocery.
  const category = categories.find((item) => item.id === categoryId);
  if (category && isGroceryText(category.name)) return true;
  if (category && GROCERY_SUB_IDS.has(subId)) return true;
  if (category && GROCERY_SUB_NAMES.has(subName)) return true;
  return false;
}

/** True only when every item in the order comes from the Grocery section. */
export function isGroceryOrder(lines = [], categories = []) {
  return Array.isArray(lines) && lines.length > 0 && lines.every((line) => isGroceryLine(line, categories));
}

export function pickupLocationFor(lines = [], categories = []) {
  return isGroceryOrder(lines, categories)
    ? PICKUP_LOCATIONS.grocery
    : PICKUP_LOCATIONS.other;
}
