/**
 * Lightweight, on-device visual descriptors used by camera / photo product
 * search. The same math runs in Node when building `public/visual-index.json`
 * and in the browser (or Android WebView) when comparing a captured photo.
 *
 * Descriptor layout (84 bytes):
 *  - 0..31   : HSV colour histogram, 8 hue x 2 saturation x 2 value bins
 *  - 32..79  : 4x4 spatial grid of average RGB colours (16 cells x 3 bytes)
 *  - 80      : average edge / texture strength
 *  - 81      : horizontal vs vertical edge balance (128 = even)
 *  - 82      : average brightness
 *  - 83      : average saturation
 */

export const DESCRIPTOR_SIZE = 84;
const GRID = 4;

const clampByte = (value) => Math.max(0, Math.min(255, Math.round(value)));

function rgbToHsv(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  let h = 0;
  if (delta > 0) {
    if (max === rn) h = ((gn - bn) / delta) % 6;
    else if (max === gn) h = (bn - rn) / delta + 2;
    else h = (rn - gn) / delta + 4;
    h = (h * 60 + 360) % 360;
  }
  return {
    h: Math.min(7, Math.floor((h / 360) * 8)),
    s: max === 0 ? 0 : delta / max,
    v: max,
  };
}

/**
 * Compute an 84-byte visual descriptor from RGBA pixels.
 * Center-weighted and white-background aware so product shots and cluttered
 * camera frames produce comparable signatures.
 */
export function computeDescriptor(rgba, width, height) {
  const out = new Uint8Array(DESCRIPTOR_SIZE);
  if (!rgba || width < 2 || height < 2) return out;

  const histogram = new Float64Array(32);
  const gridSum = new Float64Array(GRID * GRID * 3);
  const gridWeight = new Float64Array(GRID * GRID);
  let histTotal = 0;
  let gradSum = 0;
  let gradH = 0;
  let gradV = 0;
  let brightSum = 0;
  let satSum = 0;
  let pixelCount = 0;

  const luma = (idx) =>
    (rgba[idx] * 0.299 + rgba[idx + 1] * 0.587 + rgba[idx + 2] * 0.114) / 255;

  for (let y = 0; y < height; y += 1) {
    const gy = Math.min(GRID - 1, Math.floor((y / height) * GRID));
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      const r = rgba[idx];
      const g = rgba[idx + 1];
      const b = rgba[idx + 2];
      const hsv = rgbToHsv(r, g, b);
      const cell = gy * GRID + Math.min(GRID - 1, Math.floor((x / width) * GRID));
      // Inner cells describe the main subject; edges are usually background.
      const inner = cell >= 5 && cell <= 10;
      const weight = inner ? 1 : 0.65;

      gridSum[cell * 3] += r * weight;
      gridSum[cell * 3 + 1] += g * weight;
      gridSum[cell * 3 + 2] += b * weight;
      gridWeight[cell] += weight;

      // Ignore near-white studio backgrounds unless the entire image is pale.
      const nearWhite = hsv.s < 0.09 && hsv.v > 0.88;
      if (!nearWhite) {
        const bin = hsv.h * 4 + (hsv.s >= 0.35 ? 2 : 0) + (hsv.v >= 0.55 ? 1 : 0);
        histogram[bin] += weight;
        histTotal += weight;
      }
      brightSum += hsv.v * 255;
      satSum += hsv.s * 255;
      pixelCount += 1;

      if (x + 1 < width && y + 1 < height) {
        const dx = Math.abs(luma(idx + 4) - luma(idx));
        const dy = Math.abs(luma(idx + width * 4) - luma(idx));
        gradH += dx;
        gradV += dy;
        gradSum += dx + dy;
      }
    }
  }

  for (let i = 0; i < 32; i += 1) {
    out[i] = histTotal > 0 ? clampByte((histogram[i] / histTotal) * 255) : 0;
  }
  for (let cell = 0; cell < GRID * GRID; cell += 1) {
    const w = gridWeight[cell] || 1;
    out[32 + cell * 3] = clampByte(gridSum[cell * 3] / w);
    out[32 + cell * 3 + 1] = clampByte(gridSum[cell * 3 + 1] / w);
    out[32 + cell * 3 + 2] = clampByte(gridSum[cell * 3 + 2] / w);
  }
  const gradPixels = Math.max(1, pixelCount);
  out[80] = clampByte((gradSum / gradPixels) * 255);
  out[81] = clampByte(128 + ((gradH - gradV) / gradPixels) * 255);
  out[82] = clampByte(brightSum / Math.max(1, pixelCount));
  out[83] = clampByte(satSum / Math.max(1, pixelCount));
  return out;
}

/** Compare two 84-byte descriptors; returns a score in [0, 1]. */
export function descriptorSimilarity(a, b) {
  if (!a || !b || a.length !== DESCRIPTOR_SIZE || b.length !== DESCRIPTOR_SIZE) return 0;

  let histogramMatch = 0;
  for (let i = 0; i < 32; i += 1) histogramMatch += Math.min(a[i], b[i]);
  histogramMatch /= 255;

  let gridDistance = 0;
  for (let cell = 0; cell < GRID * GRID; cell += 1) {
    const base = 32 + cell * 3;
    const weight = cell >= 5 && cell <= 10 ? 1 : 0.65;
    const dr = a[base] - b[base];
    const dg = a[base + 1] - b[base + 1];
    const db = a[base + 2] - b[base + 2];
    gridDistance += Math.sqrt(dr * dr + dg * dg + db * db) * weight;
  }
  const gridMatch = Math.max(0, 1 - gridDistance / (441.67 * 10.4));

  const textureMatch = Math.max(0, 1 - Math.abs(a[80] - b[80]) / 160);
  const toneMatch =
    Math.max(0, 1 - Math.abs(a[82] - b[82]) / 200) * 0.6 +
    Math.max(0, 1 - Math.abs(a[83] - b[83]) / 200) * 0.4;

  return (
    histogramMatch * 0.34 +
    gridMatch * 0.44 +
    textureMatch * 0.1 +
    toneMatch * 0.12
  );
}

/** Pure-JS base64 so the same helper works in Node and in WebViews. */
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function encodeDescriptor(bytes) {
  let result = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = bytes[i + 1];
    const b2 = bytes[i + 2];
    result += B64[b0 >> 2];
    result += B64[((b0 & 3) << 4) | ((b1 || 0) >> 4)];
    result += b1 === undefined ? '=' : B64[((b1 & 15) << 2) | ((b2 || 0) >> 6)];
    result += b2 === undefined ? '=' : B64[b2 & 63];
  }
  return result;
}

export function decodeDescriptor(text) {
  const clean = String(text || '').replace(/[^A-Za-z0-9+/]/g, '');
  const out = new Uint8Array(DESCRIPTOR_SIZE);
  let offset = 0;
  for (let i = 0; i < clean.length && offset < DESCRIPTOR_SIZE; i += 4) {
    const c0 = B64.indexOf(clean[i]);
    const c1 = B64.indexOf(clean[i + 1]);
    const c2 = B64.indexOf(clean[i + 2]);
    const c3 = B64.indexOf(clean[i + 3]);
    if (c0 < 0 || c1 < 0) break;
    out[offset++] = (c0 << 2) | (c1 >> 4);
    if (c2 >= 0 && offset < DESCRIPTOR_SIZE) out[offset++] = ((c1 & 15) << 4) | (c2 >> 2);
    if (c3 >= 0 && offset < DESCRIPTOR_SIZE) out[offset++] = ((c2 & 3) << 6) | c3;
  }
  return out;
}
