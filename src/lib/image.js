/**
 * Turn a local image file into a compact data URL that can be stored in the
 * browser catalogue without blowing the ~5 MB localStorage budget.
 *
 * The image is drawn to a canvas, scaled down to fit inside `maxSize` and
 * re-encoded as JPEG. Transparent PNGs keep a white background so they do not
 * turn black on the dark storefront.
 */

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
const MAX_SOURCE_BYTES = 15 * 1024 * 1024;

const readAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read that image. Please try again.'));
    reader.readAsDataURL(file);
  });

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('That image could not be opened.'));
    image.src = src;
  });

const encodeCanvas = (canvas, quality, format = 'image/jpeg') => {
  const dataUrl = canvas.toDataURL(format, quality);
  // Rough byte size of the base64 payload.
  const base64 = dataUrl.split(',')[1] || '';
  return { dataUrl, bytes: Math.ceil((base64.length * 3) / 4) };
};

export async function imageFileToDataUrl(file, options = {}) {
  if (!file) throw new Error('Choose an image first.');
  if (!ACCEPTED_TYPES.includes(file.type)) {
    throw new Error('Please choose a JPG, PNG, WebP or GIF image.');
  }
  if (file.size > MAX_SOURCE_BYTES) {
    throw new Error('That image is larger than 15 MB. Please choose a smaller file.');
  }

  const maxSize = options.maxSize || 1000;
  const targetBytes = options.targetBytes || 140 * 1024;
  const format = options.format === 'image/png' ? 'image/png' : 'image/jpeg';

  const source = await readAsDataUrl(file);
  let image;
  try {
    image = await loadImage(source);
  } catch {
    // SVG and a few exotic formats cannot always be drawn to canvas.
    return { dataUrl: source, bytes: file.size, width: 0, height: 0 };
  }

  const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);

  let quality = 0.82;
  let encoded = encodeCanvas(canvas, quality, format);
  if (format === 'image/jpeg') {
    while (encoded.bytes > targetBytes && quality > 0.42) {
      quality -= 0.08;
      encoded = encodeCanvas(canvas, quality, format);
    }

    // If even a small image is huge (rare), fall back to a tighter dimension.
    if (encoded.bytes > targetBytes * 2 && maxSize > 700) {
      const smaller = document.createElement('canvas');
      const shrink = 700 / Math.max(width, height);
      smaller.width = Math.max(1, Math.round(width * shrink));
      smaller.height = Math.max(1, Math.round(height * shrink));
      const smallContext = smaller.getContext('2d');
      smallContext.fillStyle = '#ffffff';
      smallContext.fillRect(0, 0, smaller.width, smaller.height);
      smallContext.drawImage(canvas, 0, 0, smaller.width, smaller.height);
      encoded = encodeCanvas(smaller, 0.7, format);
      return { ...encoded, width: smaller.width, height: smaller.height };
    }
  }

  return { ...encoded, width, height };
}

export function formatDataSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
