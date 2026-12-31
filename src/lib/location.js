import { store } from '../data/store';

const mapsLink = (lat, lng) => `https://www.google.com/maps?q=${lat},${lng}`;

const makeLocation = ({ lat, lng, accuracy, source, label = '' }) => {
  const latitude = Number(lat);
  const longitude = Number(lng);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  return {
    lat: Number(latitude.toFixed(7)),
    lng: Number(longitude.toFixed(7)),
    accuracy: accuracy ? Math.round(Number(accuracy)) : null,
    source,
    label,
    capturedAt: new Date().toISOString(),
    mapsUrl: mapsLink(latitude.toFixed(7), longitude.toFixed(7)),
  };
};

export const isNativeApp = () =>
  typeof window !== 'undefined' &&
  (Boolean(window.Capacitor?.isNativePlatform?.()) || /Capacitor/i.test(navigator.userAgent || ''));

export const isSecureContextForLocation = () =>
  typeof window === 'undefined' || window.isSecureContext || location.hostname === 'localhost';

/**
 * Popular Shravasti landmarks and area centres used when GPS is unavailable or
 * the customer prefers to tap a nearest place instead of sharing live GPS.
 */
export const MANUAL_LOCATIONS = [
  { label: 'Katra Bazar / Indian Bank', area: 'Katra', lat: 27.5069511, lng: 82.029893 },
  { label: 'Shravasti City / District Court', area: 'Shravasti City', lat: 27.5116, lng: 82.0298 },
  { label: 'Jetavana (Anathapindika Monastery)', area: 'Jetavana', lat: 27.4992, lng: 82.0376 },
  { label: 'Ikauna', area: 'Ikauna', lat: 27.5706, lng: 82.1893 },
  { label: 'Bhinga', area: 'Bhinga', lat: 27.7167, lng: 82.2500 },
  { label: 'Jamunaha', area: 'Jamunaha', lat: 27.5639, lng: 82.0947 },
];

export const manualLocationByLabel = (label) => {
  const found = MANUAL_LOCATIONS.find((item) => item.label === label);
  return found ? makeLocation({ ...found, accuracy: 150, source: 'manual', label: found.label }) : null;
};

export function manualLocationFromCoords(lat, lng, label = 'Manual coordinates') {
  return makeLocation({ lat, lng, accuracy: 50, source: 'manual', label });
}

export function areaLocation(area) {
  const found =
    MANUAL_LOCATIONS.find((item) => item.area === area) ||
    MANUAL_LOCATIONS.find((item) => item.area === store.areas[0]) ||
    MANUAL_LOCATIONS[0];
  return makeLocation({ ...found, accuracy: 500, source: 'manual', label: found.area });
}

function positionToLocation(pos) {
  return makeLocation({
    lat: pos?.coords?.latitude,
    lng: pos?.coords?.longitude,
    accuracy: pos?.coords?.accuracy,
    source: 'gps',
    label: 'Live GPS',
  });
}

/**
 * Ask the browser / Android WebView for the customer's exact GPS location.
 * Retries once with network-assisted positioning when high accuracy times out
 * indoors (common in shops and tall buildings).
 */
export function getPreciseLocation() {
  return new Promise((resolve, reject) => {
    if (!isSecureContextForLocation()) {
      reject({
        code: 'INSECURE',
        message: 'Location needs a secure (HTTPS) connection. Please open the app or the HTTPS website.',
      });
      return;
    }
    if (!('geolocation' in navigator)) {
      reject({ code: 'UNSUPPORTED', message: 'This browser does not support location sharing.' });
      return;
    }

    // Android WebView can time out on a first high-accuracy GPS request indoors.
    // Try fresh high accuracy, then network-assisted, then a recent cached fix.
    const attempts = [
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 10000 },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    ];
    let attempt = 0;

    const runAttempt = () => {
      try {
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve(positionToLocation(pos)),
          (err) => {
            // Permission denied or unsupported: no point retrying.
            if (err?.code === 1 || attempt >= attempts.length - 1) {
              reject({ code: err?.code, nativeError: err });
              return;
            }
            attempt += 1;
            runAttempt();
          },
          attempts[attempt],
        );
      } catch (err) {
        reject({ code: 'ERROR', nativeError: err });
      }
    };

    runAttempt();
  });
}

/** Network/IP-based approximate coordinates — works even when GPS permission is denied. */
export async function getApproximateLocationByIp() {
  const endpoints = [
    'https://ipwho.is/',
    'https://ipapi.co/json/',
  ];
  for (const url of endpoints) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
      clearTimeout(timer);
      if (!res.ok) continue;
      const data = await res.json();
      const lat = data?.latitude ?? data?.lat;
      const lng = data?.longitude ?? data?.lon;
      const loc = makeLocation({
        lat,
        lng,
        accuracy: 5000,
        source: 'network',
        label: [data?.city || data?.region, data?.region_code ? `(${data.region_code})` : '']
          .filter(Boolean)
          .join(' ') || 'Network location',
      });
      if (loc) return loc;
    } catch {
      /* try the next provider */
    }
  }
  return null;
}

export function formatLocationError(error) {
  if (isNativeApp()) {
    if (error?.code === 1 || error?.code === 'PERMISSION_DENIED') {
      return 'Android blocked location access. Open Phone Settings → Apps → Shop Shravasti → Permissions → Location → Allow, then tap “Use my exact location” again. You can also pick a nearby landmark below.';
    }
    return 'Could not get GPS in the app. Turn on phone Location (GPS) and try again, or pick a nearby landmark below.';
  }
  if (error?.code === 1 || error?.code === 'PERMISSION_DENIED') {
    return 'Your browser blocked location. Tap the lock/site-info icon → Site settings → Location → Allow, then try again. You can also use network location or pick a nearby landmark below.';
  }
  if (error?.code === 3 || error?.code === 'TIMEOUT') {
    return 'GPS took too long. Step near a window or open area, or choose a nearby landmark below.';
  }
  if (error?.code === 'INSECURE') return error.message;
  return 'Location is unavailable on this device. Use network location or pick a nearby landmark below.';
}

export const locationSourceLabel = (location) => {
  if (!location) return 'Not shared';
  if (location.source === 'gps') return 'Live GPS (exact)';
  if (location.source === 'network') return 'Approximate network location';
  if (location.source === 'manual') return `Manual pin · ${location.label || 'Customer selected'}`;
  return 'Location shared';
};
