// Optional: post admin catalog changes to a Google Apps Script web app that
// commits them to GitHub (token stays in Script Properties, not in the browser).
// Configure VITE_GIT_SYNC_WEBAPP_URL and VITE_GIT_SYNC_KEY in .env / build env.

const WEBAPP_URL = String(import.meta.env.VITE_GIT_SYNC_WEBAPP_URL || '').trim();
const SHARED_KEY = String(import.meta.env.VITE_GIT_SYNC_KEY || '').trim();

export const gitSyncConfigured = () => Boolean(WEBAPP_URL && SHARED_KEY);

async function post(payload) {
  if (!gitSyncConfigured()) return { ok: false, skipped: true };
  const body = JSON.stringify({ ...payload, key: SHARED_KEY });
  const res = await fetch(WEBAPP_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body,
    redirect: 'follow',
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.ok) {
    const reason = data?.error || data?.reason || `HTTP ${res.status}`;
    throw new Error(reason);
  }
  return { ok: true, ...data };
}

export async function syncCatalogToGit({ categories, products, reason = 'admin update' }) {
  try {
    return await post({
      type: 'catalog_sync',
      reason,
      categories: Array.isArray(categories) ? categories : undefined,
      products: Array.isArray(products) ? products : undefined,
      at: new Date().toISOString(),
    });
  } catch (error) {
    // Never block the admin action; cloud/Firestore is the source of truth.
    console.warn('Git sync skipped:', error?.message || error);
    return { ok: false, error: error?.message || 'Git sync failed' };
  }
}
