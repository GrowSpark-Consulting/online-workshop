/**
 * Grow Spark – registrations & bookings → Google Sheets receiver
 * ───────────────────────────────────────────────────────────────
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
 * The website decides the tab (e.g. "Workshop", "Consultation") and the
 * columns, so new columns or offers need no change here. Each row is matched
 * on column A (Registration ID) and updated in place – never duplicated.
 * Missing tabs are created automatically.
 */

const SECRET = 'PASTE-THE-SAME-SECRET-AS-GSHEET_WEBHOOK_SECRET';
const DEFAULT_SHEET = 'Workshop';

// Used only for requests from older website versions that send "record".
const LEGACY_HEADERS = [
  'Registration ID', 'Registered At (IST)', 'Full Name', 'Phone', 'Email',
  'Business Name', 'Industry', 'City', 'Event', 'Fee (₹)', 'Payment Status',
  'Razorpay Order ID', 'Razorpay Payment ID', 'Paid At (IST)', 'Lead Source',
  'Last Updated (IST)', 'Confirmation Email Sent (IST)',
];
const LEGACY_KEYS = [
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

  // Preferred format: { row: { sheet, headers: [...], values: [...] } }
  let sheetName = DEFAULT_SHEET;
  let headers;
  let values;
  if (body.row && Array.isArray(body.row.headers) && Array.isArray(body.row.values)) {
    sheetName = String(body.row.sheet || DEFAULT_SHEET).slice(0, 80);
    headers = body.row.headers.map(String);
    values = body.row.values.map(function (v) { return v === null || v === undefined ? '' : v; });
  } else if (body.record) {
    headers = LEGACY_HEADERS;
    values = LEGACY_KEYS.map(function (k) {
      const v = body.record[k];
      return v === null || v === undefined ? '' : v;
    });
  } else {
    return json_({ ok: false, error: 'missing_row' });
  }
  if (headers.length === 0 || headers.length !== values.length || headers[0] !== 'Registration ID') {
    return json_({ ok: false, error: 'bad_columns' });
  }
  const id = String(values[0] || '');
  if (!id) return json_({ ok: false, error: 'missing_registration_id' });

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = getSheet_(sheetName, headers);

    const found = sheet
      .getRange(2, 1, Math.max(sheet.getLastRow() - 1, 1), 1)
      .createTextFinder(id)
      .matchEntireCell(true)
      .findNext();

    const rowIndex = found ? found.getRow() : sheet.getLastRow() + 1;
    const range = sheet.getRange(rowIndex, 1, 1, values.length);
    range.setNumberFormat('@'); // store as plain text: keeps +91 numbers, blocks formulas
    range.setValues([values]);
    return json_({ ok: true, sheet: sheetName, action: found ? 'update' : 'insert', row: rowIndex });
  } finally {
    lock.releaseLock();
  }
}

/** Visiting the URL in a browser shows that the script is deployed. */
function doGet() {
  return json_({ ok: true, service: 'growspark-registrations-sheet', version: 3 });
}

function getSheet_(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  const range = sheet.getRange(1, 1, 1, headers.length);
  const current = range.getValues()[0];
  if (current.join('|') !== headers.join('|')) {
    range.setValues([headers]).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
