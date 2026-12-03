/**
 * Grand Gallery — waitlist → Google Sheets.
 * Paste into Extensions → Apps Script of the target spreadsheet. Setup: scripts/google-sheets/README.md
 *
 * Receives POST { secret, action: 'upsert' | 'replaceAll', header: string[], rows: string[][] }
 * from the site. Rows are keyed by the first column (id). Only the synced columns are touched;
 * keep team notes in another tab.
 */

const SHEET_NAME = 'Waitlist';

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const expected = PropertiesService.getScriptProperties().getProperty('SHEETS_SECRET');
    if (!expected || !safeEqual_(String(body.secret || ''), expected)) return json_({ ok: false, error: 'unauthorized' });

    const header = body.header;
    const rows = body.rows;
    if (!Array.isArray(header) || !header.length || !Array.isArray(rows)) return json_({ ok: false, error: 'bad payload' });
    if (rows.some((r) => !Array.isArray(r) || r.length !== header.length)) return json_({ ok: false, error: 'bad row width' });

    const lock = LockService.getScriptLock();
    lock.waitLock(20000); // site requests can arrive at the same time
    try {
      const sheet = sheet_(header);
      if (body.action === 'upsert') upsert_(sheet, header.length, rows);
      else if (body.action === 'replaceAll') replaceAll_(sheet, header.length, rows);
      else return json_({ ok: false, error: 'bad action' });
      SpreadsheetApp.flush();
    } finally {
      lock.releaseLock();
    }
    return json_({ ok: true, rows: rows.length });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'script error' });
  }
}

/** Health check: opening the /exec URL in a browser should show {"ok":true}. */
function doGet() {
  return json_({ ok: true });
}

function sheet_(header) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  const range = sheet.getRange(1, 1, 1, header.length);
  const current = range.getValues()[0];
  if (current.join('\u0001') !== header.join('\u0001')) {
    range.setValues([header]).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function write_(sheet, row, width, values) {
  if (!values.length) return;
  // Plain text: phone numbers keep their "+", nothing is evaluated as a formula.
  sheet.getRange(row, 1, values.length, width).setNumberFormat('@').setValues(values);
}

function upsert_(sheet, width, rows) {
  const last = sheet.getLastRow();
  const ids = last > 1 ? sheet.getRange(2, 1, last - 1, 1).getValues().map((r) => String(r[0])) : [];
  const index = {};
  ids.forEach((id, i) => (index[id] = i + 2));

  const appended = [];
  rows.forEach((r) => {
    const at = index[String(r[0])];
    if (at) write_(sheet, at, width, [r]);
    else appended.push(r);
  });
  write_(sheet, last + 1, width, appended);
}

function replaceAll_(sheet, width, rows) {
  const last = sheet.getLastRow();
  if (last > 1) sheet.getRange(2, 1, last - 1, width).clearContent();
  write_(sheet, 2, width, rows);
}

function safeEqual_(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
