import {
  readJSON,
  writeJSON,
  removeKey,
} from './storage';
import {
  detectIdentifierType,
  makeId,
  normalizeIdentifier,
  normalizePhone,
  normalizeEmail,
} from './format';

const USERS_KEY = 'users_v1';
const SESSION_KEY = 'session_v1';
const SESSION_DAYS = 30;

const encoder = new TextEncoder();

async function sha256(text) {
  const data = encoder.encode(text);
  const buffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

function randomSalt(bytes = 16) {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function readUsers() {
  const users = readJSON(USERS_KEY, []);
  return Array.isArray(users) ? users : [];
}

function saveUsers(users) {
  writeJSON(USERS_KEY, users);
}

export function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, salt, ...safe } = user;
  return safe;
}

export async function signup({ name, identifier, password }) {
  const cleanName = String(name || '').trim();
  if (cleanName.length < 2) {
    throw new Error('Please enter your full name.');
  }
  const type = detectIdentifierType(identifier);
  if (!type) {
    throw new Error('Enter a valid 10-digit mobile number or email address.');
  }
  if (String(password || '').length < 6) {
    throw new Error('Password must be at least 6 characters long.');
  }

  const users = readUsers();
  const normalized = normalizeIdentifier(identifier);
  const exists = users.some(
    (u) => normalizeIdentifier(u.identifier) === normalized,
  );
  if (exists) {
    throw new Error(
      'An account already exists with this mobile number or email. Please log in instead.',
    );
  }

  const salt = randomSalt();
  const passwordHash = await sha256(`${salt}::${password}`);
  const user = {
    id: `u_${makeId('', 10).toLowerCase()}`,
    name: cleanName,
    identifier: normalized,
    identifierType: type,
    email: type === 'email' ? normalizeEmail(identifier) : '',
    phone: type === 'mobile' ? normalizePhone(identifier) : '',
    salt,
    passwordHash,
    addresses: [],
    createdAt: new Date().toISOString(),
  };

  saveUsers([...users, user]);
  startSession(user.id);
  return sanitizeUser(user);
}

export async function login({ identifier, password }) {
  const normalized = normalizeIdentifier(identifier);
  if (!normalized || !password) {
    throw new Error('Please enter your login details.');
  }
  const users = readUsers();
  const user = users.find(
    (u) => normalizeIdentifier(u.identifier) === normalized,
  );
  if (!user) {
    throw new Error('No account found with these details. Please sign up.');
  }
  const hash = await sha256(`${user.salt}::${password}`);
  if (hash !== user.passwordHash) {
    throw new Error('Incorrect password. Please try again.');
  }
  startSession(user.id);
  return sanitizeUser(user);
}

export function startSession(userId) {
  const payload = {
    userId,
    issuedAt: Date.now(),
    expiresAt: Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000,
  };
  writeJSON(SESSION_KEY, payload);
}

export function getSessionUser() {
  const session = readJSON(SESSION_KEY, null);
  if (!session || !session.userId) return null;
  if (session.expiresAt && Date.now() > session.expiresAt) {
    logout();
    return null;
  }
  const user = readUsers().find((u) => u.id === session.userId);
  return sanitizeUser(user);
}

export function logout() {
  removeKey(SESSION_KEY);
}

export function updateUser(userId, patch) {
  const users = readUsers();
  const index = users.findIndex((u) => u.id === userId);
  if (index === -1) throw new Error('Account not found.');
  const updated = {
    ...users[index],
    ...patch,
    id: users[index].id,
    identifier: users[index].identifier,
    passwordHash: users[index].passwordHash,
    salt: users[index].salt,
  };
  users[index] = updated;
  saveUsers(users);
  return sanitizeUser(updated);
}

export function addAddress(userId, address) {
  const users = readUsers();
  const index = users.findIndex((u) => u.id === userId);
  if (index === -1) throw new Error('Account not found.');
  const newAddress = {
    ...address,
    id: `addr_${makeId('', 8).toLowerCase()}`,
  };
  users[index] = {
    ...users[index],
    addresses: [...(users[index].addresses || []), newAddress],
  };
  saveUsers(users);
  return sanitizeUser(users[index]);
}

export function removeAddress(userId, addressId) {
  const users = readUsers();
  const index = users.findIndex((u) => u.id === userId);
  if (index === -1) throw new Error('Account not found.');
  users[index] = {
    ...users[index],
    addresses: (users[index].addresses || []).filter((a) => a.id !== addressId),
  };
  saveUsers(users);
  return sanitizeUser(users[index]);
}

export async function changePassword(userId, currentPassword, nextPassword) {
  const users = readUsers();
  const user = users.find((u) => u.id === userId);
  if (!user) throw new Error('Account not found.');
  const currentHash = await sha256(`${user.salt}::${currentPassword}`);
  if (currentHash !== user.passwordHash) {
    throw new Error('Your current password is incorrect.');
  }
  if (String(nextPassword || '').length < 6) {
    throw new Error('New password must be at least 6 characters long.');
  }
  const salt = randomSalt();
  const passwordHash = await sha256(`${salt}::${nextPassword}`);
  const updated = { ...user, salt, passwordHash };
  const nextUsers = users.map((u) => (u.id === userId ? updated : u));
  saveUsers(nextUsers);
  return sanitizeUser(updated);
}
