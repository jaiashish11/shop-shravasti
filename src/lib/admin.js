import { safeSessionGet, safeSessionSet, safeSessionRemove } from './storage';

export const ADMIN_USERNAME = 'admin';
const ADMIN_HASH = '72778914f4b33226ac3044376d11f1ca4a3a78002fefe250ad3298a4dfde1ff2';
const ADMIN_SESSION_KEY = 'admin_session_v1';
const ADMIN_SESSION_HOURS = 8;

const encoder = new TextEncoder();

async function sha256(text) {
  const buffer = await crypto.subtle.digest('SHA-256', encoder.encode(text));
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function adminLogin(username, password) {
  const hash = await sha256(`shravasti::${password || ''}`);
  const validUser = String(username || '').trim().toLowerCase() === ADMIN_USERNAME;
  if (!validUser || hash !== ADMIN_HASH) {
    throw new Error('Invalid admin username or password.');
  }
  const session = {
    username: ADMIN_USERNAME,
    issuedAt: Date.now(),
    expiresAt: Date.now() + ADMIN_SESSION_HOURS * 60 * 60 * 1000,
  };
  safeSessionSet(ADMIN_SESSION_KEY, JSON.stringify(session));
  return session;
}

export function isAdminAuthed() {
  try {
    const raw = safeSessionGet(ADMIN_SESSION_KEY);
    if (!raw) return false;
    const session = JSON.parse(raw);
    if (!session || Date.now() > session.expiresAt) {
      safeSessionRemove(ADMIN_SESSION_KEY);
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function adminLogout() {
  safeSessionRemove(ADMIN_SESSION_KEY);
}
