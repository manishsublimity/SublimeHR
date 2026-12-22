/**
 * SublimeHR — website forms backend (Google Apps Script web app)
 *
 * Three website forms, three separate tabs in one Google Sheet:
 *   Book a demo   (/book-demo/)
 *   Get a quote   (/get-pricing/)
 *   Contact       (/contact/)
 *
 * For every enquiry the script:
 *   1. validates the data and blocks spam (honeypot, server-side checks, rate limit)
 *   2. adds a row to the matching tab with a Lead ID and Status "New" (= unread, highlighted)
 *   3. emails the team straight away (reply-to = the lead), optionally pings Telegram too
 *   4. sends the lead a short confirmation email
 *
 * Twice a day (and on demand) it emails a digest: how many leads are unread and which ones.
 * A lead counts as read the moment you change its Status from "New" to anything else.
 *
 * Setup: see backend/README.md
 */

// ===== Configuration =========================================================
var CONFIG = {
  // The team that gets every instant email and the digest.
  NOTIFY_EMAILS: ["sales@sublimitysoft.com", "tanzeem@sublimitysoft.com"],
  // Optional extra inbox that receives the same mails (for example while testing). Empty = team only.
  TESTING_EMAILS: [],
  SEND_CONFIRMATION_TO_LEAD: true,   // auto-reply to the person who submitted
  DIGEST_HOURS: [9, 17],             // hours of the day (24h, spreadsheet time zone) for the unread reminder
  DIGEST_WHEN_NOTHING_UNREAD: false, // true = also send a short "all clear" mail
  TIME_ZONE: "Asia/Kolkata",
  COMPANY_NAME: "SublimeHR",
  WHATSAPP_URL: "https://wa.me/917976117684",
  PHONE: "+91-7976117684",
  MAX_PER_EMAIL_PER_HOUR: 5,         // simple rate limit
  // Optional instant phone ping through Telegram (leave empty to skip). See backend/README.md.
  TELEGRAM_BOT_TOKEN: "",
  TELEGRAM_CHAT_ID: "",
  // Meta Conversions API: every saved lead is also sent to Meta as a "Lead" event.
  // The access token is NOT kept here: put it in Project Settings → Script Properties as META_CAPI_TOKEN.
  // Optional property META_TEST_EVENT_CODE (from Events Manager → Test events) while testing.
  META_DATASET_ID: "1816432046317337",
  META_API_VERSION: "v23.0",
  SITE_URL: "https://sublimehr.com"
};

var STATUSES = ["New", "Read", "In progress", "Won", "Lost", "Spam"];
var UNREAD = "New";

// One entry per website form. 'fields' are [key in the posted JSON, column header].
var FORMS = {
  book_demo: {
    tab: "Book a demo", prefix: "BD", label: "Book a demo", requireCompany: true,
    fields: [["name", "Name"], ["company", "Company"], ["email", "Email"], ["phone", "Phone"], ["industry", "Industry"],
      ["size", "Team size"], ["demo_date", "Preferred date and time"], ["modules", "Modules to see"], ["message", "Notes"]]
  },
  request_quote: {
    tab: "Get a quote", prefix: "GQ", label: "Get a quote", requireCompany: true,
    fields: [["name", "Name"], ["company", "Company"], ["email", "Email"], ["phone", "Phone"], ["industry", "Industry"],
      ["size", "Team size"], ["plan", "Plan"], ["modules", "Modules needed"], ["customization", "Customization"], ["message", "Notes"]]
  },
  contact_sales: {
    tab: "Contact", prefix: "CT", label: "Contact", requireCompany: false,
    fields: [["name", "Name"], ["email", "Email"], ["phone", "Phone"], ["company", "Company"], ["topic", "Topic"], ["message", "Message"]]
  }
};
var FORM_ORDER = ["book_demo", "request_quote", "contact_sales"];
var HEAD = [["id", "Lead ID"], ["received", "Received"], ["status", "Status"]];   // Status is always column C
var TAIL = [["page", "Page"], ["source", "Source"], ["handled", "Handled at"], ["notes", "Internal notes"]];

function columns_(form) { return HEAD.concat(form.fields, TAIL); }
function recipients_() { return CONFIG.NOTIFY_EMAILS.concat(CONFIG.TESTING_EMAILS || []).join(","); }
function colIndex_(form, key) {
  var cols = columns_(form);
  for (var i = 0; i < cols.length; i++) if (cols[i][0] === key) return i + 1;
  return 0;
}
function colLetter_(n) { var s = ""; while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
function formFor_(intent) { return FORMS[intent] || FORMS.contact_sales; }
function formByTab_(name) { for (var k in FORMS) if (FORMS[k].tab === name) return FORMS[k]; return null; }

// ===== Entry points ==========================================================
function doPost(e) {
  try {
    var data = parseBody_(e);

    // Honeypot: bots fill hidden fields. Pretend success, store nothing.
    if (data.website) return json_({ ok: true });

    var form = formFor_(data.intent);
    var errors = validate_(data, form);
    if (errors.length) return json_({ ok: false, errors: errors });
    if (isRateLimited_(data.email)) return json_({ ok: false, errors: ["Too many submissions. Please try again later."] });

    var saved;
    var lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try { saved = appendLead_(form, data); } finally { lock.releaseLock(); }

    // A mail or Telegram problem must never lose the lead: it is already in the sheet.
    try { notifyTeam_(form, data, saved); } catch (err) { console.error("notify failed: " + err); }
    try { telegram_("New " + form.label + " " + saved.id + "\n" + data.name + (data.company ? " (" + data.company + ")" : "") + "\n" + data.phone + "\n" + (data.message || "").slice(0, 200) + "\n" + saved.link); } catch (err2) { console.error("telegram failed: " + err2); }
    if (CONFIG.SEND_CONFIRMATION_TO_LEAD) { try { confirmLead_(form, data); } catch (err3) { console.error("confirmation failed: " + err3); } }
    try { metaLead_(form, data, saved); } catch (err5) { console.error("meta capi failed: " + err5); }

    return json_({ ok: true });
  } catch (err4) {
    console.error(err4);
    return json_({ ok: false, errors: ["Server error"] });
  }
}

// Visiting the URL in a browser shows this: handy to confirm the deployment works.
function doGet() {
  return json_({ ok: true, service: "SublimeHR leads endpoint" });
}

// Simple trigger: runs when someone edits the sheet. Stamps "Handled at" when a lead leaves "New".
function onEdit(e) {
  try {
    if (!e || !e.range) return;
    var sh = e.range.getSheet(), form = formByTab_(sh.getName());
    if (!form || e.range.getRow() < 2 || e.range.getColumn() !== 3) return;
    var handled = colIndex_(form, "handled"), val = String(e.range.getValue());
    sh.getRange(e.range.getRow(), handled).setValue(val && val !== UNREAD ? new Date() : "");
  } catch (err) { console.error(err); }
}

// ===== Digest of unread leads =================================================
// Runs from the time triggers made by setup(); also safe to run by hand from the editor.
function sendDigest() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), tz = CONFIG.TIME_ZONE, totalUnread = 0, totalAll = 0;
  var blocks = [], plain = [];
  FORM_ORDER.forEach(function (k) {
    var form = FORMS[k], sh = ss.getSheetByName(form.tab);
    if (!sh || sh.getLastRow() < 2) { blocks.push(sectionHtml_(form, 0, 0, [])); return; }
    var rows = sh.getRange(2, 1, sh.getLastRow() - 1, columns_(form).length).getValues();
    var iId = 0, iRec = 1, iSt = 2, iName = colIndex_(form, "name") - 1, iCo = colIndex_(form, "company") - 1, iPh = colIndex_(form, "phone") - 1;
    var unread = [], all = 0;
    rows.forEach(function (r, n) {
      if (!r[iId]) return;
      all++;
      if (String(r[iSt]) === UNREAD) unread.push({ id: r[iId], at: r[iRec], name: r[iName], company: r[iCo], phone: r[iPh], row: n + 2, gid: sh.getSheetId() });
    });
    totalUnread += unread.length; totalAll += all;
    blocks.push(sectionHtml_(form, all, unread.length, unread));
    plain.push(form.label + ": " + unread.length + " unread of " + all);
  });

  if (totalUnread === 0 && !CONFIG.DIGEST_WHEN_NOTHING_UNREAD) return;
  var subject = "[" + CONFIG.COMPANY_NAME + "] " + (totalUnread ? totalUnread + " unread lead" + (totalUnread > 1 ? "s" : "") + " waiting" : "All leads are read") + " (" + (totalAll - totalUnread) + " read)";
  var html = '<div style="font-family:Arial,sans-serif;color:#0B1B33">' +
    '<h2 style="margin:0 0 4px;color:#2F72B8">' + esc_(subject) + "</h2>" +
    '<p style="margin:0 0 14px;color:#5B6B84">A lead is unread until you change its Status from "New". ' +
    '<a href="' + ss.getUrl() + '">Open the leads sheet</a></p>' + blocks.join("") + "</div>";
  MailApp.sendEmail({ to: recipients_(), name: CONFIG.COMPANY_NAME + " Website", subject: subject, htmlBody: html, body: plain.join("\n") + "\n" + ss.getUrl() });
  try { telegram_(subject + "\n" + plain.join("\n") + "\n" + ss.getUrl()); } catch (e) { console.error(e); }
}

function sectionHtml_(form, all, unreadCount, unread) {
  var tz = CONFIG.TIME_ZONE;
  var h = '<h3 style="margin:18px 0 6px">' + esc_(form.label) + ' <span style="font-weight:normal;color:#5B6B84">· ' + unreadCount + " unread, " + (all - unreadCount) + " read</span></h3>";
  if (!unread.length) return h + '<p style="margin:0;color:#5B6B84">Nothing waiting.</p>';
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  return h + '<table cellpadding="6" style="border-collapse:collapse;font-size:13px">' +
    unread.slice(0, 25).map(function (u) {
      return '<tr><td style="border-bottom:1px solid #E3E9F2"><b>' + esc_(u.id) + "</b></td>" +
        '<td style="border-bottom:1px solid #E3E9F2">' + esc_(u.name) + (u.company ? " · " + esc_(u.company) : "") + "</td>" +
        '<td style="border-bottom:1px solid #E3E9F2">' + esc_(u.phone) + "</td>" +
        '<td style="border-bottom:1px solid #E3E9F2;color:#5B6B84">' + esc_(Utilities.formatDate(new Date(u.at), tz, "d MMM, HH:mm")) + "</td>" +
        '<td style="border-bottom:1px solid #E3E9F2"><a href="' + ss.getUrl() + "#gid=" + u.gid + "&range=A" + u.row + '">open</a></td></tr>';
    }).join("") + "</table>" + (unread.length > 25 ? '<p style="color:#5B6B84">…and ' + (unread.length - 25) + " more in the sheet.</p>" : "");
}

// ===== Helpers ===============================================================
function parseBody_(e) {
  var raw = (e && e.postData && e.postData.contents) || "{}";
  var obj = JSON.parse(raw);
  var clean = {};
  Object.keys(obj).forEach(function (k) {
    var v = obj[k];
    if (Array.isArray(v)) v = v.join(", ");
    clean[k] = String(v == null ? "" : v).trim().slice(0, k === "message" ? 3000 : 300);
  });
  // The forms send module slugs ("employee-management"); store readable names.
  if (clean.modules) clean.modules = clean.modules.split(",").map(function (m) { return m.trim().replace(/-/g, " ").replace(/\b\w/g, function (c) { return c.toUpperCase(); }); }).join(", ");
  // The contact form sends "[Topic] message"; keep the topic in its own column and the message clean.
  if (clean.topic && clean.message && clean.message.indexOf("[" + clean.topic + "] ") === 0) clean.message = clean.message.slice(clean.topic.length + 3);
  return clean;
}

function validate_(d, form) {
  var errs = [];
  if (!d.name) errs.push("Name is required.");
  if (form.requireCompany && !d.company) errs.push("Company name is required.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email || "")) errs.push("A valid email is required.");
  if (!/^[+()\-\s\d]{7,}$/.test(d.phone || "")) errs.push("A valid phone number is required.");
  if (form === FORMS.contact_sales && !d.message) errs.push("A short message is required.");
  if (/https?:\/\//i.test(d.name) || /https?:\/\//i.test(d.company)) errs.push("Invalid characters.");
  return errs;
}

function isRateLimited_(email) {
  var cache = CacheService.getScriptCache();
  var key = "rl_" + Utilities.base64EncodeWebSafe(String(email).toLowerCase()).slice(0, 200);
  var n = Number(cache.get(key) || 0);
  if (n >= CONFIG.MAX_PER_EMAIL_PER_HOUR) return true;
  cache.put(key, String(n + 1), 3600);
  return false;
}

// Prevent spreadsheet formula injection (values starting with = + - @)
function safe_(v) {
  v = v == null ? "" : v;
  return typeof v === "string" && /^[=+\-@]/.test(v) ? "'" + v : v;
}

function esc_(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// ===== Meta Conversions API ==================================================
// Sends the lead to Meta with the same event_id the browser Pixel used, so Meta counts it once.
// Personal data is SHA-256 hashed before it leaves, as Meta requires.
function sha256_(v) {
  v = String(v == null ? "" : v).trim().toLowerCase();
  if (!v) return "";
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, v, Utilities.Charset.UTF_8)
    .map(function (b) { return ("0" + (b & 255).toString(16)).slice(-2); }).join("");
}
function publicIp_(ip) {
  ip = String(ip || "").replace(/^::ffff:/, "");
  return ip && !/^(10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::1$|fc|fd|fe80)/i.test(ip) ? ip : "";
}
function metaLead_(form, d, saved) {
  var props = PropertiesService.getScriptProperties();
  var token = props.getProperty("META_CAPI_TOKEN");
  if (!token || !CONFIG.META_DATASET_ID) return;            // not set up: skip quietly
  if (d.ads_consent !== "yes") return;                       // the visitor did not accept advertising cookies
  var parts = String(d.name || "").trim().split(/\s+/);
  var phone = String(d.phone || "").replace(/\D/g, "");
  if (phone.length === 10) phone = "91" + phone;          // Indian number typed without the country code
  var user = { em: [sha256_(d.email)], ph: phone ? [sha256_(phone)] : [], fn: [sha256_(parts[0])], external_id: [sha256_(d.email)] };
  if (parts.length > 1) user.ln = [sha256_(parts[parts.length - 1])];
  if (d.fbp) user.fbp = d.fbp;
  if (d.fbc) user.fbc = d.fbc;
  if (d.user_agent) user.client_user_agent = d.user_agent;
  var ip = publicIp_(d.client_ip); if (ip) user.client_ip_address = ip;
  var page = String(d.page || "").split("?")[0];
  var body = {
    data: [{
      event_name: "Lead",
      event_time: Math.floor(Date.now() / 1000),
      event_id: d.event_id || saved.id,
      action_source: "website",
      event_source_url: page ? "https://" + page : CONFIG.SITE_URL,
      user_data: user,
      custom_data: { content_name: form.label, content_category: form.prefix, lead_id: saved.id }
    }]
  };
  var test = props.getProperty("META_TEST_EVENT_CODE");
  if (test) body.test_event_code = test;
  var res = UrlFetchApp.fetch("https://graph.facebook.com/" + CONFIG.META_API_VERSION + "/" + CONFIG.META_DATASET_ID + "/events?access_token=" + encodeURIComponent(token), {
    method: "post", contentType: "application/json", payload: JSON.stringify(body), muteHttpExceptions: true
  });
  if (res.getResponseCode() !== 200) console.error("meta capi " + res.getResponseCode() + ": " + res.getContentText().slice(0, 300));
}

// Run this once from the editor after setting META_CAPI_TOKEN (and META_TEST_EVENT_CODE):
// a test Lead should show under Events Manager → Test events within a minute.
function testMetaLead() {
  metaLead_(FORMS.contact_sales, { name: "Test Lead", email: "test@example.com", phone: "+91 9876543210", page: "sublimehr.com/contact/", event_id: "test-" + Date.now(), ads_consent: "yes" }, { id: "CT-TEST" });
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ===== Sheets =================================================================
function sheet_(form) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(form.tab);
  if (!sh) { sh = ss.insertSheet(form.tab); }
  var cols = columns_(form);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, cols.length).setValues([cols.map(function (c) { return c[1]; })]).setFontWeight("bold").setBackground("#2F72B8").setFontColor("#FFFFFF").setVerticalAlignment("middle");
    sh.setFrozenRows(1);
    sh.setFrozenColumns(3);
    sh.setColumnWidth(1, 80); sh.setColumnWidth(2, 130); sh.setColumnWidth(3, 110);
    for (var c = 4; c <= cols.length; c++) sh.setColumnWidth(c, cols[c - 1][0] === "message" || cols[c - 1][0] === "notes" ? 320 : 160);
    var last = colLetter_(cols.length);
    sh.getRange("B2:B").setNumberFormat("dd mmm yyyy, HH:mm");
    sh.getRange(colLetter_(colIndex_(form, "handled")) + "2:" + colLetter_(colIndex_(form, "handled"))).setNumberFormat("dd mmm yyyy, HH:mm");
    sh.getRange("A2:" + last).setVerticalAlignment("top").setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);
    // Status dropdown
    sh.getRange("C2:C").setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).setAllowInvalid(false).build());
    // Colours by status: New (unread) stands out, finished ones fade
    var area = sh.getRange("A2:" + last);
    sh.setConditionalFormatRules([
      rule_(area, '=$C2="New"', "#FFF1BF", true, null),
      rule_(area, '=$C2="In progress"', "#E3F0FF", false, null),
      rule_(area, '=$C2="Won"', "#DDF6E8", false, null),
      rule_(area, '=OR($C2="Lost",$C2="Spam")', null, false, "#8A94A6")
    ]);
  }
  return sh;
}

function rule_(range, formula, bg, bold, fontColor) {
  var b = SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(formula).setRanges([range]);
  if (bg) b.setBackground(bg);
  if (bold) b.setBold(true);
  if (fontColor) b.setFontColor(fontColor);
  return b.build();
}

function nextId_(form) {
  var props = PropertiesService.getScriptProperties(), key = "seq_" + form.prefix;
  var n = Number(props.getProperty(key) || 0) + 1;
  props.setProperty(key, String(n));
  return form.prefix + "-" + ("0000" + n).slice(-4);
}

function appendLead_(form, d) {
  var sh = sheet_(form), id = nextId_(form);
  var src = [d.utm_source, d.utm_medium, d.utm_campaign].filter(Boolean).join(" / ");
  var values = { id: id, received: new Date(), status: UNREAD, page: d.page, source: [src, d.referrer].filter(Boolean).join(" · "), handled: "", notes: "" };
  var row = columns_(form).map(function (c) { var v = c[0] in values ? values[c[0]] : d[c[0]]; return v instanceof Date ? v : safe_(v); });
  sh.appendRow(row);
  var r = sh.getLastRow();
  return { id: id, row: r, link: SpreadsheetApp.getActiveSpreadsheet().getUrl() + "#gid=" + sh.getSheetId() + "&range=A" + r };
}

// ===== Messages ===============================================================
function notifyTeam_(form, d, saved) {
  var rows = [["Lead ID", saved.id]].concat(form.fields.map(function (f) { return [f[1], d[f[0]]]; }))
    .concat([["Page", d.page], ["Source", [d.utm_source, d.utm_medium, d.utm_campaign].filter(Boolean).join(" / ")]])
    .filter(function (r) { return r[1]; });

  var html = '<div style="font-family:Arial,sans-serif;color:#0B1B33">' +
    '<h2 style="color:#2F72B8;margin:0 0 4px">New ' + esc_(form.label) + " — " + esc_(d.company || d.name) + "</h2>" +
    '<p style="margin:0 0 12px;color:#5B6B84">Status: New (unread). Change the Status in the sheet when you have seen it.</p>' +
    '<table cellpadding="8" style="border-collapse:collapse;font-size:14px">' +
    rows.map(function (r) {
      return '<tr><td style="border-bottom:1px solid #E3E9F2;color:#5B6B84;white-space:nowrap">' + esc_(r[0]) +
        '</td><td style="border-bottom:1px solid #E3E9F2">' + esc_(r[1]).replace(/\n/g, "<br>") + "</td></tr>";
    }).join("") + "</table>" +
    '<p style="margin-top:16px"><a href="tel:' + esc_(d.phone) + '">Call</a> · <a href="https://wa.me/' + String(d.phone).replace(/\D/g, "") +
    '">WhatsApp</a> · <a href="' + saved.link + '">Open this row</a></p></div>';

  MailApp.sendEmail({
    to: recipients_(),
    replyTo: d.email,
    name: CONFIG.COMPANY_NAME + " Website",
    subject: "[" + CONFIG.COMPANY_NAME + "] NEW " + form.label + " " + saved.id + ": " + (d.company || d.name) + " (" + d.name + ")",
    htmlBody: html,
    body: rows.map(function (r) { return r[0] + ": " + r[1]; }).join("\n") + "\n" + saved.link
  });
}

function confirmLead_(form, d) {
  var first = String(d.name).split(" ")[0];
  var html = '<div style="font-family:Arial,sans-serif;color:#0B1B33;font-size:15px;line-height:1.6">' +
    "<p>Hi " + esc_(first) + ",</p>" +
    "<p>Thanks for contacting " + CONFIG.COMPANY_NAME + ". We've received your request (" + esc_(form.label) +
    ") and an HR specialist will get back to you within 1 business day.</p>" +
    '<p>Need a faster answer? Call <a href="tel:' + CONFIG.PHONE + '">' + CONFIG.PHONE + '</a> or <a href="' + CONFIG.WHATSAPP_URL + '">chat on WhatsApp</a>.</p>' +
    "<p>— Team " + CONFIG.COMPANY_NAME + "</p></div>";
  MailApp.sendEmail({
    to: d.email,
    name: CONFIG.COMPANY_NAME,
    replyTo: CONFIG.NOTIFY_EMAILS[0],
    subject: "We've received your request — " + CONFIG.COMPANY_NAME,
    htmlBody: html
  });
}

function telegram_(text) {
  if (!CONFIG.TELEGRAM_BOT_TOKEN || !CONFIG.TELEGRAM_CHAT_ID) return;
  UrlFetchApp.fetch("https://api.telegram.org/bot" + CONFIG.TELEGRAM_BOT_TOKEN + "/sendMessage", {
    method: "post", contentType: "application/json", muteHttpExceptions: true,
    payload: JSON.stringify({ chat_id: CONFIG.TELEGRAM_CHAT_ID, text: text, disable_web_page_preview: true })
  });
}

// ===== One-time setup =========================================================
// Run setup once from the editor. It makes the three tabs and the Summary tab, and sets up the twice-daily digest.
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  ss.setSpreadsheetTimeZone(CONFIG.TIME_ZONE);
  FORM_ORDER.forEach(function (k) { sheet_(FORMS[k]); });
  summary_(ss);

  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === "sendDigest") ScriptApp.deleteTrigger(t); });
  CONFIG.DIGEST_HOURS.forEach(function (h) { ScriptApp.newTrigger("sendDigest").timeBased().atHour(h).everyDays(1).inTimezone(CONFIG.TIME_ZONE).create(); });

  var first = ss.getSheetByName("Summary"); if (first) ss.setActiveSheet(first);
  console.log("Ready: " + ss.getUrl());
}

function summary_(ss) {
  var sh = ss.getSheetByName("Summary") || ss.insertSheet("Summary", 0);
  sh.clear();
  sh.getRange(1, 1, 1, 6).setValues([["Form", "Total", "Unread (New)", "Read / handled", "In progress", "Last received"]]).setFontWeight("bold").setBackground("#2F72B8").setFontColor("#FFFFFF");
  FORM_ORDER.forEach(function (k, i) {
    var f = FORMS[k], t = "'" + f.tab + "'!", r = i + 2;
    sh.getRange(r, 1).setValue(f.tab);
    sh.getRange(r, 2, 1, 5).setFormulas([[
      "=COUNTA(" + t + "A2:A)",
      '=COUNTIF(' + t + 'C2:C,"New")',
      "=B" + r + "-C" + r,
      '=COUNTIF(' + t + 'C2:C,"In progress")',
      "=IFERROR(MAX(" + t + "B2:B),\"\")"
    ]]);
  });
  sh.getRange(5, 1).setValue("All forms");
  sh.getRange(5, 2, 1, 5).setFormulas([["=SUM(B2:B4)", "=SUM(C2:C4)", "=SUM(D2:D4)", "=SUM(E2:E4)", "=MAX(F2:F4)"]]);
  sh.getRange("A5:F5").setFontWeight("bold");
  sh.getRange("F2:F5").setNumberFormat("dd mmm yyyy, HH:mm");
  sh.getRange("C2:C5").setFontWeight("bold").setFontColor("#B54708");
  sh.setColumnWidths(1, 6, 140);
  sh.getRange(7, 1).setValue('How it works: every new enquiry arrives with Status "New" (highlighted). Change the Status to Read, In progress, Won, Lost or Spam and it counts as read.').setFontColor("#5B6B84");
  var blank = ss.getSheetByName("Sheet1");
  if (blank && blank.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(blank);
}

// Handy checks from the editor -------------------------------------------------
// Adds one test lead to each tab (Status "Spam" so it does not count as unread) and sends the real emails.
function testAllForms() {
  FORM_ORDER.forEach(function (k) {
    var form = FORMS[k];
    var d = { intent: k, name: "Test Person", company: "Test Company", email: Session.getActiveUser().getEmail() || CONFIG.NOTIFY_EMAILS[0], phone: "+91 9000000000", message: "This is a test from setup.", page: "/test/", industry: "IT", size: "50", plan: "Professional", modules: "Payroll", topic: "Sales", demo_date: "Tomorrow (Morning)" };
    var saved = appendLead_(form, d);
    sheet_(form).getRange(saved.row, 3).setValue("Spam");
    notifyTeam_(form, d, saved);
  });
  console.log("Test rows added and test emails sent.");
}
