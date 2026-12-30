import { store } from '../data/store';
import { getDocument, updateDocument } from './firestoreRest';
import { readJSON, writeJSON } from './storage';

const SETTINGS_PATH = 'store/settings';
const CACHE_KEY = 'store_settings_v1';

const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/i;
const UPI_ID_RE = /^[A-Za-z0-9._-]{2,}@[A-Za-z0-9][A-Za-z0-9.-]{1,}$/;
const UPI_QR_RE = /^(data:image\/[A-Za-z0-9.+-]+;base64,|\/|https?:\/\/)/;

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
  // Home delivery and prepaid UPI are enabled unless the seller switches them off.
  if (typeof settings.deliveryEnabled !== 'boolean') settings.deliveryEnabled = true;
  if (typeof settings.prepaidUpiEnabled !== 'boolean') settings.prepaidUpiEnabled = true;
  if (!settings.upiId) settings.upiId = store.upiId;
  if (!settings.upiQr) settings.upiQr = store.upiQr;
  return settings;
}

export const getStoreGstin = () => String(loadCache().gstin || '').trim().toUpperCase();
export const isHomeDeliveryEnabled = () => getStoreSettings().deliveryEnabled !== false;
export const getStoreUpiId = () => String(loadCache().upiId || store.upiId).trim();
export const getStoreUpiQr = () => String(loadCache().upiQr || store.upiQr).trim();
export const isPrepaidUpiEnabled = () => getStoreSettings().prepaidUpiEnabled !== false;

export const isValidGstin = (value) => GSTIN_RE.test(String(value || '').trim().toUpperCase());
export const isValidUpiId = (value) => UPI_ID_RE.test(String(value || '').trim());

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

/** Turn prepaid UPI on/off site-wide; when off, checkout shows cash-on-delivery only. */
export async function savePrepaidUpiEnabled(enabled) {
  const prepaidUpiEnabled = Boolean(enabled);
  await updateDocument(SETTINGS_PATH, { prepaidUpiEnabled });
  applyCache({ prepaidUpiEnabled });
  return prepaidUpiEnabled;
}

/** Save the seller's beneficiary UPI ID and UPI scanner image from the admin panel. */
export async function saveUpiDetails({ upiId, upiQr }) {
  const cleanId = String(upiId || '').trim();
  if (!isValidUpiId(cleanId)) {
    throw new Error('Enter a valid UPI ID (for example 8874477016@indianbank).');
  }
  const cleanQr = String(upiQr || '').trim() || store.upiQr;
  if (!UPI_QR_RE.test(cleanQr)) {
    throw new Error('Upload a UPI QR image or paste a valid image link.');
  }
  if (cleanQr.length > 600 * 1024) {
    throw new Error('The UPI QR image is too large. Please upload a smaller image.');
  }
  const patch = { upiId: cleanId, upiQr: cleanQr };
  await updateDocument(SETTINGS_PATH, patch);
  applyCache(patch);
  return patch;
}

loadStoreSettings();
