/**
 * 微雨漫作 Wayee Studio — 後台 API（Google Apps Script）
 *
 * 部署方式見 gas/部署說明.md。重點：
 *  1. 在「綁定這份 Google 試算表」的 Apps Script 貼上這個檔案
 *  2. 專案設定 → 指令碼屬性，新增：
 *       ADMIN_PASSWORD  後台登入密碼
 *       GH_TOKEN        GitHub fine-grained token（只需要這個 repo 的 Contents 讀寫）
 *       GH_REPO         例如 sophia/wayee
 *       GH_BRANCH       例如 main（不填預設 main）
 *  3. 部署 → 新增部署作業 → 網頁應用程式：執行身分「我」，存取權「所有人」
 *
 * 資料表（第一次呼叫時自動建立）：
 *   Data      網站內容：每一列是一小段 JSON（key, 序號, 內容），超過儲存格上限會自動分段
 *   Bookings  預約紀錄：網友預約與老師手動輸入的，都在這裡
 */
const CHUNK = 40000;
const DATA_KEYS = ['hero', 'courses', 'schedule', 'crafts', 'photos', 'tagGroups', 'settings'];
const BOOK_HEAD = ['id', '日期', '時間', '項目', '人數', '暱稱', '老師', '來源', '備註', '建立時間'];

/* ───────── 進入點 ───────── */
function doGet(e) {
  try {
    const a = (e.parameter || {}).action;
    if (a === 'content') return out({ ok: true, data: readPublic_() });
    return out({ ok: true, name: 'wayee-api' });
  } catch (err) { return out({ ok: false, error: String(err) }); }
}

function doPost(e) {
  try {
    const b = JSON.parse(e.postData.contents || '{}');
    const act = b.action;
    if (act === 'createBooking') return out(createBooking_(b));          // 前台網友預約，不需登入
    if (act === 'login') return out(login_(b.password));
    requireAuth_(b.token);
    switch (act) {
      case 'getAll': return out({ ok: true, data: readAll_(), bookings: listBookings_() });
      case 'save': return out(saveKey_(b.key, b.value));
      case 'upload': return out(uploadImage_(b));
      case 'listBookings': return out({ ok: true, bookings: listBookings_() });
      case 'saveBooking': return out(saveBooking_(b.booking));
      case 'deleteBooking': return out(deleteBooking_(b.id));
      case 'setPassword': return out(setPassword_(b.password));
      default: return out({ ok: false, error: 'unknown action' });
    }
  } catch (err) { return out({ ok: false, error: String(err && err.message || err) }); }
}

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function props_() { return PropertiesService.getScriptProperties(); }

/* ───────── 登入：一組管理密碼，換成 6 小時有效的 token ───────── */
function login_(pw) {
  const cache = CacheService.getScriptCache();
  const fails = +(cache.get('fails') || 0);
  if (fails >= 8) return { ok: false, error: '嘗試次數過多，請 10 分鐘後再試' };
  const real = props_().getProperty('ADMIN_PASSWORD');
  if (!real) return { ok: false, error: '尚未設定 ADMIN_PASSWORD' };
  if (String(pw) !== real) { cache.put('fails', String(fails + 1), 600); return { ok: false, error: '密碼不正確' }; }
  const token = Utilities.getUuid() + Utilities.getUuid();
  cache.put('tok_' + token, '1', 21600);
  return { ok: true, token: token };
}
function requireAuth_(t) {
  if (!t || !CacheService.getScriptCache().get('tok_' + t)) throw new Error('登入已過期，請重新登入');
}
function setPassword_(pw) {
  if (!pw || String(pw).length < 6) return { ok: false, error: '密碼至少 6 個字' };
  props_().setProperty('ADMIN_PASSWORD', String(pw));
  return { ok: true };
}

/* ───────── 網站內容（Data 工作表） ───────── */
function sheet_(name, head) {
  const id = props_().getProperty('SHEET_ID');
  const ss = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('找不到試算表：請在指令碼屬性新增 SHEET_ID');
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); if (head) { sh.appendRow(head); sh.setFrozenRows(1); } }
  return sh;
}
function readAll_() {
  const sh = sheet_('Data', ['key', '序號', '內容（JSON，請勿手動修改）']);
  const rows = sh.getDataRange().getValues().slice(1);
  const parts = {};
  rows.forEach(r => { if (r[0]) (parts[r[0]] = parts[r[0]] || []).push([+r[1], String(r[2])]); });
  const data = {};
  Object.keys(parts).forEach(k => {
    data[k] = JSON.parse(parts[k].sort((a, b) => a[0] - b[0]).map(p => p[1]).join(''));
  });
  return data;
}
function readPublic_() {
  const d = readAll_();
  const pub = {};
  ['hero', 'courses', 'schedule', 'crafts', 'photos', 'tagGroups'].forEach(k => { if (k in d) pub[k] = d[k]; });
  if (d.settings) pub.settings = { capacity: d.settings.capacity };   // 老師名單不公開
  return pub;
}
function saveKey_(key, value) {
  if (DATA_KEYS.indexOf(key) < 0) return { ok: false, error: 'bad key' };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = sheet_('Data', ['key', '序號', '內容（JSON，請勿手動修改）']);
    const last = sh.getLastRow();
    if (last > 1) {
      const keys = sh.getRange(2, 1, last - 1, 1).getValues();
      for (let i = keys.length - 1; i >= 0; i--) if (keys[i][0] === key) sh.deleteRow(i + 2);
    }
    const json = JSON.stringify(value), rows = [];
    for (let i = 0, n = 0; i < json.length || n === 0; i += CHUNK, n++) rows.push([key, n, json.substr(i, CHUNK)]);
    sh.getRange(sh.getLastRow() + 1, 1, rows.length, 3).setValues(rows);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* ───────── 預約（Bookings 工作表） ───────── */
function bookSheet_() { return sheet_('Bookings', BOOK_HEAD); }
function rowToBooking_(r) {
  return { id: r[0], date: fmtDate_(r[1]), time: fmtTime_(r[2]), course: r[3], people: +r[4] || 0, nick: r[5], teacher: r[6], source: r[7], note: r[8], createdAt: r[9] instanceof Date ? r[9].toISOString() : r[9] };
}
function fmtDate_(v) { return v instanceof Date ? Utilities.formatDate(v, 'Asia/Taipei', 'yyyy-MM-dd') : String(v); }
function fmtTime_(v) { return v instanceof Date ? Utilities.formatDate(v, 'Asia/Taipei', 'HH:mm') : String(v || ''); }
function listBookings_() {
  const sh = bookSheet_(), last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, BOOK_HEAD.length).getValues().filter(r => r[0]).map(rowToBooking_);
}
function bookingRow_(b) {
  return [b.id, "'" + b.date, "'" + (b.time || ''), b.course || '', +b.people || 1, b.nick || '', b.teacher || '', b.source || 'manual', b.note || '', b.createdAt || new Date().toISOString()];
}
function createBooking_(b) {
  const nick = String(b.nick || '').trim().slice(0, 40);
  if (!nick || !/^\d{4}-\d{2}-\d{2}$/.test(String(b.date))) return { ok: false, error: 'bad request' };
  const rec = { id: Utilities.getUuid().slice(0, 8), date: b.date, time: String(b.time || ''), course: String(b.course || '').slice(0, 80), people: Math.min(20, Math.max(1, +b.people || 1)), nick: nick, teacher: '', source: 'web', note: '' };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { bookSheet_().appendRow(bookingRow_(rec)); } finally { lock.releaseLock(); }
  return { ok: true, id: rec.id };
}
function saveBooking_(b) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = bookSheet_();
    if (!b.id) { b.id = Utilities.getUuid().slice(0, 8); b.source = b.source || 'manual'; sh.appendRow(bookingRow_(b)); return { ok: true, id: b.id }; }
    const last = sh.getLastRow(), ids = last > 1 ? sh.getRange(2, 1, last - 1, 1).getValues() : [];
    for (let i = 0; i < ids.length; i++) if (ids[i][0] === b.id) {
      const old = sh.getRange(i + 2, 8, 1, 3).getValues()[0];       // 來源、建立時間不被覆蓋
      b.source = old[0] || b.source; b.createdAt = old[2] || b.createdAt;
      sh.getRange(i + 2, 1, 1, BOOK_HEAD.length).setValues([bookingRow_(b)]);
      return { ok: true, id: b.id };
    }
    return { ok: false, error: '找不到這筆預約' };
  } finally { lock.releaseLock(); }
}
function deleteBooking_(id) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = bookSheet_(), last = sh.getLastRow();
    if (last < 2) return { ok: true };
    const ids = sh.getRange(2, 1, last - 1, 1).getValues();
    for (let i = ids.length - 1; i >= 0; i--) if (ids[i][0] === id) sh.deleteRow(i + 2);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* ───────── 照片上傳：直接 commit 到 GitHub repo ───────── */
function uploadImage_(b) {
  const p = props_(), token = p.getProperty('GH_TOKEN'), repo = p.getProperty('GH_REPO'), branch = p.getProperty('GH_BRANCH') || 'main';
  if (!token || !repo) return { ok: false, error: '尚未設定 GH_TOKEN / GH_REPO，無法上傳照片' };
  const folder = String(b.folder || 'misc').replace(/[^a-zA-Z0-9_-]/g, '');
  const base = String(b.name || 'photo').replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'photo';
  const path = 'public/images/uploads/' + folder + '/' + Utilities.formatDate(new Date(), 'Asia/Taipei', 'yyyyMMddHHmmss') + '-' + base + (b.ext === 'webp' ? '.webp' : '.jpg');
  const res = UrlFetchApp.fetch('https://api.github.com/repos/' + repo + '/contents/' + path.split('/').map(encodeURIComponent).join('/'), {
    method: 'put', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'User-Agent': 'wayee-admin' },
    payload: JSON.stringify({ message: 'admin upload: ' + path, content: b.data, branch: branch })
  });
  const code = res.getResponseCode();
  if (code !== 201 && code !== 200) return { ok: false, error: 'GitHub 回應 ' + code + '：' + res.getContentText().slice(0, 200) };
  return { ok: true, path: path };
}
