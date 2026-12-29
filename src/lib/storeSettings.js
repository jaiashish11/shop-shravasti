import { getDocument, updateDocument } from './firestoreRest';
import { readJSON, writeJSON } from './storage';

const SETTINGS_PATH = 'store/settings';
const CACHE_KEY = 'store_settings_v1';

const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/i;

let cache = null;
const listeners = new Set();

function loadCache() {
  if (cache) return cache;
  const saved = readJSON(CACHE_KEY, null);
  cache = saved && typeof saved === 'object' ? saved : {};
  return cache;
}

export function applyCache(patch) {
  cache = { ...loadCache(), ...patch };
  writeJSON(CACHE_KEY, cache);
  const snapshot = getStoreSettings();
  for (const listener of listeners) {
    try {
      listener(snapshot);
    } catch {
      /* keep other listeners alive */
    }
  }
  return snapshot;
}

export function subscribeStoreSettings(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getStoreSettings() {
  const settings = { ...loadCache() };
  // Home delivery is enabled unless the seller explicitly switches it off.
  if (typeof settings.deliveryEnabled !== 'boolean') settings.deliveryEnabled = true;
  return settings;
}

export const getStoreGstin = () => String(loadCache().gstin || '').trim().toUpperCase();
export const isHomeDeliveryEnabled = () => getStoreSettings().deliveryEnabled !== false;

export const isValidGstin = (value) => GSTIN_RE.test(String(value || '').trim().toUpperCase());

/** Load GSTIN, home-delivery switch and other store settings from Firestore; safe offline. */
export async function loadStoreSettings() {
  try {
    const doc = await getDocument(SETTINGS_PATH);
    if (doc && typeof doc === 'object') {
      applyCache(doc);
    }
  } catch {
    /* offline or not configured: use cached settings */
  }
  return getStoreSettings();
}

/** Save the registered GSTIN from the admin dashboard (stored under store/*). */
export async function saveStoreGstin(value) {
  const gstin = String(value || '').trim().toUpperCase();
  if (gstin && !isValidGstin(gstin)) {
    throw new Error('Enter a valid 15-character GSTIN (e.g. 09ABCDE1234F1Z5).');
  }
  await updateDocument(SETTINGS_PATH, { gstin });
  applyCache({ gstin });
  return gstin;
}

/** Turn home delivery on/off for the entire website from the seller panel. */
export async function saveHomeDeliveryEnabled(enabled) {
  const deliveryEnabled = Boolean(enabled);
  await updateDocument(SETTINGS_PATH, { deliveryEnabled });
  applyCache({ deliveryEnabled });
  return deliveryEnabled;
}

loadStoreSettings();
