const PREFIX = 'ss_';

export function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeJSON(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeKey(key) {
  try {
    localStorage.removeItem(PREFIX + key);
  } catch {
    /* no-op */
  }
}

export function safeSessionGet(key) {
  try {
    return sessionStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

export function safeSessionSet(key, value) {
  try {
    sessionStorage.setItem(PREFIX + key, value);
  } catch {
    /* no-op */
  }
}

export function safeSessionRemove(key) {
  try {
    sessionStorage.removeItem(PREFIX + key);
  } catch {
    /* no-op */
  }
}
