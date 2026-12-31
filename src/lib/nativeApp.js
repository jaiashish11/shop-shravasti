import { readJSON, writeJSON } from './storage';

const NATIVE_VERSION_KEY = 'native_app_version';

/**
 * Android app (Capacitor WebView) identity.
 *
 * The installed APK version is signalled by:
 *  1. WebView UA marker `ShopShravastiApp/<versionName>/<versionCode>` (native builds), or
 *  2. `?appv=<code>&appvn=<name>` in the Capacitor server URL (patched APK).
 *
 * React Router navigation removes the query string, so the highest confirmed
 * version is persisted in localStorage and reused on later renders/reloads.
 * Old APKs without any marker are detected as native WebView v1 so they are
 * offered the update.
 */
export function getNativeAppInfo() {
  if (typeof navigator === 'undefined') return null;
  const ua = String(navigator.userAgent || '');
  const isAndroid = /Android/i.test(ua);
  const isWebView = /\bwv\b|; wv\)|Version\/[\d.]+.*Chrome\/[\d.]+ Mobile/i.test(ua);
  const isCapacitor = Boolean(window.Capacitor?.isNativePlatform?.()) || /Capacitor/i.test(ua);
  if (!isAndroid || !(isWebView || isCapacitor)) return null;

  let detected = null;
  const uaMatch = ua.match(/ShopShravastiApp\/([0-9A-Za-z._-]+)\/(\d+)/);
  if (uaMatch) {
    detected = { versionName: uaMatch[1], versionCode: Number(uaMatch[2]) };
  } else {
    try {
      const params = new URLSearchParams(window.location.search);
      const v = Number(params.get('appv'));
      if (Number.isFinite(v) && v > 0) {
        detected = { versionName: params.get('appvn') || String(v), versionCode: v };
      }
    } catch {
      /* ignore */
    }
  }

  const saved = readJSON(NATIVE_VERSION_KEY, null);
  const savedCode = Number(saved?.versionCode) || 0;
  const detectedCode = Number(detected?.versionCode) || 0;

  if (detectedCode > 0 && detectedCode >= savedCode) {
    writeJSON(NATIVE_VERSION_KEY, {
      versionName: detected.versionName,
      versionCode: detectedCode,
    });
    return { ...detected, isNativeApp: true, knownVersion: true };
  }
  if (savedCode > 0) {
    return {
      versionName: saved.versionName || String(savedCode),
      versionCode: savedCode,
      isNativeApp: true,
      knownVersion: true,
    };
  }

  return { versionName: '1.0', versionCode: 1, isNativeApp: true, knownVersion: false };
}

export function isNativeAndroidApp() {
  return Boolean(getNativeAppInfo());
}
