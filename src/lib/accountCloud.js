/**
 * Cloud account sync and one-time password resets.
 *
 * Accounts live in localStorage for fast checkout, and are mirrored to
 * Firestore `accounts` so a customer can sign in on another device and recover
 * a forgotten password with a one-time code sent to their registered email or
 * mobile number.
 */
import { deleteDocument, getDocument, setDocument, updateDocument } from './firestoreRest';
import { makeId, normalizeIdentifier } from './format';

const encoder = new TextEncoder();

export async function sha256(text) {
  const buffer = await crypto.subtle.digest('SHA-256', encoder.encode(String(text)));
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

/** Stable document key; keeps phone numbers and email addresses out of doc IDs. */
export function accountDocKey(identifier) {
  const normalized = normalizeIdentifier(identifier);
  if (!normalized) return '';
  let hash = 2166136261;
  for (let i = 0; i < normalized.length; i += 1) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const hex = (hash >>> 0).toString(16).padStart(8, '0');
  const safe = normalized.replace(/[^a-z0-9]/g, '').slice(0, 24).toLowerCase();
  return `k_${safe}_${hex}`;
}

export async function getCloudAccount(identifier) {
  const key = accountDocKey(identifier);
  if (!key) return null;
  try {
    return await getDocument(`store/account_${key}`);
  } catch {
    return null;
  }
}

export async function putCloudAccount(account) {
  const key = accountDocKey(account?.identifier);
  if (!key) return null;
  const { passwordHash, salt, ...safe } = account;
  const record = {
    ...safe,
    identifier: normalizeIdentifier(account.identifier),
    passwordHash,
    salt,
    updatedAt: Date.now(),
  };
  await setDocument(`store/account_${key}`, record);
  return record;
}

const RESET_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

export async function createPasswordReset(identifier) {
  const key = accountDocKey(identifier);
  if (!key) throw new Error('Enter a valid mobile number or email address.');
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const codeHash = await sha256(`${key}::${code}`);
  const now = Date.now();
  const expiresAt = now + RESET_TTL_MS;
  await setDocument(`store/reset_${key}`, {
    key,
    codeHash,
    createdAt: now,
    expiresAt,
    attempts: 0,
  });
  return { code, expiresAt };
}

export async function verifyPasswordReset(identifier, code) {
  const key = accountDocKey(identifier);
  const cleanCode = String(code || '').replace(/\D/g, '');
  if (!key || cleanCode.length !== 6) {
    throw new Error('Enter the 6-digit recovery code.');
  }
  const record = await getDocument(`store/reset_${key}`);
  if (!record) {
    throw new Error('No recovery code found. Please request a new one.');
  }
  if (Number(record.expiresAt || 0) < Date.now()) {
    await deleteDocument(`store/reset_${key}`).catch(() => {});
    throw new Error('This recovery code has expired. Please request a new one.');
  }
  if (Number(record.attempts || 0) >= MAX_ATTEMPTS) {
    throw new Error('Too many incorrect attempts. Please request a new code.');
  }
  const hash = await sha256(`${key}::${cleanCode}`);
  if (hash !== record.codeHash) {
    await updateDocument(`store/reset_${key}`, {
      attempts: Number(record.attempts || 0) + 1,
    }).catch(() => {});
    throw new Error('Incorrect recovery code. Please try again.');
  }
  await deleteDocument(`store/reset_${key}`).catch(() => {});
  return true;
}

export function newRecoverySalt() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export { makeId };
