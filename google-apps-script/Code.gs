/**
 * Shop Shravasti - Google-only email automation (Gmail + Apps Script)
 *
 * Deploy as a Web App from the shopshravasti@gmail.com Google account:
 * - Execute as: Me (shopshravasti@gmail.com)
 * - Who has access: Anyone
 *
 * Then put the Web App URL in the website env as VITE_GMAIL_WEBAPP_URL.
 * Set SHARED_KEY below to the same value as VITE_GMAIL_AUTOMATION_KEY.
 *
 * This uses GmailApp (Google Gmail service) only. No third-party mail service.
 */

var SHARED_KEY = 'https://script.google.com/macros/s/AKfycbw_bSRcWqN8IsUGjvVkkktxYSH27KGs5BDUo9vkJMbuzOa28xaCZ_o8g9WpUuJlWGEi/exec';
var STORE_NAME = 'Shop Shravasti';
var STORE_EMAIL = 'shopshravasti@gmail.com';
var STORE_PHONE = '+91 78956 78378';
var STORE_ADDRESS = 'Jaiswal Vastralaya, Jaiswal General Store, Katra Bazar, Shravasti 271805, Uttar Pradesh, India';
var STORE_URL = 'https://shop-shravasti.web.app';
var LOG_SHEET_NAME = 'EmailLog';

function doPost(e) {
  try {
    var body = parseBody_(e);
    if (!body || body.key !== SHARED_KEY) {
      return json_({ ok: false, error: 'Unauthorized' });
    }

    var type = String(body.type || '').trim();
    if (type === 'signup_confirmation') {
      return json_(handleSignup_(body));
    }
    if (type === 'order_confirmation') {
      return json_(handleOrder_(body));
    }
    if (type === 'password_reset') {
      return json_(handlePasswordReset_(body));
    }

    return json_({ ok: false, error: 'Unknown type: ' + type });
  } catch (err) {
    log_('error', '', '', String(err && err.stack || err));
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, service: 'Shop Shravasti Gmail automation' }))
    .setMimeType(ContentService.MimeType.JSON);
}

function parseBody_(e) {
  if (!e || !e.postData || !e.postData.contents) return null;
  var text = e.postData.contents;
  try {
    return JSON.parse(text);
  } catch (err) {
    // Support form-encoded fallback
    var params = e.parameter || {};
    if (params.payload) return JSON.parse(params.payload);
    return params;
  }
}

function handleSignup_(body) {
  var to = cleanEmail_(body.to);
  if (!to) return { ok: false, skipped: true, reason: 'No recipient email' };

  var name = esc_(body.name || 'Customer');
  var identifier = esc_(body.identifier || to);
  var subject = 'Welcome to the ' + STORE_NAME + ' family - your account is ready';
  var preheader = 'Your Shop Shravasti account has been created successfully.';
  var html = layout_(
    preheader,
    '\
      <h1 style="margin:0 0 12px;font-size:28px;line-height:1.2;color:#1f2937;">Welcome to the ' + esc_(STORE_NAME) + ' family, ' + name + '!</h1>\
      <p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:#4b5563;">Your account has been created successfully. You can now shop local essentials, place orders, and track deliveries from ' + esc_(STORE_NAME) + '.</p>\
      <div style="background:#f8faf7;border:1px solid #dbe7d8;border-radius:14px;padding:18px 20px;margin:22px 0;">\
        <p style="margin:0 0 8px;font-size:13px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:#6b7a67;">Account details</p>\
        <p style="margin:0 0 6px;font-size:15px;color:#374151;"><strong>Name:</strong> ' + name + '</p>\
        <p style="margin:0;font-size:15px;color:#374151;"><strong>Login ID:</strong> ' + identifier + '</p>\
      </div>\
      <p style="margin:0 0 22px;font-size:15px;line-height:1.7;color:#4b5563;">When you are ready, explore the store and place your first order.</p>\
      ' + button_('Shop now', STORE_URL + '/shop') + '\
      <p style="margin:22px 0 0;font-size:14px;line-height:1.7;color:#6b7280;">If you did not create this account, please reply to this email and we will help you.</p>\
    '
  );

  GmailApp.sendEmail(to, subject, plainSignup_(body), {
    name: STORE_NAME,
    replyTo: STORE_EMAIL,
    htmlBody: html,
  });
  log_('signup_confirmation', to, body.identifier || '', 'sent');
  return { ok: true, sent: true, to: to };
}



function handlePasswordReset_(body) {
  var to = cleanEmail_(body.to);
  if (!to) return { ok: false, skipped: true, reason: 'No recipient email' };
  var name = esc_(body.name || 'Customer');
  var code = esc_(body.code || (body.text || '').match(/\b(\d{6})\b/) && (body.text || '').match(/\b(\d{6})\b/)[1] || '');
  // If the website sent a prebuilt subject/html/text (generic post), just forward it.
  var subject = String(body.subject || (STORE_NAME + ' password recovery code'));
  var html = String(body.html || '') || layout_('Password recovery code',
    '<h1 style="margin:0 0 12px;font-size:28px;line-height:1.2;color:#1f2937;">Password recovery</h1>' +
    '<p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:#4b5563;">Hi ' + name + ', use this code to reset your password.</p>' +
    '<div style="background:#fbf8f1;border:1px solid #eadfbe;border-radius:14px;padding:22px 20px;margin:22px 0;text-align:center;">' +
      '<p style="margin:0 0 8px;font-size:13px;font-weight:700;color:#7a5a1a;">Recovery code</p>' +
      '<p style="margin:0;font-size:34px;letter-spacing:8px;font-weight:800;color:#1f2937;">' + code + '</p>' +
      '<p style="margin:10px 0 0;font-size:13px;color:#6b7280;">This code expires in 10 minutes.</p>' +
    '</div>');
  var plain = String(body.text || ('Your ' + STORE_NAME + ' password recovery code is: ' + (body.code || '') + '. It expires in 10 minutes.'));
  GmailApp.sendEmail(to, subject, plain, { name: STORE_NAME, replyTo: STORE_EMAIL, htmlBody: html });
  log_('password_reset', to, '', 'sent');
  return { ok: true, sent: true, to: to };
}
function handleOrder_(body) {
  var to = cleanEmail_(body.to);
  if (!to) return { ok: false, skipped: true, reason: 'No recipient email' };

  var order = body.order || {};
  var orderId = esc_(order.id || body.orderId || '');
  var customerName = esc_(order.customerName || body.name || 'Customer');
  var total = esc_(order.total || '');
  var gstTotal = esc_(order.gstTotal || '');
  var payment = esc_(order.payment || '');
  var address = esc_(order.address || '');
  var location = esc_(order.location || '');
  var fulfillment = esc_(order.fulfillment || '');
  var pickupStore = esc_(order.pickupStore || '');
  var trackUrl = String(order.trackUrl || (STORE_URL + '/track?order=' + encodeURIComponent(order.id || '')));
  var placedAt = esc_(order.placedAt || '');
  var items = Array.isArray(order.items) ? order.items : [];

  var rows = items.map(function(item) {
    return '<tr>' +
      '<td style="padding:10px 0;border-bottom:1px solid #ecefe9;font-size:14px;color:#374151;">' + esc_(item.name || '') + (item.size ? ' <span style="color:#6b7280;">(' + esc_(item.size) + ')</span>' : '') + '</td>' +
      '<td style="padding:10px 0;border-bottom:1px solid #ecefe9;font-size:14px;color:#374151;text-align:center;">' + esc_(String(item.qty || 1)) + '</td>' +
      '<td style="padding:10px 0;border-bottom:1px solid #ecefe9;font-size:14px;color:#374151;text-align:right;">' + esc_(item.lineTotal || '') + '</td>' +
    '</tr>';
  }).join('');

  var subject = 'Order confirmed ' + (order.id || '') + ' - ' + STORE_NAME;
  var preheader = 'We received your Shop Shravasti order ' + (order.id || '') + '.';
  var html = layout_(
    preheader,
    '\
      <p style="margin:0 0 10px;font-size:13px;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;color:#7a5a1a;">Order confirmation</p>\
      <h1 style="margin:0 0 12px;font-size:28px;line-height:1.2;color:#1f2937;">Thank you, ' + customerName + '!</h1>\
      <p style="margin:0 0 18px;font-size:16px;line-height:1.7;color:#4b5563;">We have received your order. Our team will confirm it and get it ready for delivery.</p>\
      <div style="background:#fbf8f1;border:1px solid #eadfbe;border-radius:14px;padding:18px 20px;margin:22px 0;">\
        <p style="margin:0 0 6px;font-size:15px;color:#374151;"><strong>Order ID:</strong> ' + orderId + '</p>\
        <p style="margin:0 0 6px;font-size:15px;color:#374151;"><strong>Placed:</strong> ' + placedAt + '</p>\
        <p style="margin:0 0 6px;font-size:15px;color:#374151;"><strong>Payment:</strong> ' + payment + '</p>\
        ' + (fulfillment ? '<p style="margin:0 0 6px;font-size:15px;color:#374151;"><strong>Fulfilment:</strong> ' + fulfillment + (pickupStore ? ' — ' + pickupStore : '') + '</p>\\' : '') + '\
        ' + (gstTotal ? '<p style="margin:0 0 6px;font-size:15px;color:#374151;"><strong>GST included:</strong> ' + gstTotal + '</p>\\' : '') + '\
        <p style="margin:0;font-size:15px;color:#374151;"><strong>Total (incl. GST):</strong> ' + total + '</p>\
      </div>\
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:10px 0 18px;">\
        <thead><tr>\
          <th align="left" style="padding:8px 0;border-bottom:2px solid #dbe7d8;font-size:12px;color:#6b7280;text-transform:uppercase;">Item</th>\
          <th align="center" style="padding:8px 0;border-bottom:2px solid #dbe7d8;font-size:12px;color:#6b7280;text-transform:uppercase;">Qty</th>\
          <th align="right" style="padding:8px 0;border-bottom:2px solid #dbe7d8;font-size:12px;color:#6b7280;text-transform:uppercase;">Amount</th>\
        </tr></thead>\
        <tbody>' + rows + '</tbody>\
      </table>\
      <div style="background:#f8faf7;border:1px solid #dbe7d8;border-radius:14px;padding:18px 20px;margin:22px 0;">\
        <p style="margin:0 0 8px;font-size:13px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:#6b7a67;">Delivery address</p>\
        <p style="margin:0;font-size:15px;line-height:1.7;color:#374151;">' + address + '</p>\
        ' + (location ? '<p style="margin:8px 0 0;font-size:13px;line-height:1.6;color:#6b7280;"><strong>Saved location:</strong> ' + location + '</p>\\' : '') + '\
      </div>\
      ' + button_('Track your order', trackUrl) + '\
      <p style="margin:22px 0 0;font-size:14px;line-height:1.7;color:#6b7280;">Need help? Call or reply to this email: ' + esc_(STORE_PHONE) + '</p>\
    '
  );

  GmailApp.sendEmail(to, subject, plainOrder_(body), {
    name: STORE_NAME,
    replyTo: STORE_EMAIL,
    htmlBody: html,
  });
  log_('order_confirmation', to, order.id || '', 'sent');
  return { ok: true, sent: true, to: to, orderId: order.id || '' };
}

function layout_(preheader, innerHtml) {
  return '<!doctype html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + esc_(STORE_NAME) + '</title></head>' +
    '<body style="margin:0;padding:0;background:#f3f4ef;font-family:Arial,Helvetica,sans-serif;">' +
    '<div style="display:none;max-height:0;overflow:hidden;opacity:0;">' + esc_(preheader) + '</div>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4ef;padding:24px 12px;">' +
    '<tr><td align="center">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #e5e7e1;">' +
    '<tr><td style="background:#6b1522;padding:28px 28px 22px;text-align:center;">' +
      '<div style="font-size:12px;letter-spacing:0.18em;text-transform:uppercase;color:#f3d9a6;margin-bottom:8px;">Shravasti ki apni dukaan</div>' +
      '<div style="font-size:30px;font-weight:700;color:#fff7e6;">' + esc_(STORE_NAME) + '</div>' +
    '</td></tr>' +
    '<tr><td style="padding:32px 28px;">' + innerHtml + '</td></tr>' +
    '<tr><td style="padding:22px 28px;background:#fafaf7;border-top:1px solid #ecefe9;">' +
      '<p style="margin:0 0 6px;font-size:14px;font-weight:700;color:#374151;">' + esc_(STORE_NAME) + '</p>' +
      '<p style="margin:0 0 4px;font-size:13px;line-height:1.7;color:#6b7280;">' + esc_(STORE_ADDRESS) + '</p>' +
      '<p style="margin:0 0 4px;font-size:13px;color:#6b7280;">Phone: ' + esc_(STORE_PHONE) + ' | Email: ' + esc_(STORE_EMAIL) + '</p>' +
      '<p style="margin:10px 0 0;font-size:12px;color:#9ca3af;">This is an automatic confirmation from ' + esc_(STORE_NAME) + '.</p>' +
    '</td></tr>' +
    '</table></td></tr></table></body></html>';
}

function button_(label, url) {
  return '<p style="margin:0;"><a href="' + esc_(url) + '" style="display:inline-block;background:#6b1522;color:#fff7e6;text-decoration:none;font-size:15px;font-weight:700;padding:14px 24px;border-radius:10px;">' + esc_(label) + '</a></p>';
}

function plainSignup_(body) {
  return 'Welcome to the ' + STORE_NAME + ' family, ' + (body.name || 'Customer') + '!\n\n' +
    'Your account has been created successfully.\n' +
    'Login ID: ' + (body.identifier || body.to || '') + '\n\n' +
    'Shop now: ' + STORE_URL + '/shop\n\n' +
    STORE_NAME + '\n' + STORE_PHONE + '\n' + STORE_ADDRESS;
}

function plainOrder_(body) {
  var order = body.order || {};
  var lines = (order.items || []).map(function(item) {
    return '- ' + (item.name || '') + (item.size ? ' (' + item.size + ')' : '') + ' x ' + (item.qty || 1) + ' - ' + (item.lineTotal || '');
  }).join('\n');
  return 'Thank you for your order, ' + (order.customerName || 'Customer') + '!\n\n' +
    'Order ID: ' + (order.id || '') + '\n' +
    'Placed: ' + (order.placedAt || '') + '\n' +
    'Payment: ' + (order.payment || '') + '\n' +
    'GST included: ' + (order.gstTotal || 'Rs. 0.00') + '\n' +
    'Total (incl. GST): ' + (order.total || '') + '\n\n' +
    'Items:\n' + lines + '\n\n' +
    'Delivery / pickup address:\n' + (order.address || '') + '\n' +
    (order.location ? 'Saved location: ' + order.location + '\n\n' : '\n') +
    'Track your order: ' + (order.trackUrl || STORE_URL) + '\n\n' +
    STORE_NAME + '\n' + STORE_PHONE + '\n' + STORE_ADDRESS;
}

function cleanEmail_(value) {
  var email = String(value || '').trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : '';
}

function esc_(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function log_(type, to, ref, status) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) return;
    var sheet = ss.getSheetByName(LOG_SHEET_NAME) || ss.insertSheet(LOG_SHEET_NAME);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(['Time', 'Type', 'To', 'Reference', 'Status']);
    }
    sheet.appendRow([new Date(), type, to, ref, status]);
  } catch (e) {
    // Logging is optional; mail was already attempted.
  }
}

function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Optional test function. Run manually from Apps Script editor after setting
 * SHARED_KEY and changing the recipient.
 */
function testSignupEmail() {
  handleSignup_({
    to: STORE_EMAIL,
    name: 'Test Customer',
    identifier: 'test@example.com',
  });
}
