/**
 * Android app (Capacitor WebView) identity.
 * Newer APKs append `ShopShravastiApp/<versionName>/<versionCode>` to the
 * WebView user agent (see android/app MainActivity). Older APKs are still
 * detected as native Android WebViews so we can offer an update.
 * Fallback: patched APK may load with ?appv=<code> in the URL.
 */
export function getNativeAppInfo() {
  if (typeof navigator === 'undefined') return null;
  const ua = String(navigator.userAgent || '');
  const match = ua.match(/ShopShravastiApp\/([0-9A-Za-z._-]+)\/(\d+)/);
  if (match) {
    return {
      versionName: match[1],
      versionCode: Number(match[2]),
      isNativeApp: true,
      knownVersion: true,
    };
  }

  const isAndroid = /Android/i.test(ua);
  const isWebView = /\bwv\b|; wv\)|Version\/[\d.]+.*Chrome\/[\d.]+ Mobile/i.test(ua);
  const isCapacitor = Boolean(window.Capacitor?.isNativePlatform?.()) || /Capacitor/i.test(ua);
  if (isAndroid && (isWebView || isCapacitor)) {
    let versionCode = 1;
    let versionName = '1.0';
    try {
      const params = new URLSearchParams(window.location.search);
      const v = Number(params.get('appv'));
      if (Number.isFinite(v) && v > 0) {
        versionCode = v;
        versionName = params.get('appvn') || String(v);
      }
    } catch {}
    return {
      versionName,
      versionCode,
      isNativeApp: true,
      knownVersion: versionCode > 1,
    };
  }
  return null;
}

export function isNativeAndroidApp() {
  return Boolean(getNativeAppInfo());
}
