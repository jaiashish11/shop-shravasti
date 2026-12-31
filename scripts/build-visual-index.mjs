/**
 * Build public/visual-index.json: compact visual descriptors for every seeded
 * product photo so camera / gallery visual search can rank the whole catalogue
 * on-device with no paid vision API.
 *
 * Thumbnails are fetched through wsrv.nl (CORS-enabled, resized to 64x64 JPEG)
 * and decoded with jpeg-js. Run with `npm run visual:index`.
 */
import { writeFile } from 'node:fs/promises';
import jpeg from 'jpeg-js';
import { seedProducts } from '../src/data/products.js';
import { computeDescriptor, encodeDescriptor } from '../src/lib/visualFeatures.js';

const SIZE = 64;
const CONCURRENCY = 24;
const proxyUrl = (src) =>
  `https://wsrv.nl/?url=${encodeURIComponent(src)}&w=${SIZE}&h=${SIZE}&fit=cover&bg=white&output=jpg&q=65`;

async function fetchDescriptor(product, attempt = 0) {
  const src = String(product.image || '').trim();
  if (!/^https?:\/\//i.test(src)) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(proxyUrl(src), { signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    const decoded = jpeg.decode(bytes, { useTArray: true });
    return encodeDescriptor(computeDescriptor(decoded.data, decoded.width, decoded.height));
  } catch (error) {
    if (attempt === 0) return fetchDescriptor(product, 1);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const unique = [];
const seen = new Set();
for (const product of seedProducts) {
  if (!product?.id || seen.has(product.id)) continue;
  if (!/^https?:\/\//i.test(String(product.image || ''))) continue;
  seen.add(product.id);
  unique.push(product);
}

console.log(`Indexing ${unique.length} product photos at ${SIZE}x${SIZE}...`);
const items = [];
let done = 0;
let cursor = 0;

async function worker() {
  while (cursor < unique.length) {
    const index = cursor++;
    const product = unique[index];
    const descriptor = await fetchDescriptor(product);
    done += 1;
    if (descriptor) items.push([product.id, descriptor]);
    if (done % 100 === 0 || done === unique.length) {
      console.log(`  ${done}/${unique.length} (${items.length} indexed)`);
    }
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, worker));
items.sort((a, b) => a[0].localeCompare(b[0]));

const payload = { version: 1, size: SIZE, count: items.length, items };
await writeFile('public/visual-index.json', JSON.stringify(payload));
console.log(`Wrote public/visual-index.json with ${items.length} descriptors`);
