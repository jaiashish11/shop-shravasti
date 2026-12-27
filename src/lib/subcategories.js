/** Helpers shared by the seller forms and the public storefront for sub categories. */

/** Return the live { id, name } for a product's sub category, if it still exists. */
export function resolveSubcategory(product, getCategory) {
  if (!product) return null;
  const subs = getCategory(product.category)?.subcategories || [];
  if (product.subcategoryId) {
    const match = subs.find((sub) => sub.id === product.subcategoryId);
    if (match) return match;
    // The sub category was deleted; do not advertise a stale link.
    return product.subcategory ? { id: '', name: product.subcategory } : null;
  }
  if (!product.subcategory) return null;
  const byName = subs.find(
    (sub) => sub.name.toLowerCase() === String(product.subcategory).toLowerCase(),
  );
  return byName || { id: '', name: product.subcategory };
}

/** Build the storefront filter URL for a sub category. */
export function subcategoryHref(categoryId, sub) {
  const key = sub?.id || sub?.name || '';
  return `/shop?category=${encodeURIComponent(categoryId)}&sub=${encodeURIComponent(key)}`;
}

/** Find the active sub category from the ?sub= query string. */
export function findSubcategory(subs, value) {
  const needle = String(value || '').trim().toLowerCase();
  if (!needle) return null;
  return (
    subs.find((sub) => sub.id.toLowerCase() === needle) ||
    subs.find((sub) => sub.name.toLowerCase() === needle) ||
    null
  );
}

/** Does this product belong to the given sub category? */
export function productMatchesSubcategory(product, sub, getCategory) {
  if (!sub) return true;
  const resolved = resolveSubcategory(product, getCategory);
  const linkedIds = Array.isArray(product?.subcategoryIds) ? product.subcategoryIds : [];
  const idMatch = Boolean(sub.id && (linkedIds.includes(sub.id) || resolved?.id === sub.id));
  const nameMatch = Boolean(
    resolved && resolved.name.toLowerCase() === sub.name.toLowerCase(),
  );
  return idMatch || nameMatch;
}
