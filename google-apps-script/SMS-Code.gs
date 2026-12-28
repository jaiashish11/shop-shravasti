/**
 * Shop Shravasti - SMS automation with MSG91 (Google Apps Script).
 *
 * Deploy this as a SEPARATE Web App from the shopshravasti@gmail.com account:
 * - Execute as: Me
 * - Who has access: Anyone
 *
 * Put the Web App URL in the website env as VITE_SMS_WEBAPP_URL.
 * The website key must be exactly: shopshravasti2026sms
 *
 * MSG91 credentials are stored in Apps Script > Project Settings > Script
 * properties, never in the website code:
 * - MSG91_AUTH_KEY
 * - MSG91_SENDER_ID
 * - MSG91_SIGNUP_TEMPLATE_ID
 * - MSG91_ORDER_TEMPLATE_ID
 * - MSG91_ROUTE (optional, default 4 = transactional)
 * - MSG91_COUNTRY (optional, default 91)
 */

var SMS_SHARED_KEY = 'shopshravasti2026sms';

function doPost(e) {
  try {
    var body = parseBody_(e);
    if (!body || body.key !== SMS_SHARED_KEY) {
      return json_({ ok: false, error: 'Unauthorized' });
    }

    var type = String(body.type || '').trim();
    if (type === 'signup_sms') return handleSignupSms_(body);
    if (type === 'order_sms') return handleOrderSms_(body);
    if (type === 'reset_sms' || type === 'password_reset_sms') return handleResetSms_(body);
    return json_({ ok: false, error: 'Unknown SMS type: ' + type });
  } catch (err) {
    return json_({ ok: false, error: String((err && err.message) || err) });
  }
}

function doGet() {
  return json_({ ok: true, service: 'Shop Shravasti SMS automation' });
}

function parseBody_(e) {
  if (!e || !e.postData || !e.postData.contents) return null;
  var text = e.postData.contents;
  try {
    return JSON.parse(text);
  } catch (err) {
    var params = e.parameter || {};
    if (params.payload) return JSON.parse(params.payload);
    return params;
  }
}

function property_(name, fallback) {
  var value = PropertiesService.getScriptProperties().getProperty(name) || '';
  if (!value && !fallback) throw new Error('Missing Script property: ' + name);
  return value || fallback;
}

function cleanMobile_(value) {
  var digits = String(value || '').replace(/\D/g, '');
  if (digits.length === 10) return '91' + digits;
  if (digits.length === 12 && digits.indexOf('91') === 0) return digits;
  if (digits.length > 10) return '91' + digits.slice(-10);
  return digits;
}

function sendMsg91_(templateId, mobile, message, label) {
  if (!/^\d{10,13}$/.test(mobile)) {
    return { ok: false, skipped: true, reason: 'Invalid mobile number' };
  }

  var authKey = property_('MSG91_AUTH_KEY', '');
  var sender = property_('MSG91_SENDER_ID', '');
  var route = property_('MSG91_ROUTE', '4');
  var country = property_('MSG91_COUNTRY', '91');

  var payload = {
    sender: sender,
    route: route,
    DLT_TE_ID: templateId,
    sms: [{ message: String(message || '').slice(0, 480), to: [mobile] }],
  };

  var response = UrlFetchApp.fetch('https://api.msg91.com/api/v2/sendsms', {
    method: 'post',
    contentType: 'application/json',
    headers: { authkey: authKey },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  });

  var code = response.getResponseCode();
  var text = response.getContentText();
  var data = {};
  try {
    data = JSON.parse(text);
  } catch (err) {
    /* keep the raw response below */
  }

  if (code < 200 || code >= 300 || String(data.type || '').toLowerCase() === 'error') {
    return {
      ok: false,
      error: data.message || text || 'MSG91 HTTP ' + code,
      code: code,
    };
  }

  return { ok: true, type: label, to: mobile, providerId: data.message || '' };
}

function handleSignupSms_(body) {
  var mobile = cleanMobile_(body.phone);
  var name = String(body.name || 'Customer').trim().slice(0, 40);
  var message =
    'Welcome to the Shop Shravasti family, ' +
    name +
    '! Your account is ready. Shop local: https://shop-shravasti.web.app';
  return sendMsg91_(property_('MSG91_SIGNUP_TEMPLATE_ID', ''), mobile, message, 'signup_sms');
}



function handleResetSms_(body) {
  var mobile = cleanMobile_(body.phone);
  var code = String(body.code || '').replace(/\D/g, '').slice(0, 6);
  var templateId = PropertiesService.getScriptProperties().getProperty('MSG91_RESET_TEMPLATE_ID') || property_('MSG91_SIGNUP_TEMPLATE_ID', '');
  var message = 'Shop Shravasti password recovery code is ' + code + '. It expires in 10 minutes.';
  return sendMsg91_(templateId, mobile, message, 'reset_sms');
}
function handleOrderSms_(body) {
  var mobile = cleanMobile_(body.phone);
  var orderId = String(body.orderId || '').trim().slice(0, 30);
  var items = String(body.items || '').trim().slice(0, 80);
  var total = String(body.total || '').trim().slice(0, 25);
  var trackUrl = String(body.trackUrl || '').trim().slice(0, 120);
  var message =
    'Shop Shravasti: Order ' +
    orderId +
    ' confirmed. ' +
    items +
    ' Total ' +
    total +
    '. Track: ' +
    trackUrl;
  return sendMsg91_(property_('MSG91_ORDER_TEMPLATE_ID', ''), mobile, message, 'order_sms');
}

function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

/** Run this manually in Apps Script after setting Script properties. */
function testSmsSetup() {
  var mobile = property_('MSG91_TEST_MOBILE', '');
  if (!mobile) {
    Logger.log('Set MSG91_TEST_MOBILE in Script properties first.');
    return;
  }
  var result = sendMsg91_(
    property_('MSG91_SIGNUP_TEMPLATE_ID', ''),
    cleanMobile_(mobile),
    'Welcome to the Shop Shravasti family, Test! Your account is ready. Shop local: https://shop-shravasti.web.app',
    'test',
  );
  Logger.log(JSON.stringify(result));
}
