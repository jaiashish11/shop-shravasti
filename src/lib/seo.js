import { useEffect } from 'react';

export const SITE = 'https://shopshravasti.ikauna.in';
const DEFAULT_TITLE =
  'Shop Shravasti | Online Shopping, Grocery, Hotel & Real Estate in Shravasti, Ikauna';
const DEFAULT_DESC =
  'Shop Shravasti is your local online store for grocery, clothes, pooja items, souvenirs, hotel booking and real estate in Shravasti, Ikauna, Bhinga, Balrampur and Bahraich.';
const DEFAULT_IMAGE = `${SITE}/icons/icon-512.png`;
const DEFAULT_KEYWORDS =
  'Shop Shravasti, shopping Shravasti, shop near me Shravasti, shop near me Ikauna, shop near me Bhinga, shop near me Balrampur, shop near me Bahraich, grocery Shravasti, online shopping Shravasti, hotel booking Shravasti, real estate Shravasti, Katra Bazar Shravasti, Shravasti souvenirs, Ikauna shop';

function upsertMeta(selector, attrs) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    document.head.appendChild(el);
  }
  Object.entries(attrs).forEach(([key, value]) => el.setAttribute(key, value));
}

function upsertLink(selector, attrs) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('link');
    document.head.appendChild(el);
  }
  Object.entries(attrs).forEach(([key, value]) => el.setAttribute(key, value));
}

export function useSeo({
  title,
  description,
  keywords,
  path = '/',
  image = DEFAULT_IMAGE,
  noIndex = false,
} = {}) {
  useEffect(() => {
    const fullTitle = title ? `${title} | Shop Shravasti` : DEFAULT_TITLE;
    const desc = description || DEFAULT_DESC;
    const url = `${SITE}${path}`;
    const robots = noIndex
      ? 'noindex, nofollow'
      : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

    document.title = fullTitle;

    upsertMeta('meta[name="description"]', { name: 'description', content: desc });
    upsertMeta('meta[name="keywords"]', {
      name: 'keywords',
      content: keywords || DEFAULT_KEYWORDS,
    });
    upsertMeta('meta[name="robots"]', { name: 'robots', content: robots });
    upsertMeta('meta[name="googlebot"]', { name: 'googlebot', content: robots });
    upsertMeta('meta[property="og:type"]', { property: 'og:type', content: 'website' });
    upsertMeta('meta[property="og:locale"]', { property: 'og:locale', content: 'en_IN' });
    upsertMeta('meta[property="og:site_name"]', {
      property: 'og:site_name',
      content: 'Shop Shravasti',
    });
    upsertMeta('meta[property="og:title"]', { property: 'og:title', content: fullTitle });
    upsertMeta('meta[property="og:description"]', {
      property: 'og:description',
      content: desc,
    });
    upsertMeta('meta[property="og:url"]', { property: 'og:url', content: url });
    upsertMeta('meta[property="og:image"]', { property: 'og:image', content: image });
    upsertMeta('meta[name="twitter:card"]', {
      name: 'twitter:card',
      content: 'summary_large_image',
    });
    upsertMeta('meta[name="twitter:title"]', {
      name: 'twitter:title',
      content: fullTitle,
    });
    upsertMeta('meta[name="twitter:description"]', {
      name: 'twitter:description',
      content: desc,
    });
    upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: image });

    upsertLink('link[rel="canonical"]', { rel: 'canonical', href: url });
    upsertLink('link[rel="alternate"][hreflang="en-in"]', {
      rel: 'alternate',
      hreflang: 'en-in',
      href: url,
    });
    upsertLink('link[rel="alternate"][hreflang="x-default"]', {
      rel: 'alternate',
      hreflang: 'x-default',
      href: url,
    });
  }, [title, description, keywords, path, image, noIndex]);
}

const PRIVATE_PATHS = [
  /^\/cart/,
  /^\/checkout/,
  /^\/login/,
  /^\/signup/,
  /^\/account/,
  /^\/orders/,
  /^\/order-success/,
];

/** Keep accounts, carts and checkout out of search results. */
export function usePrivateSeo(pathname) {
  useEffect(() => {
    if (!PRIVATE_PATHS.some((pattern) => pattern.test(pathname))) return;
    upsertMeta('meta[name="robots"]', { name: 'robots', content: 'noindex, nofollow' });
    upsertMeta('meta[name="googlebot"]', { name: 'googlebot', content: 'noindex, nofollow' });
  }, [pathname]);
}

/**
 * Inject or replace a page-specific JSON-LD block so rich results stay in sync
 * with live catalogue data (price, availability, etc.).
 */
export function useJsonLd(data, id = 'page-schema') {
  useEffect(() => {
    let script = document.getElementById(id);
    if (!script) {
      script = document.createElement('script');
      script.id = id;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    if (data) script.textContent = JSON.stringify(data);
    else script.remove();
    return () => {
      const current = document.getElementById(id);
      if (current && current.textContent === JSON.stringify(data)) current.remove();
    };
  }, [data, id]);
}
