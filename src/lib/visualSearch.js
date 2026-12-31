import { safeSessionGet, safeSessionSet } from './storage';
import { computeDescriptor, decodeDescriptor, descriptorSimilarity } from './visualFeatures';

const INDEX_URL = '/visual-index.json';
const RESULTS_PREFIX = 'visual_results_';
const SIZE = 64;

let indexPromise = null;

export function loadVisualIndex() {
  if (!indexPromise) {
    indexPromise = fetch(`${INDEX_URL}?v=1`, { cache: 'no-cache' })
      .then((res) => {
        if (!res.ok) throw new Error('Visual index unavailable');
        return res.json();
      })
      .then((payload) => {
        const map = new Map();
        for (const [id, encoded] of payload?.items || []) {
          map.set(id, decodeDescriptor(encoded));
        }
        return map;
      })
      .catch((error) => {
        indexPromise = null;
        throw error;
      });
  }
  return indexPromise;
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not open that photo.'));
    image.src = src;
  });
}

/** Draw any supported camera/file/image source onto a 64x64 offscreen canvas. */
async function sourceToCanvas(source) {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Your browser cannot process images.');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, SIZE, SIZE);

  if (source instanceof HTMLCanvasElement || source instanceof HTMLVideoElement) {
    const w = source instanceof HTMLCanvasElement ? source.width : source.videoWidth;
    const h = source instanceof HTMLCanvasElement ? source.height : source.videoHeight;
    if (!w || !h) throw new Error('Camera frame is not ready yet.');
    // Center-crop to a square so products keep their proportions.
    const side = Math.min(w, h);
    ctx.drawImage(source, (w - side) / 2, (h - side) / 2, side, side, 0, 0, SIZE, SIZE);
    return canvas;
  }

  let imageSource = source;
  if (source instanceof Blob || source instanceof File) {
    imageSource = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Could not read that image.'));
      reader.readAsDataURL(source);
    });
  }
  const image = await loadImageElement(String(imageSource));
  const side = Math.min(image.naturalWidth || image.width, image.naturalHeight || image.height);
  if (!side) throw new Error('That photo is empty.');
  ctx.drawImage(
    image,
    ((image.naturalWidth || image.width) - side) / 2,
    ((image.naturalHeight || image.height) - side) / 2,
    side,
    side,
    0,
    0,
    SIZE,
    SIZE,
  );
  return canvas;
}

/** Optional on-device barcode/QR detection (Chrome Android / modern browsers). */
async function detectBarcode(canvas) {
  const Detector = window.BarcodeDetector;
  if (!Detector) return '';
  try {
    const detector = new Detector();
    const codes = await detector.detect(canvas);
    const value = codes?.map((code) => String(code.rawValue || '').trim()).find(Boolean);
    return value || '';
  } catch {
    return '';
  }
}

/**
 * Rank catalogue products against a camera frame or uploaded image.
 * Returns `{ matches, barcode, indexedCount }`.
 */
export async function searchByImage(source, products, options = {}) {
  const limit = options.limit || 16;
  const canvas = await sourceToCanvas(source);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const { data } = ctx.getImageData(0, 0, SIZE, SIZE);
  const query = computeDescriptor(data, SIZE, SIZE);
  const [index, barcode] = await Promise.all([loadVisualIndex(), detectBarcode(canvas)]);

  const needle = String(barcode || '').toLowerCase();
  const productById = new Map(products.map((product) => [product.id, product]));
  const scored = [];

  for (const [id, descriptor] of index.entries()) {
    const product = productById.get(id);
    if (!product) continue;
    let score = descriptorSimilarity(query, descriptor);
    if (needle) {
      const haystack = [product.name, product.brand, product.barcode, product.sku, product.subcategory]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (haystack.includes(needle)) score += 0.5;
    }
    scored.push({ product, score: Math.min(1, score) });
  }

  scored.sort((a, b) => b.score - a.score);
  return {
    matches: scored.slice(0, limit),
    barcode,
    indexedCount: index.size,
  };
}

export function saveVisualResults(ids, previewDataUrl = '') {
  const token = `v_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  safeSessionSet(
    `${RESULTS_PREFIX}${token}`,
    JSON.stringify({ ids: ids.slice(0, 60), preview: previewDataUrl.slice(0, 120000) }),
  );
  return token;
}

export function readVisualResults(token) {
  if (!token || !token.startsWith('v_')) return null;
  try {
    const raw = safeSessionGet(`${RESULTS_PREFIX}${token}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
