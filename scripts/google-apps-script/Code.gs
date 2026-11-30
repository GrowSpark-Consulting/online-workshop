/**
 * Grow Spark – Business Scaling Lab → Google Sheets receiver
 * ─────────────────────────────────────────────────────────
 * Paste this into Extensions → Apps Script of the "Lead from Ads" spreadsheet,
 * set SECRET below (same value as GSHEET_WEBHOOK_SECRET on the website),
 * then deploy as a Web app:
 *     Execute as: Me      Who has access: Anyone
 * Copy the Web app URL into GSHEET_WEBHOOK_URL on the website.
 *
 * UPDATING AN EXISTING DEPLOYMENT: keep your current SECRET value, then use
 * Deploy → Manage deployments → ✏️ Edit → Version: "New version" → Deploy,
 * so the Web app URL stays the same.
 *
 * Each registration has one row, keyed by Registration ID. The website calls
 * this again when anything changes (payment status, confirmation email sent),
 * and the same row is updated – never duplicated.
 *
 * The confirmation email is sent by the website (via Resend), not by this
 * script; column Q just records when it was sent.
 */

const SECRET = 'PASTE-THE-SAME-SECRET-AS-GSHEET_WEBHOOK_SECRET';
const SHEET_NAME = 'Workshop';

const HEADERS = [
  'Registration ID', 'Registered At (IST)', 'Full Name', 'Phone', 'Email',
  'Business Name', 'Industry', 'City', 'Event', 'Fee (₹)', 'Payment Status',
  'Razorpay Order ID', 'Razorpay Payment ID', 'Paid At (IST)', 'Lead Source',
  'Last Updated (IST)', 'Confirmation Email Sent (IST)',
];
const KEYS = [
  'registrationId', 'registeredAt', 'fullName', 'phone', 'email',
  'businessName', 'industry', 'city', 'eventName', 'fee', 'paymentStatus',
  'razorpayOrderId', 'razorpayPaymentId', 'paidAt', 'leadSource',
  'updatedAt', 'confirmationEmailSentAt',
];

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
    return json_({ ok: true, action: found ? 'update' : 'insert', row: rowIndex });
  } finally {
    lock.releaseLock();
  }
}

/** Visiting the URL in a browser shows that the script is deployed. */
function doGet() {
  return json_({ ok: true, service: 'business-scaling-lab-sheet' });
}

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  const header = sheet.getRange(1, 1, 1, HEADERS.length);
  const current = header.getValues()[0];
  if (current.join('|') !== HEADERS.join('|')) {
    header.setValues([HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
