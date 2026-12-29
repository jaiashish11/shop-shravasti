import { applyCache, getStoreSettings } from './storeSettings';
import { updateDocument } from './firestoreRest';

/** Maximum number of offer / catalogue posters shown on the home page. */
export const MAX_HOME_BANNERS = 3;

export const DEFAULT_HOME_BANNERS = [
  {
    id: 'grocery',
    theme: 'green',
    eyebrow: 'FRESH EVERY DAY',
    title: 'Grocery & Daily Essentials',
    subtitle: 'Your local shelves, at your doorstep in 15 minutes',
    cta: 'Shop grocery',
    link: '/shop?category=grocery',
    image: '',
    enabled: true,
  },
  {
    id: 'fashion',
    theme: 'wine',
    eyebrow: 'KATRA BAZAR PICKS',
    title: 'Clothing & festive wear',
    subtitle: 'Everyday favourites and new arrivals at fair local prices',
    cta: 'Explore clothing',
    link: '/shop?category=clothing',
    image: '',
    enabled: true,
  },
  {
    id: 'souvenirs',
    theme: 'gold',
    eyebrow: 'SHRAVASTI SPECIAL',
    title: 'Souvenirs & pooja essentials',
    subtitle: 'Handpicked gifts and keepsakes from Jetavana',
    cta: 'See souvenirs',
    link: '/shop?category=souvenirs',
    image: '',
    enabled: true,
  },
];

const clean = (value, max = 180) => String(value ?? '').trim().slice(0, max);

export function sanitizeBanner(banner = {}, index = 0) {
  const fallback = DEFAULT_HOME_BANNERS[index] || DEFAULT_HOME_BANNERS[0];
  const image = typeof banner.image === 'string' &&
    (banner.image.startsWith('data:image/') || /^https?:\/\//i.test(banner.image))
    ? banner.image
    : '';
  const link = typeof banner.link === 'string' &&
    (banner.link.startsWith('/') || /^https?:\/\//i.test(banner.link))
    ? banner.link.trim().slice(0, 300)
    : '';
  return {
    id: clean(banner.id, 40) || fallback.id,
    theme: ['green', 'wine', 'gold'].includes(banner.theme) ? banner.theme : fallback.theme,
    eyebrow: clean(banner.eyebrow, 48) || fallback.eyebrow,
    title: clean(banner.title, 80) || fallback.title,
    subtitle: clean(banner.subtitle, 120) || fallback.subtitle,
    cta: clean(banner.cta, 40) || fallback.cta,
    link,
    image,
    enabled: banner.enabled !== false,
  };
}

/** Return up to three display-ready banners from settings (defaults when unset). */
export function getHomeBanners(settings = {}, deliveryEnabled = true) {
  const raw = Array.isArray(settings.homeBanners)
    ? settings.homeBanners
    : DEFAULT_HOME_BANNERS;
  return raw
    .slice(0, MAX_HOME_BANNERS)
    .map((banner, index) => {
      const merged = sanitizeBanner(banner, index);
      if (!deliveryEnabled && index === 0 && !banner?.image && merged.id === 'grocery') {
        merged.subtitle = 'Pick up from Jaiswal General Store, Katra Bazar';
      }
      return merged;
    })
    .filter((banner) => banner.enabled !== false);
}

/** Save the seller's banner posters to store/settings so web and app update together. */
export async function saveHomeBanners(banners) {
  if (!Array.isArray(banners)) throw new Error('Invalid banner list.');
  const slots = banners.slice(0, MAX_HOME_BANNERS).map((banner, index) =>
    sanitizeBanner(banner, index),
  );
  while (slots.length < MAX_HOME_BANNERS) {
    slots.push(sanitizeBanner(DEFAULT_HOME_BANNERS[slots.length], slots.length));
  }
  const totalImageBytes = slots.reduce((sum, slot) => sum + slot.image.length, 0);
  if (totalImageBytes > 1_200_000) {
    throw new Error('Banner images are too large. Use smaller photos or fewer images.');
  }
  await updateDocument('store/settings', { homeBanners: slots });
  applyCache({ homeBanners: slots });
  return getHomeBanners(getStoreSettings());
}
