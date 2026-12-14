/**
 * Find real, openly licensed reference photos for the seller panel.
 *
 * Uses the public Wikimedia Commons API (no key, CORS enabled) and keeps the
 * author and licence with every result so the storefront can show a credit.
 * The chosen photo is downloaded and compressed in the browser, then stored
 * with the product just like a photo the seller uploaded.
 */
import { imageFileToDataUrl } from './image';

const API = 'https://commons.wikimedia.org/w/api.php';
const THUMB_WIDTH = 800;

const stripHtml = (value) => {
  const source = String(value || '');
  if (!source) return '';
  try {
    const doc = new DOMParser().parseFromString(source, 'text/html');
    return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
  } catch {
    return source.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }
};

/** Some Commons records repeat the author twice (text + span); tidy that up. */
const tidyCredit = (value) => {
  let text = stripHtml(value);
  const half = Math.floor(text.length / 2);
  if (half > 2 && text.slice(0, half) === text.slice(half)) text = text.slice(0, half);
  return text.replace(/\s+/g, ' ').trim();
};

const cleanTitle = (value) =>
  String(value || '')
    .replace(/^File:/i, '')
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export async function searchProductPhotos(query, limit = 8, retry = true) {
  const search = String(query || '').replace(/\s+/g, ' ').trim();
  if (!search) return [];

  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrsearch: `${search} filetype:bitmap`,
    gsrnamespace: '6',
    gsrlimit: String(Math.min(Math.max(limit, 1), 12)),
    prop: 'imageinfo',
    iiprop: 'url|mime|extmetadata',
    iiurlwidth: String(THUMB_WIDTH),
    format: 'json',
    origin: '*',
  });

  const response = await fetch(`${API}?${params.toString()}`);
  if (!response.ok) throw new Error('The photo library is busy. Try again in a moment.');

  const data = await response.json();
  const pages = Object.values(data?.query?.pages || {});
  const items = pages
    .sort((a, b) => (a.index || 0) - (b.index || 0))
    .map((page) => {
      const info = page.imageinfo?.[0];
      if (!info) return null;
      if (!/^image\/(jpeg|png|webp|gif)$/i.test(info.mime || '')) return null;
      const url = info.thumburl || info.url;
      if (!url) return null;
      const meta = info.extmetadata || {};
      const artist = tidyCredit(meta.Artist?.value || '');
      const license = tidyCredit(meta.LicenseShortName?.value || '');
      const credit = [artist, license].filter(Boolean).join(' · ') || 'Wikimedia Commons';
      return {
        id: String(page.pageid || url),
        title: cleanTitle(page.title),
        url,
        sourceUrl: info.descriptionurl || '',
        credit,
        license,
      };
    })
    .filter(Boolean);

  // Commons sometimes has no exact match. Retry once with the key words only.
  if (!items.length && retry && search.split(' ').length > 2) {
    return searchProductPhotos(search.split(' ').slice(-3).join(' '), limit, false);
  }

  return items;
}

/** Download a chosen photo and compress it into a data URL for Firestore. */
export async function photoToDataUrl(photo) {
  const source = photo?.url;
  if (!source) throw new Error('Choose a photo first.');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(source, { signal: controller.signal, mode: 'cors' });
    if (!response.ok) throw new Error('That photo could not be downloaded.');
    const blob = await response.blob();
    if (!blob.type.startsWith('image/')) throw new Error('That file is not an image.');
    const file = new File([blob], 'commons-photo.jpg', { type: blob.type });
    const result = await imageFileToDataUrl(file, { maxSize: 800, targetBytes: 110 * 1024 });
    return result;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('The photo took too long to download. Try another one.');
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
