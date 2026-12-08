/**
 * Value First CRM – Lead intake address
 *
 * Any source (Google Ads lead forms, Pabbly, Zapier, Make, a website form)
 * sends new leads to this script's web address. Each lead is added as a row
 * to the "Inbox" tab of the VF CRM Lead Inbox sheet. Every hour Claude moves
 * new rows into the right CRM workspace and marks them as imported.
 *
 * Setup: see the steps Claude sent with this file.
 */

// Your private key. Every source must send it, either as ?key=... in the
// address or as "key" (or Google Ads' "google_key") in the data.
// Change it to any long secret word if you like, then update your sources.
var KEY = 'CHANGE-ME'; // Set your own secret here before deploying. Never commit the real key.

// The VF CRM Lead Inbox sheet.
var SHEET_ID = '1uvsq68d7cvWjmCNnCEpw_shtIsKiV89ov-ebvlqmsbg';
var TAB = 'Inbox';

// Workspace used when a source doesn't say: 'community' or 'sales'.
var DEFAULT_WORKSPACE = 'community';

// Other names a source might use for each field (lower case, no spaces).
var ALIASES = {
  name: ['name', 'fullname', 'full_name', 'contactname', 'yourname', 'leadname'],
  first: ['firstname', 'first_name', 'fname'],
  last: ['lastname', 'last_name', 'lname', 'surname'],
  phone: ['phone', 'phonenumber', 'phone_number', 'mobile', 'mobilenumber', 'whatsapp', 'whatsappnumber', 'contactnumber', 'tel'],
  email: ['email', 'emailaddress', 'email_address', 'workemail', 'mail'],
  company: ['company', 'companyname', 'company_name', 'firm', 'firmname', 'organisation', 'organization', 'business', 'businessname'],
  city: ['city', 'location', 'town'],
  type: ['type', 'profession', 'jobtitle', 'job_title', 'designation', 'role', 'iama', 'youarea'],
  magnet: ['leadmagnet', 'lead_magnet', 'magnet', 'resource', 'download', 'guide', 'offer'],
  source: ['source', 'leadsource', 'utm_source', 'platform'],
  campaign: ['campaign', 'campaignname', 'campaign_name', 'utm_campaign', 'adname', 'ad_name', 'formname', 'form_name'],
  notes: ['notes', 'note', 'message', 'comments', 'question', 'requirement'],
  workspace: ['workspace', 'ws']
};

// Google Ads lead form column IDs.
var GOOGLE_COLUMNS = {
  FULL_NAME: 'name', FIRST_NAME: 'first', LAST_NAME: 'last', PHONE_NUMBER: 'phone',
  EMAIL: 'email', WORK_EMAIL: 'email', COMPANY_NAME: 'company', CITY: 'city', JOB_TITLE: 'type'
};

function doPost(e) {
  var body = {};
  var raw = (e && e.postData && e.postData.contents) || '';
  try { if (raw) body = JSON.parse(raw); } catch (err) { body = {}; }
  var params = (e && e.parameter) || {};
  return handle_(body, params, raw);
}

// Open the address in a browser to check it is running. Adding
// &name=Test&phone=9000000000 to the address adds a test lead.
function doGet(e) {
  var params = (e && e.parameter) || {};
  if (params.key && (params.name || params.phone || params.email)) return handle_({}, params, '');
  return json_({ ok: true, message: 'Value First CRM lead intake is running.' });
}

function handle_(body, params, raw) {
  var key = params.key || body.key || body.google_key || '';
  if (key !== KEY) return json_({ ok: false, error: 'Wrong or missing key.' });

  var lead = {};
  var isGoogle = Array.isArray(body.user_column_data);
  if (isGoogle) {
    body.user_column_data.forEach(function (c) {
      var field = GOOGLE_COLUMNS[c.column_id];
      var value = c.string_value || '';
      if (field) lead[field] = value;
      else if (c.column_name) lead.notes = (lead.notes ? lead.notes + '; ' : '') + c.column_name + ': ' + value;
    });
    lead.source = 'Google ads';
    lead.campaign = 'Google Ads campaign ' + (body.campaign_id || '') + (body.is_test ? ' (test lead)' : '');
  }

  // Flat data from JSON or a form, whichever the source sent.
  var flat = {};
  Object.keys(params).forEach(function (k) { flat[norm_(k)] = params[k]; });
  if (!isGoogle) Object.keys(body).forEach(function (k) {
    var v = body[k];
    if (v !== null && typeof v === 'object') v = Array.isArray(v) ? v.join(', ') : JSON.stringify(v);
    flat[norm_(k)] = v;
  });
  Object.keys(ALIASES).forEach(function (field) {
    if (lead[field]) return;
    for (var i = 0; i < ALIASES[field].length; i++) {
      var v = flat[norm_(ALIASES[field][i])];
      if (v !== undefined && String(v).trim() !== '') { lead[field] = String(v).trim(); break; }
    }
  });

  var name = lead.name || [lead.first, lead.last].filter(Boolean).join(' ');
  if (!name && !lead.phone && !lead.email) return json_({ ok: false, error: 'No name, phone or email in the data.' });

  var ws = String(lead.workspace || DEFAULT_WORKSPACE).toLowerCase().indexOf('sales') > -1 ? 'sales' : 'community';
  var row = [
    new Date().toISOString(), ws, name, String(lead.phone || ''), lead.email || '', lead.company || '',
    lead.city || '', lead.type || '', lead.magnet || '', lead.source || 'Website', lead.campaign || '',
    lead.notes || '', String(raw || JSON.stringify(params)).split(KEY).join('***').slice(0, 5000), ''
  ];

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName(TAB);
    sheet.appendRow(row);
  } finally {
    lock.releaseLock();
  }
  return json_({ ok: true });
}

function norm_(k) { return String(k).toLowerCase().replace(/[^a-z0-9]/g, ''); }

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Run this once from the editor to check the script can write to the sheet.
function testIntake() {
  handle_({ key: KEY, full_name: 'Test Lead', phone_number: '9000000000', email: 'test@example.com', lead_magnet: 'Test', source: 'Website' }, {}, '{"test":true}');
}
