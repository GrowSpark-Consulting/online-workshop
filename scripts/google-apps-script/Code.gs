/**
 * Grow Spark – Business Scaling Lab → Google Sheets receiver + confirmation email
 * ───────────────────────────────────────────────────────────────────────────────
 * Paste this into Extensions → Apps Script of the "Lead from Ads" spreadsheet,
 * set SECRET below (same value as GSHEET_WEBHOOK_SECRET on the website),
 * then deploy as a Web app:
 *     Execute as: Me      Who has access: Anyone
 * Copy the Web app URL into GSHEET_WEBHOOK_URL on the website.
 *
 * UPDATING AN EXISTING DEPLOYMENT: keep your current SECRET value, then use
 * Deploy → Manage deployments → ✏️ Edit → Version: "New version" → Deploy,
 * so the Web app URL stays the same. Then run "authorize" once (see below).
 *
 * Each registration has one row, keyed by Registration ID. The website calls
 * this again when the payment status changes, and the same row is updated
 * (never duplicated). When a row becomes "Paid", a confirmation email is sent
 * once (from FROM_ADDRESS, via Gmail) and the time is stamped in the
 * "Confirmation Email Sent (IST)" column, so nobody is emailed twice.
 */

const SECRET = 'PASTE-THE-SAME-SECRET-AS-GSHEET_WEBHOOK_SECRET';
const SHEET_NAME = 'Workshop';
const SENDER_NAME = 'Grow Spark Consulting';

/**
 * Address the confirmation email is sent from. It must be the main address of
 * the Google account that deploys this script, or one of its verified
 * "Send mail as" aliases (Gmail → Settings → Accounts → Send mail as).
 * If it isn't available, sending fails (and is retried) rather than silently
 * using a different address. Set to '' to send from the account's own address.
 */
const FROM_ADDRESS = 'workshop@growsparkconsulting.com';

/**
 * Run this ONCE from the Apps Script editor (select "authorize" → ▶ Run) to
 * approve the permissions, then check the log to confirm the From address.
 */
function authorize() {
  const me = Session.getEffectiveUser().getEmail();
  const aliases = GmailApp.getAliases();
  getSheet_();
  Logger.log('Running as: ' + me);
  Logger.log('Aliases on this account: ' + (aliases.join(', ') || '(none)'));
  Logger.log('FROM_ADDRESS ' + FROM_ADDRESS + ' ready: ' + fromAddressReady_());
  Logger.log('Emails left today: ' + MailApp.getRemainingDailyQuota());
}

function fromAddressReady_() {
  if (!FROM_ADDRESS) return true;
  const want = FROM_ADDRESS.toLowerCase();
  if (Session.getEffectiveUser().getEmail().toLowerCase() === want) return true;
  return GmailApp.getAliases().some(function (a) { return a.toLowerCase() === want; });
}

const HEADERS = [
  'Registration ID', 'Registered At (IST)', 'Full Name', 'Phone', 'Email',
  'Business Name', 'Industry', 'City', 'Event', 'Fee (₹)', 'Payment Status',
  'Razorpay Order ID', 'Razorpay Payment ID', 'Paid At (IST)', 'Lead Source',
  'Last Updated (IST)',
];
const KEYS = [
  'registrationId', 'registeredAt', 'fullName', 'phone', 'email',
  'businessName', 'industry', 'city', 'eventName', 'fee', 'paymentStatus',
  'razorpayOrderId', 'razorpayPaymentId', 'paidAt', 'leadSource',
  'updatedAt',
];
// Column managed only by this script (the website never overwrites it).
const EMAIL_SENT_HEADER = 'Confirmation Email Sent (IST)';
const EMAIL_SENT_COL = KEYS.length + 1; // column Q

function doPost(e) {
  let body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ ok: false, error: 'invalid_json' });
  }
  if (!body || body.secret !== SECRET || SECRET.indexOf('PASTE-') === 0) {
    return json_({ ok: false, error: 'unauthorized' });
  }
  const rec = body.record || {};
  if (!rec.registrationId) return json_({ ok: false, error: 'missing_registration_id' });

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = getSheet_();
    const row = KEYS.map(function (k) {
      const v = rec[k];
      return v === null || v === undefined ? '' : v;
    });

    const found = sheet
      .getRange(2, 1, Math.max(sheet.getLastRow() - 1, 1), 1)
      .createTextFinder(String(rec.registrationId))
      .matchEntireCell(true)
      .findNext();

    const rowIndex = found ? found.getRow() : sheet.getLastRow() + 1;
    const range = sheet.getRange(rowIndex, 1, 1, KEYS.length);
    range.setNumberFormat('@'); // store as plain text: keeps +91 numbers, blocks formulas
    range.setValues([row]);

    // ── Confirmation email (once per registration, only when Paid) ──────────
    let email = 'not_applicable';
    let emailError;
    if (rec.paymentStatus === 'Paid' && rec.email) {
      const sentCell = sheet.getRange(rowIndex, EMAIL_SENT_COL);
      if (String(sentCell.getValue()).trim() !== '') {
        email = 'already_sent';
      } else {
        try {
          sendConfirmation_(rec);
          sentCell.setNumberFormat('@').setValue(nowIst_());
          email = 'sent';
        } catch (err) {
          email = 'failed'; // the website retries later; the cell stays empty
          emailError = String(err && err.message ? err.message : err).slice(0, 300);
        }
      }
    }

    return json_({ ok: true, action: found ? 'update' : 'insert', row: rowIndex, email: email, emailError: emailError });
  } finally {
    lock.releaseLock();
  }
}

/** Visiting the URL in a browser shows that the script is deployed. */
function doGet() {
  return json_({
    ok: true,
    service: 'business-scaling-lab-sheet',
    fromAddress: FROM_ADDRESS,
    fromAddressReady: fromAddressReady_(),
    emailQuotaLeftToday: MailApp.getRemainingDailyQuota(),
  });
}

function sendConfirmation_(rec) {
  const first = String(rec.fullName || '').trim().split(/\s+/)[0] || 'there';
  const ev = rec.event || {};
  const eventName = ev.name || rec.eventName || 'the workshop';

  const details = [
    ['Date', ev.date],
    ['Time', ev.time],
    ['Format', ev.format],
    ['Duration', ev.duration],
  ].filter(function (d) { return d[1]; });
  const payment = [
    ['Amount paid', ev.priceLabel || ('₹' + rec.fee)],
    ['Payment ID', rec.razorpayPaymentId],
    ['Order ID', rec.razorpayOrderId],
    ['Registration ID', rec.registrationId],
  ].filter(function (d) { return d[1]; });

  const subject = 'Registration confirmed: ' + eventName + (ev.date ? ' – ' + ev.date : '');

  const rowsHtml = function (rows) {
    return rows.map(function (d) {
      return '<tr><td style="padding:6px 12px 6px 0;color:#64748b;white-space:nowrap;vertical-align:top">' + esc_(d[0]) +
        '</td><td style="padding:6px 0;color:#0a0f24;font-weight:600">' + esc_(d[1]) + '</td></tr>';
    }).join('');
  };

  const whatsappHtml = ev.whatsappUrl
    ? '<div style="margin:24px 0;padding:18px;border-radius:14px;background:#ecfdf5;border:1px solid #a7f3d0">' +
        '<p style="margin:0 0 6px;font-weight:700;color:#065f46">Join our WhatsApp Community</p>' +
        '<p style="margin:0 0 14px;color:#065f46;font-size:14px">Get workshop updates, reminders and announcements directly on WhatsApp.</p>' +
        '<a href="' + esc_(ev.whatsappUrl) + '" style="display:inline-block;background:#25D366;color:#06301a;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:999px">Join WhatsApp Community</a>' +
      '</div>'
    : '';

  const htmlBody =
    '<div style="background:#f1f5f9;padding:24px 12px;font-family:Arial,Helvetica,sans-serif">' +
      '<div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:18px;overflow:hidden">' +
        '<div style="background:#050814;padding:28px 28px 24px;color:#ffffff">' +
          '<p style="margin:0;color:#6ee7b7;font-size:12px;font-weight:700;letter-spacing:2px">' + esc_((ev.organiser || SENDER_NAME).toUpperCase()) + '</p>' +
          '<h1 style="margin:10px 0 0;font-size:24px;line-height:1.25">Your registration is confirmed! 🎉</h1>' +
        '</div>' +
        '<div style="padding:28px;color:#334155;font-size:15px;line-height:1.6">' +
          '<p style="margin:0 0 14px">Hi ' + esc_(first) + ',</p>' +
          '<p style="margin:0 0 18px">Thank you for registering for <strong>' + esc_(eventName) + '</strong>. ' +
            'Your payment has been received and your seat is confirmed.</p>' +
          (details.length ? '<p style="margin:0 0 6px;font-weight:700;color:#0a0f24">Workshop details</p>' +
            '<table style="border-collapse:collapse;margin:0 0 8px">' + rowsHtml(details) + '</table>' : '') +
          whatsappHtml +
          '<p style="margin:0 0 18px">We will share the joining details with you before the workshop using this email address and your phone number.</p>' +
          '<p style="margin:0 0 6px;font-weight:700;color:#0a0f24">Payment details</p>' +
          '<table style="border-collapse:collapse;margin:0 0 18px;font-size:14px">' + rowsHtml(payment) + '</table>' +
          '<p style="margin:0">See you at the workshop,<br><strong>' + esc_(ev.organiser || SENDER_NAME) + '</strong></p>' +
        '</div>' +
        (ev.siteUrl ? '<div style="padding:16px 28px;background:#f8fafc;color:#94a3b8;font-size:12px">' +
          '<a href="' + esc_(ev.siteUrl) + '" style="color:#059669">' + esc_(ev.siteUrl.replace(/^https?:\/\//, '')) + '</a></div>' : '') +
      '</div>' +
    '</div>';

  const plain = [
    'Hi ' + first + ',',
    '',
    'Thank you for registering for ' + eventName + '. Your payment has been received and your seat is confirmed.',
    '',
    details.length ? 'Workshop details:\n' + details.map(function (d) { return '- ' + d[0] + ': ' + d[1]; }).join('\n') + '\n' : '',
    ev.whatsappUrl ? 'Join our WhatsApp Community for updates and reminders: ' + ev.whatsappUrl + '\n' : '',
    'We will share the joining details with you before the workshop using this email address and your phone number.',
    '',
    'Payment details:',
    payment.map(function (d) { return '- ' + d[0] + ': ' + d[1]; }).join('\n'),
    '',
    'See you at the workshop,',
    ev.organiser || SENDER_NAME,
  ].join('\n');

  if (!fromAddressReady_()) {
    throw new Error('From address ' + FROM_ADDRESS + ' is not this account or one of its "Send mail as" aliases');
  }
  const options = { htmlBody: htmlBody, name: ev.organiser || SENDER_NAME };
  if (FROM_ADDRESS) {
    options.from = FROM_ADDRESS;
    options.replyTo = FROM_ADDRESS;
  }
  GmailApp.sendEmail(rec.email, subject, plain, options);
}

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  if (sheet.getRange(1, 1).getValue() !== HEADERS[0]) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  if (sheet.getRange(1, EMAIL_SENT_COL).getValue() !== EMAIL_SENT_HEADER) {
    sheet.getRange(1, EMAIL_SENT_COL).setValue(EMAIL_SENT_HEADER).setFontWeight('bold');
  }
  return sheet;
}

function nowIst_() {
  return Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd HH:mm:ss');
}

function esc_(s) {
  return String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
