/**
 * Shop Shravasti - Admin catalog -> GitHub sync (Google Apps Script Web App)
 *
 * What it does:
 * - Receives catalog changes from the admin panel (products/categories).
 * - Commits JSON snapshots to the GitHub repo using GitHub REST API.
 *
 * This keeps Git updated when admin makes changes from mobile. The live website
 * already updates instantly via Firestore/cloud; Git receives a committed snapshot.
 *
 * Deploy as Web App (Execute as: Me, Who has access: Anyone).
 * Store secrets in Script Properties (Project Settings > Script properties):
 *   GIT_SYNC_KEY   = same value as VITE_GIT_SYNC_KEY in website env
 *   GITHUB_TOKEN   = GitHub fine-grained PAT with Contents: Read/Write for the repo
 *   GITHUB_REPO    = jaiashish11/shop-shravasti   (or jaiashish11/jaiswalvastralaya)
 *   GITHUB_BRANCH  = main
 */

function prop_(name, fallback) {
  return String(PropertiesService.getScriptProperties().getProperty(name) || fallback || '').trim();
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return json_({ ok: true, service: 'Shop Shravasti Git sync' });
}

function doPost(e) {
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var key = prop_('GIT_SYNC_KEY');
    if (!key || body.key !== key) return json_({ ok: false, error: 'Unauthorized' });

    if (body.type !== 'catalog_sync') return json_({ ok: false, error: 'Unknown type' });

    var repo = prop_('GITHUB_REPO', 'jaiashish11/shop-shravasti');
    var branch = prop_('GITHUB_BRANCH', 'main');
    var token = prop_('GITHUB_TOKEN');
    if (!token) return json_({ ok: false, error: 'Missing GITHUB_TOKEN' });

    var reason = String(body.reason || 'admin catalog update').slice(0, 120);
    var updated = [];

    if (Array.isArray(body.products)) {
      var productsJson = JSON.stringify({
        updatedAt: body.at || new Date().toISOString(),
        reason: reason,
        count: body.products.length,
        products: body.products,
      }, null, 2) + '\n';
      putFile_(repo, branch, token, 'data-sync/products.json', productsJson,
        'chore(catalog): sync products snapshot (' + body.products.length + ') - ' + reason);
      updated.push('products.json');
    }

    if (Array.isArray(body.categories)) {
      var categoriesJson = JSON.stringify({
        updatedAt: body.at || new Date().toISOString(),
        reason: reason,
        count: body.categories.length,
        categories: body.categories,
      }, null, 2) + '\n';
      putFile_(repo, branch, token, 'data-sync/categories.json', categoriesJson,
        'chore(catalog): sync categories snapshot (' + body.categories.length + ') - ' + reason);
      updated.push('categories.json');
    }

    return json_({ ok: true, updated: updated, repo: repo, branch: branch });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function putFile_(repo, branch, token, path, content, message) {
  var api = 'https://api.github.com/repos/' + repo + '/contents/' + encodeURIComponent(path).replace(/%2F/g, '/');
  var headers = {
    Authorization: 'Bearer ' + token,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };

  // Get existing SHA (required for updates).
  var getRes = UrlFetchApp.fetch(api + '?ref=' + encodeURIComponent(branch), {
    method: 'get',
    headers: headers,
    muteHttpExceptions: true,
  });
  var sha = '';
  if (getRes.getResponseCode() === 200) {
    sha = JSON.parse(getRes.getContentText()).sha || '';
  }

  var payload = {
    message: message,
    content: Utilities.base64Encode(Utilities.newBlob(content, 'text/plain', path).getBytes()),
    branch: branch,
  };
  if (sha) payload.sha = sha;

  var putRes = UrlFetchApp.fetch(api, {
    method: 'put',
    headers: headers,
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  });
  var code = putRes.getResponseCode();
  if (code < 200 || code >= 300) {
    throw new Error('GitHub API ' + code + ': ' + putRes.getContentText().slice(0, 500));
  }
  return JSON.parse(putRes.getContentText());
}
