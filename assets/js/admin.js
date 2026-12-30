/* 後台：預約日曆、主視覺、主題課程、每月課表、其他手作、照片牆、設定
   - 有填 data/config.js 的 api → 連 Google Sheet（正式模式）
   - 沒填 → 示範模式：資料只存在這個瀏覽器，方便先操作看看 */
(() => {
  const M = window.WAYEE_MODEL, CFG = (window.WAYEE_CONFIG || {}).api || '', DEMO = !CFG;
  const $ = (s, r = document) => r.querySelector(s);
  const clone = o => JSON.parse(JSON.stringify(o));
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const WEEK = '日一二三四五六';

  /* ───── 小工具：建立 DOM ───── */
  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className = v;
      else if (k === 'value') el.value = v;
      else if (k === 'checked') el.checked = !!v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    kids.flat(9).forEach(c => { if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(c)); });
    return el;
  }
  let toastT;
  const toast = m => { const t = $('#toast') || document.body.appendChild(h('p', { id: 'toast', role: 'status' })); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2400); };

  /* ───── API（正式 / 示範） ───── */
  let token = sessionStorage.getItem('wayee-token') || '';
  const demoDB = () => { try { return JSON.parse(localStorage.getItem('wayee-demo')) || { data: {}, bookings: null }; } catch { return { data: {}, bookings: null }; } };
  const demoSave = db => { try { localStorage.setItem('wayee-demo', JSON.stringify(db)); } catch { toast('示範模式空間不足，照片太多了'); } };
  async function call(action, payload = {}) {
    if (DEMO) {
      const db = demoDB();
      if (action === 'login') return { ok: true, token: 'demo' };
      if (action === 'listBookings') return { ok: true, bookings: db.bookings || demoBookings() };
      if (action === 'getAll') return { ok: true, data: db.data, bookings: db.bookings || demoBookings() };
      if (action === 'save') { db.data[payload.key] = payload.value; demoSave(db); return { ok: true }; }
      if (action === 'saveBooking') { db.bookings = db.bookings || demoBookings(); const b = payload.booking; if (!b.id) { b.id = M.uid('b'); b.source = 'manual'; b.createdAt = b.updatedAt = new Date().toISOString(); db.bookings.push(b); } else { b.updatedAt = new Date().toISOString(); const i = db.bookings.findIndex(x => x.id === b.id); if (i >= 0) db.bookings[i] = { ...db.bookings[i], ...b }; } demoSave(db); return { ok: true, id: b.id }; }
      if (action === 'deleteBooking') { db.bookings = (db.bookings || demoBookings()).filter(b => b.id !== payload.id); demoSave(db); return { ok: true }; }
      if (action === 'upload') return { ok: true, path: `data:image/${payload.ext === 'webp' ? 'webp' : 'jpeg'};base64,${payload.data}` };
      return { ok: true };
    }
    const r = await fetch(CFG, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, token, ...payload }) });
    const j = await r.json();
    if (!j.ok) { if (/過期/.test(j.error || '')) { sessionStorage.removeItem('wayee-token'); token = ''; } throw new Error(j.error || '發生錯誤'); }
    return j;
  }
  function demoBookings() {
    const t = new Date(), m = `${t.getFullYear()}-${pad(t.getMonth() + 1)}`;
    return [
      { id: 'd1', date: `${m}-03`, time: '10:00', course: '貓掌手編織墊', people: 3, nick: 'Amy', teacher: '', source: 'web', note: '', createdAt: '' },
      { id: 'd2', date: `${m}-03`, time: '10:00', course: '黏土手作（自選）', people: 2, nick: '小米媽媽', teacher: '', source: 'manual', note: '另外約同時段', createdAt: '' },
      { id: 'd3', date: `${m}-12`, time: '14:00', course: '聖誕黏土手作', people: 4, nick: 'Cindy', teacher: '', source: 'web', note: '', createdAt: '' }
    ];
  }

  /* ───── 狀態 ───── */
  let S = null, bookings = [], dirty = new Set(), tab = ({ courses: 'works', crafts: 'works' })[localStorage.getItem('wayee-tab')] || localStorage.getItem('wayee-tab') || 'calendar';
  let who = null, accounts = [], created = null;     // 目前登入者、帳號清單（管理員才有）、剛建立的帳號
  const ROLE = { admin: '管理員', teacher: '老師' };
  const PREV = {};                                   // 剛上傳、還沒部署的照片預覽
  const src = p => PREV[p] || p || '';
  const mark = (...k) => { k.forEach(x => dirty.add(x)); paintSave(); paint(); };
  /* ───── 儲存中：按鈕換成轉圈圈＋文字，避免重複點擊 ───── */
  let saving = false;
  const spin = (btn, text) => btn.replaceChildren(h('i', { class: 'spin', 'aria-hidden': 'true' }), text);
  function paintSave() {
    const b = $('#saveBtn'); if (!b) return;
    b.disabled = saving || !dirty.size; b.classList.toggle('busy', saving);
    if (saving) spin(b, '儲存中'); else b.textContent = dirty.size ? `儲存變更（${dirty.size}）` : '已儲存';
  }
  async function busy(btn, text, task) {
    if (btn.classList.contains('busy')) return;
    const old = [...btn.childNodes];
    btn.classList.add('busy'); btn.disabled = true; spin(btn, text);
    try { return await task(); } finally { btn.classList.remove('busy'); btn.disabled = false; btn.replaceChildren(...old); }
  }

  /* ───── 未儲存標示：和「資料庫裡的版本」比對，有新增、修改、換順序的項目就浮起來 ───── */
  const TRACKED = ['hero', 'works', 'schedule'];
  let saved = new WeakMap(), marks = [];
  /* 欄位順序、空值、數字或文字的差異不算修改 */
  const sig = v => Array.isArray(v) ? `[${v.map(sig)}]` : v && typeof v === 'object'
    ? `{${Object.keys(v).sort().filter(k => v[k] !== undefined && v[k] !== null && v[k] !== false && v[k] !== '').map(k => `${k}:${sig(v[k])}`)}}` : JSON.stringify(String(v));
  const snapshot = k => S[k].map(o => [o, sig(o)]);
  const keep = snap => snap.forEach(([o, s], i) => saved.set(o, { s, i }));
  function unsaved(key, o) {
    const was = saved.get(o); if (!was) return true;
    if (was.s !== sig(o)) return true;
    if (key === 'schedule') return false;          // 課表依日期排序，沒有手動順序
    const old = S[key].filter(x => saved.has(x));  // 只比原有項目的相對順序，新增、刪除不會牽連別人
    return old.indexOf(o) !== [...old].sort((a, b) => saved.get(a).i - saved.get(b).i).indexOf(o);
  }
  const watch = (el, key, o) => { marks.push([el, key, o]); return el; };
  function paint() { marks.forEach(([el, key, o]) => { const u = unsaved(key, o); el.classList.toggle('unsaved', u); if (u) el.title = '尚未儲存'; else el.removeAttribute('title'); }); }

  const feeVal = v => { const t = String(v ?? '').trim(); return /^\d+$/.test(t) ? +t : t; };   // 純數字存數字，其他存文字
  const COLLECTIONS = { hero: () => S.hero, works: () => S.works, schedule: () => S.schedule, photos: () => S.photos, tagGroups: () => S.tagGroups, settings: () => S.settings };

  async function load() {
    const res = await call('getAll'), D = clone(window.WAYEE_DATA);
    const seeded = Object.keys(res.data || {});
    M.merge(D, res.data);
    S = { hero: D.hero, works: D.works, schedule: D.schedule, photos: D.photos, tagGroups: D.tagGroups, settings: D.settings, links: D.links, seeded };
    S.settings.teachers = S.settings.teachers || [];
    S.hero.forEach(x => { if (/^craft\.html/.test(x.link || '')) { x.link = x.link.replace(/^craft\.html/, 'course.html'); dirty.add('hero'); } });   // 舊的其他手作內頁網址 → 作品頁
    if (!(res.data && res.data.works)) dirty.add('works');                                            // 第一次：把合併後的作品說明存進 Google Sheet
    saved = new WeakMap(); TRACKED.forEach(k => keep(snapshot(k)));
    bookings = res.bookings || [];
    who = res.me || null; accounts = res.accounts || [];
  }
  async function saveAll() {
    if (saving) return;
    saving = true; paintSave();
    try { await saveDirty(); } finally { saving = false; paintSave(); }
  }
  async function saveDirty() {
    const keys = [...dirty];
    for (const k of keys) {
      const value = clone(COLLECTIONS[k]()), snap = TRACKED.includes(k) && snapshot(k);
      await call('save', { key: k, value });
      if (snap) keep(snap);
      if (JSON.stringify(COLLECTIONS[k]()) === JSON.stringify(value)) dirty.delete(k);   // 儲存途中又改過的，保留為未儲存
      S.seeded.push(k);
    }
    try { await applyPending(); } catch (e) { dirty.add('schedule'); render(); throw new Error(`課表已儲存，但有預約沒更新成功，請再按一次儲存（${e.message}）`); }
    render();
    toast(DEMO ? '已儲存（示範模式：只存在這個瀏覽器）' : '已儲存到 Google Sheet');
  }
  addEventListener('beforeunload', e => { if (dirty.size) { e.preventDefault(); e.returnValue = ''; } });

  /* ───── 圖片 ───── */
  /* 上傳前自動壓縮：長邊最多 1600px、WebP 品質 85；瀏覽器不支援輸出 WebP 時（例如 iPhone Safari）改存 JPG 品質 85 */
  function resize(file, max = 1600, q = .85) {
    return new Promise((ok, no) => {
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => {
        const k = Math.min(1, (DEMO ? 700 : max) / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        const g = c.getContext('2d');
        const draw = () => { g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height); };
        draw();
        let out = c.toDataURL('image/webp', DEMO ? .7 : q), ext = 'webp';
        if (!out.startsWith('data:image/webp')) {   // JPG 沒有透明度，先鋪白底
          g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); draw();
          out = c.toDataURL('image/jpeg', DEMO ? .7 : q); ext = 'jpg';
        }
        URL.revokeObjectURL(url); ok({ url: out, data: out.split(',')[1], ext });
      };
      im.onerror = () => no(new Error('讀不到這張圖片')); im.src = url;
    });
  }
  async function upload(file, folder) {
    const img = await resize(file);
    const r = await call('upload', { folder, name: file.name, data: img.data, ext: img.ext });
    PREV[r.path] = img.url;
    return r.path;
  }
  /* 單張圖片欄位 */
  function imgField(o, key, folder, label = '照片') {
    const keys = curKeys;
    const th = h('img', { class: 'thumb', alt: '', src: src(o[key]) }), tx = h('input', { value: o[key] || '', placeholder: '照片路徑或網址' });
    const file = h('input', { type: 'file', accept: 'image/*', hidden: true });
    tx.onchange = () => { o[key] = tx.value.trim(); th.src = src(o[key]); mark(...curKeys); };
    file.onchange = async () => { if (!file.files[0]) return; try { toast('上傳中…'); o[key] = await upload(file.files[0], folder); tx.value = o[key].startsWith('data:') ? '（已上傳）' : o[key]; th.src = src(o[key]); mark(...keys); toast('上傳完成'); } catch (e) { toast(e.message); } };
    return h('div', { class: 'img' }, th, h('div', { class: 'ctl' }, h('span', { class: 'hint' }, label), tx, h('div', { class: 'btns' }, h('button', { class: 'btn small ghost', type: 'button', onclick: () => file.click() }, '上傳照片'), file)));
  }
  /* 多張圖片 */
  function imgList(arr, folder, label) {
    const box = h('div', { class: 'imgs' });
    const draw = () => {
      box.replaceChildren(...arr.map((p, i) => {
        const w = { v: p }; const f = imgField({ get v() { return arr[i]; }, set v(x) { arr[i] = x; } }, 'v', folder, `${label} ${i + 1}`);
        f.querySelector('.btns').append(
          h('button', { class: 'btn small ghost', type: 'button', disabled: i === 0, onclick: () => { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; mark(...curKeys); draw(); } }, '←'),
          h('button', { class: 'btn small ghost', type: 'button', disabled: i === arr.length - 1, onclick: () => { [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; mark(...curKeys); draw(); } }, '→'),
          h('button', { class: 'btn small danger', type: 'button', onclick: () => { arr.splice(i, 1); mark(...curKeys); draw(); } }, '移除'));
        return f;
      }), h('button', { class: 'btn small ghost', type: 'button', onclick: () => { arr.push(''); mark(...curKeys); draw(); } }, '＋ 新增一張'));
    };
    draw(); return box;
  }
  let curKeys = [];
  /* 表單欄位 */
  function F(label, o, key, { type = 'text', area, rows, ph, list, hint } = {}) {
    const el = area ? h('textarea', { rows: rows || 4, placeholder: ph }) : h('input', { type, placeholder: ph, list });
    el.value = Array.isArray(o[key]) ? o[key].join('、') : (o[key] ?? '');
    el.onchange = () => { o[key] = type === 'number' ? +el.value : (Array.isArray(o[key]) ? el.value.split(/[、,，\s]+/).filter(Boolean) : el.value); mark(...curKeys); };
    return h('label', { class: 'f' }, h('span', { class: 't' }, label), el, hint && h('span', { class: 'hint' }, hint));
  }
  const CHK = (label, o, key, after) => h('label', { class: 'f chk' }, h('input', { type: 'checkbox', checked: o[key], onchange: e => { o[key] = e.target.checked; mark(...curKeys); after && after(); } }), label);
  const slug = () => 'c' + Math.random().toString(36).slice(2, 7);
  const confirmDel = m => confirm(m);

  /* ═════════ 預約日曆 ═════════ */
  let calMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1), calSel = ymd(new Date()), calTeacher = '';
  const me = () => localStorage.getItem('wayee-me') || '';
  const cap = () => +S.settings.capacity || 10;
  const inSession = (s, t) => s.open ? M.inOpen(s, t) : (t || '') === (s.time || '');
  /* 開放日：每筆預約佔 1.5 小時，回傳從 time 起 1.5 小時內同時在場的最多人數 */
  function peakAt(date, time) {
    const from = M.toMin(time), list = bookings.filter(b => b.date === date && b.time).map(b => [M.toMin(b.time), +b.people || 0]);
    const points = [from, ...list.map(x => x[0]).filter(t => t > from && t < from + M.SLOT)];
    return Math.max(...points.map(p => list.reduce((n, [t, k]) => n + (t <= p && p < t + M.SLOT ? k : 0), 0)));
  }
  /* 最新修改日：顯示成 2026/12/10 17:34（台北時間） */
  function fmtStamp(v) {
    if (!v) return '';
    const d = new Date(v); if (isNaN(d)) return String(v);
    const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }
  /* 一天內的時段：開課行程＋預約，依「開始時間」分組 */
  function slotsOf(date) {
    const g = {};
    const at = t => g[t || ''] = g[t || ''] || { time: t || '', classes: [], books: [] };
    const day = S.schedule.filter(s => s.date === date), opens = day.filter(s => s.open);
    day.filter(s => !s.open).forEach(s => at(s.time).classes.push(s));
    bookings.filter(b => b.date === date).forEach(b => at(b.time).books.push(b));
    if (opens.length) Object.values(g).forEach(x => { x.classes.push(...opens.filter(o => inSession(o, x.time))); if (x.time) x.peak = peakAt(date, x.time); });
    return Object.values(g).sort((a, b) => a.time.localeCompare(b.time));
  }
  const className = s => s.market ? '市集擺攤' : s.open ? (s.title || '手作自由選') : s.course ? ((S.works.find(c => c.id === s.course) || {}).name || s.course) : (s.title || '手作課');
  const used = sl => sl.books.reduce((n, b) => n + (+b.people || 0), 0);
  const capOf = s => M.capOf(s, cap());                                        // 場次名額：手動名額優先，否則教室座位數
  /* 時段名額：看這個時段的開課行程（固定場次優先，再看整天開放）；沒有開課行程就用教室座位數 */
  const slotCap = sl => { const c = sl.classes.filter(x => !x.market), f = c.filter(x => !x.open); return (f.length ? f : c).length ? Math.max(...(f.length ? f : c).map(capOf)) : cap(); };
  const level = (n, c = cap()) => n >= c ? 'full' : n >= c * .8 ? 'warn' : '';   // 達到名額＝額滿（前台停止預約；後台仍可加人）

  const cats = () => M.catList(S.tagGroups);
  const itemsOf = s => M.items(s, S.works, cats());
  const optionNames = s => [...(s.cats || []), ...itemsOf(s).map(i => i.name)];   // 開放日可能被預約的名稱
  /* LINE 訊息狀態：只有「官網預約、用 LINE 登入」的才有 LINE 帳號可以傳；狀態由後台程式寫入，這裡只負責顯示與重送 */
  const lineShort = st => /^已傳/.test(st || '') ? st : /^失敗/.test(st || '') ? '失敗' : /^略過/.test(st || '') ? '略過' : '未傳';
  const resendLine = (btn, b, kind) => {
    const field = kind === 'remind' ? 'remind' : 'confirm';
    if (!confirm(`要重新傳「${field === 'remind' ? '提醒' : '確認'}訊息」給 ${b.nick} 嗎？`)) return;
    busy(btn, '傳送中', async () => {
      try { const r = await call('resendLine', { id: b.id, kind: field }); b[field] = r.status || '已傳（示範）'; toast('已重送'); }
      catch (e) { b[field] = '失敗：' + e.message; toast(e.message); }
      render();
    });
  };
  const lineCell = b => !b.uid ? h('span', { class: 'hint' }, '—') : h('div', { class: 'linecell' }, [['確認', 'confirm'], ['提醒', 'remind']].map(([name, field]) => h('div', {},
    h('span', { class: `badge ${/^已傳/.test(b[field] || '') ? 'ok' : /^失敗/.test(b[field] || '') ? 'bad' : /^略過/.test(b[field] || '') ? 'off' : 'man'}`, title: b[field] || '' }, `${name} ${lineShort(b[field])}`),
    h('button', { class: 'btn small ghost', type: 'button', onclick: e => resendLine(e.currentTarget, b, field) }, '重送'))));
  function bookingDialog(b) {
    const isNew = !b.id, dl = h('dialog'), d = { ...b };
    const names = [...new Set([...S.schedule.flatMap(s => s.open ? optionNames(s) : [className(s)]), ...S.works.map(c => c.name)])];
    const teacher = h('select', { onchange: e => d.teacher = e.target.value }, h('option', { value: '' }, '未指定'), S.settings.teachers.map(t => h('option', { value: t, selected: t === d.teacher }, t)));
    const mk = (l, k, type = 'text', extra = {}) => { const i = h('input', { type, value: d[k] ?? '', ...extra }); i.oninput = () => d[k] = type === 'number' ? +i.value : i.value; return h('label', { class: 'f' }, h('span', { class: 't' }, l), i); };
    dl.append(h('h2', {}, isNew ? '新增預約' : '編輯預約'),
      h('div', { class: 'row' }, mk('日期', 'date', 'date', { required: true }), mk('開始時間', 'time', 'time')),
      h('datalist', { id: 'cn' }, names.map(n => h('option', { value: n }))), mk('項目（課程名稱）', 'course', 'text', { list: 'cn' }),
      h('div', { class: 'row' }, mk('人數', 'people', 'number', { min: 1, max: 30 }), mk('暱稱', 'nick')),
      h('label', { class: 'f' }, h('span', { class: 't' }, '老師'), teacher), mk('備註', 'note'),
      h('div', { class: 'dlgbtn' }, !isNew && h('button', { class: 'btn danger', type: 'button', onclick: e => { if (!confirmDel('確定刪除這筆預約？')) return; busy(e.currentTarget, '刪除中', async () => { try { await call('deleteBooking', { id: b.id }); } catch (x) { return toast(x.message); } bookings = bookings.filter(x => x.id !== b.id); dl.close(); render(); toast('已刪除'); }); } }, '刪除'), h('span', { style: 'flex:1' }), h('button', { class: 'btn ghost', type: 'button', onclick: () => dl.close() }, '取消'),
        h('button', { class: 'btn', type: 'button', onclick: e => {
          if (!d.date || !d.course || !d.nick) return toast('請填日期、項目和暱稱');
          d.people = Math.max(1, +d.people || 1);
          busy(e.currentTarget, '儲存中', async () => {
          try { const r = await call('saveBooking', { booking: d }); if (isNew) bookings.push({ ...d, id: r.id, source: 'manual' }); else Object.assign(bookings.find(x => x.id === b.id), d); } catch (e) { return toast(e.message); }
          calSel = d.date; const dd = new Date(d.date + 'T00:00'); calMonth = new Date(dd.getFullYear(), dd.getMonth(), 1);
          dl.close(); render(); toast('已儲存');
          });
        } }, '儲存')));
    dl.onclose = () => dl.remove(); document.body.append(dl); dl.showModal();
  }

  function viewCalendar(box) {
    const y = calMonth.getFullYear(), m = calMonth.getMonth(), lead = calMonth.getDay(), days = new Date(y, m + 1, 0).getDate(), today = ymd(new Date());
    const teachers = S.settings.teachers;
    box.append(h('div', { class: 'top' },
      h('button', { class: 'btn ghost small', onclick: () => { calMonth = new Date(y, m - 1, 1); render(); } }, '‹'),
      h('h2', { style: 'margin:0' }, `${y} 年 ${m + 1} 月`),
      h('button', { class: 'btn ghost small', onclick: () => { calMonth = new Date(y, m + 1, 1); render(); } }, '›'),
      h('button', { class: 'btn ghost small', onclick: () => { calMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1); calSel = today; render(); } }, '今天'),
      h('span', { class: 'grow' }),
      h('label', { class: 'hint' }, '只看老師 ', h('select', { style: 'width:auto', onchange: e => { calTeacher = e.target.value; render(); } }, h('option', { value: '' }, '全部'), teachers.map(t => h('option', { value: t, selected: t === calTeacher }, t)), h('option', { value: '-', selected: calTeacher === '-' }, '未指定'))),
      h('button', { class: 'btn', onclick: () => bookingDialog({ date: calSel, time: '', course: '', people: 1, nick: '', teacher: me(), note: '' }) }, '＋ 新增預約')));
    const grid = h('div', { class: 'cal', role: 'grid' }, [...'日一二三四五六'].map(d => h('div', { class: 'dow' }, d)));
    for (let i = 0; i < lead; i++) grid.append(h('div', { class: 'day out' }));
    for (let d = 1; d <= days; d++) {
      const key = `${y}-${pad(m + 1)}-${pad(d)}`;
      const cell = h('div', { class: `day${key === calSel ? ' sel' : ''}${key === today ? ' today' : ''}`, role: 'button', tabindex: 0, onclick: () => { calSel = key; render(); } }, h('span', { class: 'num' }, d));
      S.schedule.filter(o => o.date === key && o.open).forEach(o => cell.append(h('span', { class: 'chip two zero' }, h('span', { class: 'r' }, h('span', {}, `開放 ${o.time}–${o.end}`)), h('span', { class: 'nm' }, className(o)))));
      slotsOf(key).forEach(sl => {
        const n = sl.peak ?? used(sl), mk = !sl.books.length && sl.classes.length && sl.classes.every(c => c.market);
        /* 課名：優先顯示這個時段的開課行程（和「每月課表」一樣）；整天開放的時段沒有固定課，改顯示大家預約的項目 */
        const fixed = sl.classes.filter(c => !c.open).map(className), booked = sl.books.map(b => b.course).filter(Boolean);
        const names = mk ? [] : [...new Set(fixed.length ? fixed : booked)];
        const c = slotCap(sl);
        cell.append(h('span', { class: `chip two ${mk ? 'mkt' : n === 0 ? 'zero' : level(n, c)}` }, h('span', { class: 'r' }, h('span', {}, `${sl.time || '時間未定'}`), h('b', {}, mk ? '市集' : `${n}/${c}`)), names.length ? h('span', { class: 'nm' }, names.join('、')) : null));
      });
      grid.append(cell);
    }
    for (let i = (lead + days) % 7; i && i < 7; i++) grid.append(h('div', { class: 'day out' }));
    box.append(grid);

    /* 當日明細 */
    const dt = new Date(calSel + 'T00:00'), sl = slotsOf(calSel);
    box.append(h('h3', { style: 'margin-top:22px' }, `${calSel.replace(/-/g, '/')}（${WEEK[dt.getDay()]}）`));
    const opens = S.schedule.filter(o => o.date === calSel && o.open);
    opens.forEach(o => box.append(h('p', { class: 'prep' }, `整天開放 ${o.time}–${o.end}：${className(o)}（每次 1.5 小時，座位以重疊時段計算）`)));
    if (!sl.length) box.append(h('p', { class: 'hint' }, opens.length ? '目前沒有人預約。要加預約請按右上角「新增預約」。' : '這天沒有開課行程，也沒有預約。要加預約請按右上角「新增預約」。'));
    sl.forEach(s => {
      const n = s.peak ?? used(s), c = slotCap(s), lv = level(n, c);
      const mine = b => !calTeacher || (calTeacher === '-' ? !b.teacher : b.teacher === calTeacher);
      const prep = {}; s.books.forEach(b => prep[b.course] = (prep[b.course] || 0) + (+b.people || 0));
      box.append(h('section', { class: 'slot' },
        h('header', {}, h('h3', {}, s.time || '時間未定'), h('span', {}, s.peak === undefined ? `已有 ${n} ／ ${c} 人` : `此時間開始 ${used(s)} 人；1.5 小時內最多同時 ${n} ／ ${c} 人`), h('div', { class: `bar ${lv}` }, h('i', { style: `width:${Math.min(100, n / c * 100)}%` })),
          lv === 'full' && h('span', { class: 'badge', style: 'background:#F7DCDC;color:#a33' }, n > c ? `超過名額 ${n - c} 人` : '名額已滿'),
          h('button', { class: 'btn small ghost', onclick: () => bookingDialog({ date: calSel, time: s.time, course: '', people: 1, nick: '', teacher: me(), note: '' }) }, '＋ 這個時段加預約')),
        s.classes.length > 0 && h('p', { class: 'prep' }, '開課行程：', s.classes.map(c => className(c)).join('、')),
        Object.keys(prep).length > 0 && h('p', { class: 'prep' }, '備課：', Object.entries(prep).map(([k, v]) => h('span', {}, h('b', {}, k), ` ${v} 人　`))),
        s.books.length ? h('div', { class: 'tw' }, h('table', { class: 't' }, h('thead', {}, h('tr', {}, ['項目', '暱稱', '人數', '老師', '來源', 'LINE 訊息', '備註', '最新修改日', ''].map(x => h('th', {}, x)))),
          h('tbody', {}, s.books.filter(mine).map(b => h('tr', {}, h('td', {}, b.course), h('td', {}, b.nick), h('td', {}, b.people), h('td', {}, b.teacher || h('span', { class: 'hint' }, '未指定')), h('td', {}, h('span', { class: `badge ${b.source === 'web' ? 'web' : 'man'}` }, b.source === 'web' ? '官網預約' : '老師輸入')), h('td', {}, lineCell(b)), h('td', {}, b.note || ''), h('td', { class: 'hint', style: 'white-space:nowrap' }, fmtStamp(b.updatedAt || b.createdAt)), h('td', {}, h('button', { class: 'btn small ghost', onclick: () => bookingDialog(b) }, '編輯'))))))) : h('p', { class: 'hint' }, '目前沒有人預約。')));
    });
  }

  /* ═════════ 主視覺 ═════════ */
  let heroSel = 0;
  const LINKS = [['#calendar', '本月課程'], ['#core', '核心手作課程'], ['#wish', '手作作品'], ['#about', '關於微雨'], ['#contact', '聊聊合作']];
  const ICONS = [['arrow', '箭頭 ↗'], ['calendar', '日曆'], ['heart', '愛心'], ['star', '星星'], ['sparkle', '閃光']];
  const pageLink = (page, id) => `${page}.html?id=${encodeURIComponent(id)}`;
  /* 刪除內頁時，連到它的主視覺改回首頁段落 */
  function unlinkHero(link, to) { S.hero.filter(s => s.link === link).forEach(s => { s.link = to; mark('hero'); }); }
  /* 建議尺寸與裁切示意：數字依官網版型（高度為螢幕 3/4，手機裁切中心偏右 62%）換算 */
  function heroGuide() {
    const key = (cls, title, text) => h('li', {}, h('i', { class: cls }), h('span', {}, h('b', {}, title), text));
    return h('section', { class: 'card guide' },
      h('div', { class: 'crop', role: 'img', 'aria-label': '2000 乘 1200 的照片中，手機大約顯示寬度 36% 到 78% 的直條，電腦大約顯示高度 17% 到 83% 的橫帶' },
        h('div', { class: 'pc' }, h('span', {}, '電腦')), h('div', { class: 'phone' }, h('span', {}, '手機')), h('div', { class: 'safe' }, '主體放這裡')),
      h('div', {}, h('h3', { style: 'margin-top:0' }, '建議上傳：寬 2000 × 高 1200 px（橫式）'),
        h('ul', {},
          key('k-phone', '手機：', '約中間偏右 830 × 1200 px（左起 725～1555）'),
          key('k-pc', '電腦：', '約中間 2000 × 800 px（上起 200～1000）'),
          key('k-safe', '兩邊都看得到：', '約 830 × 800 px')),
        h('p', { class: 'hint' }, '實際範圍會隨螢幕大小略有不同。官網會在照片上疊文字（電腦在左下、手機在下方），重要的主體盡量放在中間偏上。')));
  }
  function viewHero(box) {
    curKeys = ['hero']; const a = S.hero;
    box.append(h('p', { class: 'hint', style: 'margin-bottom:12px' }, '首頁最上方的大圖輪播，每 2.5 秒自動切換。順序＝輪播順序。'));
    box.append(heroGuide());
    const pages = [['作品說明內頁', S.works.map(c => [pageLink('course', c.id), (c.name || '（未命名）') + (c.published === false ? '（下架中，點了會顯示找不到）' : '')])]];
    a.forEach((s, i) => {
      const preset = LINKS.some(l => l[0] === s.link) || pages.some(g => g[1].some(l => l[0] === s.link));
      const link = h('select', { onchange: e => { if (e.target.value === '_') { s.link = 'https://'; } else s.link = e.target.value; mark('hero'); render(); } }, h('optgroup', { label: '首頁段落' }, LINKS.map(l => h('option', { value: l[0], selected: s.link === l[0] }, `頁內：${l[1]}`))),
        pages.map(([label, list]) => h('optgroup', { label }, list.map(l => h('option', { value: l[0], selected: s.link === l[0] }, l[1])))), h('option', { value: '_', selected: !preset }, '自訂網址'));
      box.append(watch(h('section', { class: 'card' },
        h('div', { class: 'row', style: 'align-items:center;margin-bottom:8px' }, h('b', {}, `第 ${i + 1} 張　${s.tab || ''}`), h('span', { class: 'mv', style: 'flex:0' },
          h('button', { disabled: i === 0, onclick: () => { [a[i - 1], a[i]] = [a[i], a[i - 1]]; mark('hero'); render(); } }, '↑'), h('button', { disabled: i === a.length - 1, onclick: () => { [a[i + 1], a[i]] = [a[i], a[i + 1]]; mark('hero'); render(); } }, '↓'),
          h('button', { class: 'btn small danger', onclick: () => { if (confirmDel('刪除這張主視覺？')) { a.splice(i, 1); mark('hero'); render(); } } }, '刪除'))),
        imgField(s, 'image', 'hero', '主圖'),
        h('div', { class: 'row' }, F('右下角分頁名稱', s, 'tab'), F('大標題（換行 = 換行）', s, 'title', { area: true, rows: 2 })),
        F('副標題', s, 'subtitle'),
        h('div', { class: 'row' }, F('CTA 按鈕文字', s, 'cta'), h('label', { class: 'f' }, h('span', { class: 't' }, 'CTA 連到哪裡'), link), preset ? null : F('自訂網址', s, 'link'),
          h('label', { class: 'f' }, h('span', { class: 't' }, 'CTA 圖示'), h('select', { onchange: e => { s.icon = e.target.value; mark('hero'); } }, ICONS.map(([v, t]) => h('option', { value: v, selected: (s.icon || 'arrow') === v }, t)))))), 'hero', s));
    });
    box.append(h('button', { class: 'btn', onclick: () => { a.push({ image: '', tab: '新主視覺', title: '大標題', subtitle: '副標題', cta: '了解更多', link: '#calendar', icon: 'arrow' }); mark('hero'); render(); } }, '＋ 新增主視覺'));
  }

  /* ═════════ 作品說明（主題課程＋其他手作合併） ═════════ */
  let workSel = 0;
  /* 作品清單拖拉排序：按住 ⠿ 拖曳（滑鼠、手指都可以），放開後才改順序；靠近畫面上下緣會自動捲動 */
  function dragSort(e, from) {
    if (e.button) return;
    e.preventDefault();
    const row = e.currentTarget.closest('.row'), list = row.parentNode, a = S.works;
    let y = e.clientY, frame = 0;
    row.classList.add('dragging');
    /* 移動的是旁邊的項目，被拖的那一列留在原地不重插，手指事件才不會中斷 */
    const place = () => {
      let n;
      while ((n = row.previousElementSibling) && y < n.getBoundingClientRect().top + n.offsetHeight / 2) list.insertBefore(n, row.nextSibling);
      while ((n = row.nextElementSibling) && y > n.getBoundingClientRect().top + n.offsetHeight / 2) list.insertBefore(n, row);
    };
    const tick = () => { const d = y < 90 ? -10 : y > innerHeight - 70 ? 10 : 0; if (d) { scrollBy(0, d); place(); } frame = requestAnimationFrame(tick); };
    const move = ev => { y = ev.clientY; place(); };
    const end = ev => {
      cancelAnimationFrame(frame); removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
      const to = [...list.children].indexOf(row);
      if (ev.type === 'pointerup' && to !== from) { const sel = a[workSel]; a.splice(to, 0, ...a.splice(from, 1)); workSel = a.indexOf(sel); mark('works'); }
      render();
    };
    addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
    frame = requestAnimationFrame(tick);
  }
  function viewWorks(box) {
    curKeys = ['works']; const a = S.works; workSel = Math.max(0, Math.min(workSel, a.length - 1)); const c = a[workSel];
    const catOpts = cats();
    box.append(h('p', { class: 'hint', style: 'margin-bottom:12px' }, '每個作品都有自己的介紹頁。「手作項目」很重要：官網預約時，沒有指定這個作品的日子，會列出今天起到下個月底「同手作項目」的時段。勾選「顯示在首頁」，作品會出現在首頁「手作作品」。按住左邊清單的 ⠿ 上下拖拉可以調順序。'));
    box.append(h('div', { class: 'split' },
      h('div', {}, h('div', { class: 'list' }, a.map((x, i) => h('div', { class: 'row', style: 'gap:4px;flex-wrap:nowrap' }, h('span', { class: 'grip', title: '按住拖拉調整順序', onpointerdown: e => dragSort(e, i) }, '⠿'), watch(h('button', { class: 'item', style: 'flex:1', 'aria-current': i === workSel, onclick: () => { workSel = i; render(); } }, h('span', { class: 'n' }, x.name || '（未命名）'), x.home ? h('span', { class: 'badge' }, '首頁') : null, x.published === false ? h('span', { class: 'badge off' }, '下架') : null), 'works', x),))),
        h('button', { class: 'btn', style: 'margin-top:10px;width:100%', onclick: () => { a.push({ id: slug(), name: '新作品', note: '', cat: catOpts[0] || '', tags: [], home: false, pending: true, published: true, images: [''], gallery: [], description: '', duration: '', technique: '', audience: '', fee: '' }); workSel = a.length - 1; mark('works'); render(); } }, '＋ 新增作品')),
      c ? watch(h('div', { class: 'card' },
        h('div', { class: 'row', style: 'align-items:center' }, h('h2', { style: 'margin:0;flex:2' }, c.name || '（未命名）'), CHK('上架（前台顯示這個作品頁）', c, 'published'),
          h('button', { class: 'btn small danger', style: 'flex:0', onclick: () => {
            if (!confirmDel(`刪除「${c.name}」？\n每月課表裡用到這個作品的場次，會改成一般課名（不連結作品頁）。`)) return;
            unlinkHero(pageLink('course', c.id), '#wish'); unlinkHero(pageLink('craft', c.id), '#wish');
            S.schedule.forEach(s => { if (s.items) s.items = s.items.map(it => it.type && it.id === c.id ? { name: c.name, fee: c.fee, cat: it.cat } : it); if (s.course === c.id) { s.title = c.name; s.fee = c.fee; delete s.course; } });
            a.splice(workSel, 1); workSel = 0; mark('works', 'schedule'); render(); } }, '刪除')),
        h('div', { class: 'row' }, F('作品名稱', c, 'name'), F('副標題（首頁卡片上的小字）', c, 'note')),
        h('div', { class: 'row' },
          h('label', { class: 'f' }, h('span', { class: 't' }, '手作項目'), h('select', { onchange: e => { c.cat = e.target.value; mark('works'); } }, h('option', { value: '' }, '（未分類）'), [...new Set([...catOpts, c.cat].filter(Boolean))].map(n => h('option', { value: n, selected: n === c.cat }, n))), h('span', { class: 'hint' }, '決定這個作品預約時能選哪些時段，請務必選')),
          F('費用（每人，數字或文字）', c, 'fee', { ph: '980 或 依現場選的作品而定', hint: '只填數字會顯示成「NT$ 980／人」；填文字就照原文顯示。' })),
        h('datalist', { id: 'itemTags' }, catOpts.map(t => h('option', { value: t }))),
        F('標籤（作品頁和首頁卡片上的小色塊，用頓號分開）', c, 'tags', { list: 'itemTags', ph: '黏土、新手友善' }),
        h('div', { class: 'row' }, CHK('顯示在首頁「手作作品」', c, 'home'), CHK('照片還沒換（蓋「待更換」遮罩）', c, 'pending')),
        h('h3', {}, '照片（第 1 張是首頁卡片的主圖；前 5 張會當成作品頁的縮圖切換）'), imgList(c.images, 'works', '照片'),
        F('作品說明（空一行 = 新段落）', c, 'description', { area: true, rows: 8 }),
        h('div', { class: 'row' }, F('耗時', c, 'duration'), F('技法', c, 'technique'), F('對象', c, 'audience')),
        h('h3', {}, '下方更多照片'), imgList(c.gallery, 'works', '照片')), 'works', c) : h('p', { class: 'hint' }, '還沒有作品，按左邊「新增」。')));
  }

  /* ═════════ 每月課表 ═════════ */
  let schedMonth = '', dragId = '';
  const pending = new Map();                         // 儲存時要一起處理的預約：id → { date, time } 或 { remove: true }
  const effective = () => bookings.map(b => ({ ...b, ...pending.get(b.id) })).filter(b => !b.remove);
  const kindOf = s => s.market ? 'market' : s.open ? 'open' : s.course ? 'link' : 'free';
  const timeText = s => s.open ? `${s.time}–${s.end}` : (s.time || '時間未定');
  /* 這個場次時段上的預約；match = 看起來就是報名這個場次（預設勾選用） */
  function bookingsOf(s) {
    if (s.market) return [];
    const names = s.open ? optionNames(s) : [className(s)];
    return effective().filter(b => b.date === s.date && inSession(s, b.time)).map(b => ({ b,
      match: names.includes(b.course) || (b.source === 'web' && S.schedule.filter(x => x.date === b.date && inSession(x, b.time)).length === 1) }));
  }
  async function freshBookings() { try { const r = await call('listBookings'); if (r.bookings) bookings = r.bookings; } catch { toast('讀不到最新預約，先用目前畫面上的資料'); } }
  function queue(id, change) {
    const orig = bookings.find(b => b.id === id), next = { ...pending.get(id), ...change };
    if (!next.remove && orig && next.date === orig.date && next.time === (orig.time || '')) pending.delete(id); else pending.set(id, next);
  }
  /* 勾選清單視窗；回傳 { action, ids }，按取消或 Esc 回傳 null */
  function pickBookings({ title, hint, rows, buttons }) {
    return new Promise(done => {
      const dl = h('dialog'), boxes = rows.map(r => h('input', { type: 'checkbox', checked: r.checked, disabled: r.disabled, value: r.id }));
      const ids = () => boxes.filter(x => x.checked).map(x => x.value);
      const btns = buttons.map(bt => { const el = h('button', { class: `btn ${bt.cls || ''}`, type: 'button', onclick: () => { result = { action: bt.action, ids: ids() }; dl.close(); } }, ''); el.sync = () => { el.textContent = bt.text(ids().length); el.disabled = bt.needs && !ids().length; }; return el; });
      let result = null;
      const sync = () => btns.forEach(b => b.sync());
      dl.append(h('h2', {}, title), h('p', { class: 'hint', style: 'margin-bottom:10px' }, hint),
        h('div', { class: 'picks' }, rows.map((r, i) => h('label', {}, boxes[i], h('span', {}, r.main, h('small', {}, r.sub))))),
        h('div', { class: 'dlgbtn', style: 'flex-wrap:wrap' }, h('button', { class: 'btn ghost', type: 'button', onclick: () => dl.close() }, '取消'), btns));
      boxes.forEach(x => x.onchange = sync); sync();
      dl.onclose = () => { dl.remove(); done(result); }; document.body.append(dl); dl.showModal();
    });
  }
  const who_ = b => `${b.nick}　${b.people} 人　${b.course}`;
  const srcText = b => b.source === 'web' ? '官網預約' : '老師輸入';
  /* 改場次：回傳 false = 使用者按取消，回到編輯視窗 */
  async function handleMove(before, after) {
    const newDate = before.date !== after.date, newTime = (before.time || '') !== (after.time || '');
    if (!newDate && !newTime && !before.open && !after.open) return true;
    await freshBookings();
    const found = bookingsOf(before); if (!found.length) return true;
    if (!newDate && after.open) {   // 同一天調整開放時間：預約時間不動，只提醒落在範圍外的
      const left = found.filter(x => !inSession(after, x.b.time)).length;
      return !left || confirm(`有 ${left} 筆預約不在新的開放時間內。\n場次修改後，這些預約仍留在原時段，請到「預約日曆」調整。要繼續嗎？`);
    }
    const rows = found.map(({ b, match }) => {
      const time = after.open ? b.time || '' : after.market ? b.time || '' : after.time || '';
      const ok = !after.market && inSession(after, time);
      return { id: b.id, date: after.date, time, same: b.date === after.date && (b.time || '') === time, checked: match && ok, main: who_(b), sub: `${srcText(b)}｜${b.date.slice(5).replace('-', '/')} ${b.time || '時間未定'} → ${after.date.slice(5).replace('-', '/')} ${time || '時間未定'}${ok ? '' : '（新場次沒有開放這個時間）'}` };
    }).filter(x => !x.same);
    if (!rows.length) return true;
    const r = await pickBookings({ title: `有 ${rows.length} 筆預約，要一起移到新時間嗎？`, hint: '勾選要移動的預約，按「儲存變更」後生效。官網預約的學員記得用 LINE 通知。', rows,
      buttons: [{ action: 'keep', cls: 'ghost', text: () => '預約留在原時段' }, { action: 'move', needs: true, text: n => `移動 ${n} 筆預約` }] });
    if (!r) return false;
    if (r.action === 'move') rows.filter(x => r.ids.includes(x.id)).forEach(x => queue(x.id, { date: x.date, time: x.time }));
    return true;
  }
  /* 刪場次：回傳 true = 已刪除 */
  async function removeSession(s) {
    await freshBookings();
    const found = bookingsOf(s);
    if (found.length) {
      const r = await pickBookings({ title: `這個場次有 ${found.length} 筆預約`, hint: '勾選的預約會在按「儲存變更」後一起刪除，刪除後無法復原。沒勾的會留在預約日曆。官網預約的學員記得用 LINE 通知。',
        rows: found.map(({ b }) => ({ id: b.id, main: who_(b), sub: `${srcText(b)}｜${b.time || '時間未定'}` })),
        buttons: [{ action: 'del', cls: 'danger', text: n => n ? `刪除場次和 ${n} 筆預約` : '刪除場次，保留預約' }] });
      if (!r) return false;
      r.ids.forEach(id => queue(id, { remove: true }));
    } else if (!confirm('刪除這個場次？')) return false;
    S.schedule.splice(S.schedule.indexOf(s), 1); mark('schedule'); return true;
  }
  async function applyPending() {
    for (const [id, change] of [...pending]) {
      const b = bookings.find(x => x.id === id);
      if (b && change.remove) { await call('deleteBooking', { id }); bookings = bookings.filter(x => x.id !== id); }
      else if (b) { await call('saveBooking', { booking: { ...b, ...change } }); Object.assign(b, change); }
      pending.delete(id);
    }
  }

  /* 場次編輯視窗 */
  function sessionDialog(s, date) {
    const isNew = !s, before = s ? clone(s) : null;
    const d = s ? clone(s) : { id: M.uid('s'), date, time: '10:00', course: S.works[0] ? S.works[0].id : '', hot: false };
    let kind = kindOf(d), capMode = +d.cap > 0 ? 'manual' : 'normal';
    d.items = d.items || [];
    d.cats = d.cats || [];
    d.dates = [d.date];                                  // 日期可複選：新增時每個日期各一場；編輯時其他日期會複製這個場次
    if (d.open) d.items = d.items.map(it => ({ ...it, cat: it.cat !== undefined ? it.cat : (itemsOf({ items: [it] })[0] || { cat: '' }).cat }));
    const dl = h('dialog', { class: 'wide' }), body = h('div');
    const input = (label, key, type, after) => h('label', { class: 'f' }, h('span', { class: 't' }, label), h('input', { type, value: d[key] ?? '', onchange: e => { d[key] = e.target.value; after && after(); } }));
    const has = (type, id) => d.items.some(i => i.type === type && i.id === id);
    const tick = (type, c) => h('label', {}, h('input', { type: 'checkbox', checked: has(type, c.id), onchange: e => { d.items = e.target.checked ? [...d.items, { type, id: c.id, cat: c.cat || M.guessCat(c.name, c.tags, cats()) }] : d.items.filter(i => !(i.type === type && i.id === c.id)); draw(); } }), c.name);
    const catSelect = (value, change) => h('select', { 'aria-label': '歸在哪個手作項目', onchange: e => change(e.target.value) }, h('option', { value: '' }, '其他（不分類）'), [...new Set([...cats(), value].filter(Boolean))].map(n => h('option', { value: n, selected: n === value }, n)));
    const workName = it => (itemsOf({ items: [it] })[0] || {}).name;
    const datesField = () => h('div', { class: 'f' }, h('span', { class: 't' }, isNew ? '日期（可複選，每個日期各新增一場）' : '日期（可加選日期，其他日期會複製這個場次）'),
      h('div', { class: 'datechips' }, [...d.dates].sort().map(x => h('span', { class: 'dchip' }, `${x.slice(5).replace('-', '/')}（${WEEK[new Date(x + 'T00:00').getDay()]}）`, d.dates.length > 1 ? h('button', { type: 'button', 'aria-label': `移除 ${x}`, onclick: () => { d.dates = d.dates.filter(y => y !== x); draw(); } }, '×') : null)),
        h('input', { type: 'date', 'aria-label': '加入日期', onchange: e => { const v = e.target.value; if (v && !d.dates.includes(v)) d.dates.push(v); draw(); } })));
    function draw() {
      const parts = [
        datesField(),
        h('div', { class: 'row' },
          h('label', { class: 'f' }, h('span', { class: 't' }, '類型'), h('select', { onchange: e => { kind = e.target.value; if (kind === 'open') { d.end = d.end || '17:30'; if (!d.openTitle) d.title = '手作自由選'; d.openTitle = true; } draw(); } },
            [['link', '指定作品（連到作品頁）'], ['free', '自訂課名（開預約表單）'], ['open', '整天開放（多項目自選）'], ['market', '市集擺攤']].map(([v, t]) => h('option', { value: v, selected: v === kind }, t))))),
        h('div', { class: 'row' }, input(kind === 'open' ? '開放開始' : '開始時間', 'time', 'time', draw), kind === 'open' ? input('開放結束', 'end', 'time', draw) : null)];
      if (kind === 'link') parts.push(h('label', { class: 'f' }, h('span', { class: 't' }, '作品'), h('select', { onchange: e => d.course = e.target.value }, S.works.map(c => h('option', { value: c.id, selected: c.id === d.course }, c.name + (c.published === false ? '（下架）' : ''))))));
      if (kind === 'free') parts.push(h('div', { class: 'row' }, input('課程名稱', 'title', 'text'), input('費用（數字或文字）', 'fee', 'text')));
      if (kind === 'open') {
        const all = M.slots(d), picked = d.items.filter(workName);
        const name = h('input', { placeholder: '其他作品名稱' }), fee = h('input', { placeholder: '費用（數字或文字）' });
        let newCat = '';
        parts.push(input('官網顯示的名稱', 'title', 'text'),
          h('p', { class: 'hint', style: 'margin-bottom:12px' }, all.length ? `官網可選的開始時間：${all[0]}～${all[all.length - 1]}，每 30 分鐘一個，每次 1.5 小時。` : '結束時間要比開始時間晚至少 1.5 小時。'),
          h('h3', {}, '手作項目（直接勾選，不指定作品也能預約）'),
          h('div', { class: 'tagbox' }, cats().map(n => h('label', {}, h('input', { type: 'checkbox', checked: d.cats.includes(n), onchange: e => { d.cats = e.target.checked ? [...d.cats, n] : d.cats.filter(x => x !== n); } }), n))),
          h('h3', {}, '指定作品（可不勾；與手作項目可同時設定）'),
          h('div', { class: 'tagbox' }, S.works.filter(c => c.published !== false || has('work', c.id)).map(c => tick('work', c))),
          S.works.some(c => c.published === false) ? h('span', { class: 'hint' }, '未上架的作品不會列在這裡；如果之前已經勾選過，會留著讓你取消勾選，前台不會顯示。') : null,
          h('div', { class: 'row', style: 'margin-bottom:12px' }, name, fee, catSelect(newCat, v => newCat = v), h('button', { class: 'btn small ghost', type: 'button', style: 'flex:0;min-width:auto', onclick: () => { const n = name.value.trim(); if (!n) return toast('請輸入作品名稱'); d.items.push({ name: n, fee: feeVal(fee.value), cat: newCat }); draw(); } }, '＋ 加入')),
          picked.length ? h('div', { class: 'works' }, h('span', { class: 'hint' }, '已選作品：官網點到右邊的手作項目時，才會展開這個作品'),
            picked.map(it => h('div', {}, h('span', {}, workName(it)), catSelect(it.cat, v => it.cat = v), h('button', { class: 'btn small danger', type: 'button', onclick: () => { d.items.splice(d.items.indexOf(it), 1); draw(); } }, '移除')))) : null);
      }
      if (kind !== 'market') {
        /* 名額：一般名額＝用「設定」的教室座位數；手動名額＝這堂課自己的人數（可以比座位數多） */
        const seg = (v, t) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(capMode === v), onclick: () => { capMode = v; draw(); if (v === 'manual') body.querySelector('[data-cap]')?.focus(); } }, t);
        parts.push(h('div', { class: 'f' }, h('span', { class: 't' }, '名額'),
          h('div', { class: 'capline' }, h('div', { class: 'seg', role: 'radiogroup', 'aria-label': '名額' }, seg('normal', '一般名額'), seg('manual', '手動名額')),
            capMode === 'manual' ? h('label', { class: 'capnum' }, h('input', { type: 'number', min: 1, max: 99, step: 1, inputmode: 'numeric', 'data-cap': '', 'aria-label': '這堂課的名額人數', value: d.cap ?? '', oninput: e => d.cap = e.target.value }), '人')
              : h('span', { class: 'hint' }, `依設定的教室座位數：${cap()} 人`))));
        parts.push(h('label', { class: 'f chk' }, h('input', { type: 'checkbox', checked: d.hot, onchange: e => d.hot = e.target.checked }), '熱門（月曆上標色）'));
      }
      body.replaceChildren(...parts.filter(Boolean));
    }
    async function done() {
      if (!d.dates.length) return toast('請選日期');
      const primary = !isNew && d.dates.includes(before.date) ? before.date : [...d.dates].sort()[0];
      const extras = d.dates.filter(x => x !== primary).sort();
      const o = { id: d.id, date: primary, time: d.time || '', hot: !!d.hot };
      if (kind === 'market') Object.assign(o, { market: true, title: '市集擺攤', hot: false });
      else if (capMode === 'manual') {
        const n = Math.round(+d.cap);
        if (!(n >= 1 && n <= 99)) return toast('手動名額請填 1～99 的人數');
        o.cap = n;
      }
      if (kind === 'link') { if (!d.course) return toast('請選主題課程'); o.course = d.course; }
      if (kind === 'free') { if (!(d.title || '').trim()) return toast('請填課程名稱'); Object.assign(o, { title: d.title.trim(), fee: feeVal(d.fee) }); }
      if (kind === 'open') {
        Object.assign(o, { open: true, title: (d.title || '').trim() || '手作自由選', end: d.end, cats: d.cats, items: d.items });
        if (!M.slots(o).length) return toast('結束時間要比開始時間晚至少 1.5 小時');
        if (!o.cats.length && !itemsOf(o).length) return toast('請勾選至少一個手作項目或作品');
      }
      if (!isNew) {
        if (sig(o) === sig(before)) { if (!extras.length) return dl.close(); }
        else { if (!await handleMove(before, o)) return; Object.keys(s).forEach(k => delete s[k]); Object.assign(s, o); }
      } else S.schedule.push(o);
      extras.forEach(x => S.schedule.push({ ...clone(o), id: M.uid('s'), date: x }));
      if (extras.length) toast(`已${isNew ? '新增' : '複製'} ${extras.length + (isNew ? 1 : 0)} 個場次，記得按「儲存變更」`);
      schedMonth = o.date.slice(0, 7); mark('schedule'); dl.close(); render();
    }
    d.openTitle = kind === 'open';
    draw();
    dl.append(h('h2', {}, isNew ? '新增場次' : '編輯場次'), body,
      h('div', { class: 'dlgbtn' }, !isNew && h('button', { class: 'btn danger', type: 'button', onclick: e => busy(e.currentTarget, '處理中', async () => { if (await removeSession(s)) { dl.close(); render(); } }) }, '刪除'), h('span', { style: 'flex:1' }),
        h('button', { class: 'btn ghost', type: 'button', onclick: () => dl.close() }, '取消'), h('button', { class: 'btn', type: 'button', onclick: e => busy(e.currentTarget, '處理中', done) }, '完成')));
    dl.onclose = () => dl.remove(); document.body.append(dl); dl.showModal();
  }

  function viewSchedule(box) {
    curKeys = ['schedule']; const all = S.schedule, today = ymd(new Date());
    if (!schedMonth) schedMonth = today.slice(0, 7);
    const [y, mm] = schedMonth.split('-').map(Number), m = mm - 1, lead = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
    const go = n => { schedMonth = ymd(new Date(y, m + n, 1)).slice(0, 7); render(); };
    box.append(h('p', { class: 'hint', style: 'margin-bottom:12px' }, '點日期空白處新增場次，點場次可修改或刪除；按住 Ctrl 拖曳場次到別的日期，可複製一場。改完按右上角「儲存變更」。'));
    box.append(h('div', { class: 'top', style: 'position:static' },
      h('button', { class: 'btn ghost small', 'aria-label': '上個月', onclick: () => go(-1) }, '‹'), h('h2', { style: 'margin:0' }, `${y} 年 ${mm} 月`),
      h('button', { class: 'btn ghost small', 'aria-label': '下個月', onclick: () => go(1) }, '›'), h('button', { class: 'btn ghost small', onclick: () => { schedMonth = today.slice(0, 7); render(); } }, '今天'),
      h('span', { class: 'grow' }), h('button', { class: 'btn', onclick: () => sessionDialog(null, schedMonth === today.slice(0, 7) ? today : `${schedMonth}-01`) }, '＋ 新增場次')));
    if (pending.size) {
      const del = [...pending.values()].filter(p => p.remove).length;
      box.append(h('p', { class: 'demo' }, `按「儲存變更」後會一併移動 ${pending.size - del} 筆、刪除 ${del} 筆預約。 `, h('button', { class: 'btn small ghost', onclick: () => { pending.clear(); render(); toast('預約維持原狀；場次的修改仍保留'); } }, '預約不要動')));
    }
    const grid = h('div', { class: 'cal sched' }, [...WEEK].map(d => h('div', { class: 'dow' }, d)));
    for (let i = 0; i < lead; i++) grid.append(h('div', { class: 'day out' }));
    for (let n = 1; n <= days; n++) {
      const key = `${schedMonth}-${pad(n)}`;
      const cell = h('div', { class: `day${key === today ? ' today' : ''}`, role: 'button', tabindex: 0, 'aria-label': `${key} 新增場次`, onclick: () => sessionDialog(null, key),
        ondragover: e => { if (!dragId) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; e.currentTarget.classList.add('dropok'); },
        ondragleave: e => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.classList.remove('dropok'); },
        ondrop: e => {
          e.preventDefault(); e.currentTarget.classList.remove('dropok');
          const src = S.schedule.find(x => x.id === dragId); dragId = ''; if (!src) return;
          S.schedule.push({ ...clone(src), id: M.uid('s'), date: key }); mark('schedule'); render();
          toast(`已複製到 ${key.slice(5).replace('-', '/')}，記得按「儲存變更」`);
        }, onkeydown: e => { if (e.key === 'Enter' && e.target === e.currentTarget) sessionDialog(null, key); } }, h('span', { class: 'num' }, n));
      all.filter(s => s.date === key).sort((a, b) => (a.time || '').localeCompare(b.time || '')).forEach(s => {
        const booked = bookingsOf(s).reduce((t, x) => t + (+x.b.people || 0), 0);
        cell.append(watch(h('button', { type: 'button', class: `ses ${kindOf(s)}${s.hot ? ' hot' : ''}`, draggable: 'true', title: '按住 Ctrl 拖曳可複製到其他日期',
          ondragstart: e => { if (!(e.ctrlKey || e.metaKey)) { e.preventDefault(); return toast('按住 Ctrl 再拖曳，可複製到其他日期'); } e.dataTransfer.effectAllowed = 'copy'; e.dataTransfer.setData('text/plain', s.id); dragId = s.id; },
          ondragend: () => { dragId = ''; document.querySelectorAll('.dropok').forEach(x => x.classList.remove('dropok')); },
          onclick: e => { e.stopPropagation(); sessionDialog(s); } },
          h('time', {}, timeText(s)), h('span', {}, className(s)), s.market ? null : h('small', {}, booked ? `已預約 ${booked}／${capOf(s)} 人` : `名額 ${capOf(s)} 人`, +s.cap > 0 ? '（手動）' : '')), 'schedule', s));
      });
      grid.append(cell);
    }
    for (let i = (lead + days) % 7; i && i < 7; i++) grid.append(h('div', { class: 'day out' }));
    box.append(grid);
  }

  /* ═════════ 照片牆 ═════════ */
  const catGroup = () => Math.max(0, S.tagGroups.findIndex(g => g.name === '手作項目'));
  /* 手作項目改名或刪除（to 空字串）時，同步開放日的勾選；有改到回傳 true */
  function retag(from, to) {
    let hit = false;
    S.schedule.filter(s => s.open).forEach(s => {
      if ((s.cats || []).includes(from)) { s.cats = s.cats.map(x => x === from ? to : x).filter(Boolean); hit = true; }
      (s.items || []).forEach(it => { if (it.cat === from) { it.cat = to; hit = true; } });
    });
    return hit;
  }
  let photoSel = -1, photoFilter = '';
  function viewPhotos(box) {
    curKeys = ['photos', 'tagGroups']; const a = S.photos;
    const allTags = S.tagGroups.flatMap(g => g.tags);
    const file = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: async e => { const fs = [...e.target.files]; for (const f of fs) { try { toast(`上傳中…（${fs.indexOf(f) + 1}/${fs.length}）`); a.unshift({ image: await upload(f, 'gallery'), tags: [] }); } catch (er) { toast(er.message); } } mark('photos'); photoSel = 0; render(); toast('上傳完成，記得替照片設定標籤'); } });
    const bar = (h('div', { class: 'row', style: 'align-items:end;margin-bottom:12px' }, h('button', { class: 'btn', style: 'flex:0 0 auto', onclick: () => file.click() }, '＋ 上傳照片（可多選）'), file,
      h('label', { class: 'f', style: 'flex:0 0 200px;margin:0' }, h('span', { class: 't' }, '只看標籤'), h('select', { onchange: e => { photoFilter = e.target.value; photoSel = -1; render(); } }, h('option', { value: '' }, '全部'), allTags.map(t => h('option', { value: t, selected: t === photoFilter }, t)), h('option', { value: '-', selected: photoFilter === '-' }, '還沒設標籤'))),
      h('span', { class: 'hint', style: 'flex:2' }, '照片排列順序＝前台照片牆順序（新上傳的在最前面）。')));
    if (!allTags.includes(photoFilter) && photoFilter !== '-') photoFilter = '';
    const idx = a.map((p, i) => i).filter(i => !photoFilter || (photoFilter === '-' ? !a[i].tags.length : a[i].tags.includes(photoFilter)));
    const grid = h('div', { class: 'pgrid' }, idx.map(i => h('button', { 'aria-current': i === photoSel, onclick: () => { photoSel = i; render(); } }, h('img', { src: src(a[i].image), alt: '' }), h('span', { class: 'no' }, i + 1), a[i].tags.length ? h('span', { class: 'tc' }, a[i].tags.join('、')) : h('span', { class: 'tc', style: 'background:rgb(190 60 60/.8)' }, '沒有標籤'))));
    const p = a[photoSel];
    const panel = p ? h('div', { class: 'card', style: 'position:sticky;top:70px' },
      h('img', { src: src(p.image), alt: '', style: 'width:100%;max-height:260px;object-fit:contain;background:#f1e9e7;border-radius:8px;margin-bottom:10px' }),
      S.tagGroups.map(g => h('div', {}, h('b', { class: 'hint' }, g.name), h('div', { class: 'tagbox' }, g.tags.map(t => h('label', {}, h('input', { type: 'checkbox', checked: p.tags.includes(t), onchange: e => { p.tags = e.target.checked ? [...p.tags, t] : p.tags.filter(x => x !== t); mark('photos'); render(); } }), t))))),
      h('div', { class: 'btns', style: 'display:flex;gap:6px;flex-wrap:wrap' },
        h('button', { class: 'btn small ghost', disabled: photoSel === 0, onclick: () => { [a[photoSel - 1], a[photoSel]] = [a[photoSel], a[photoSel - 1]]; photoSel--; mark('photos'); render(); } }, '← 往前'),
        h('button', { class: 'btn small ghost', disabled: photoSel === a.length - 1, onclick: () => { [a[photoSel + 1], a[photoSel]] = [a[photoSel], a[photoSel + 1]]; photoSel++; mark('photos'); render(); } }, '往後 →'),
        h('button', { class: 'btn small ghost', onclick: () => { a.unshift(a.splice(photoSel, 1)[0]); photoSel = 0; mark('photos'); render(); } }, '移到最前'),
        h('button', { class: 'btn small danger', onclick: () => { if (confirmDel('刪除這張照片？（GitHub 上的檔案不會被刪掉，只是不再顯示）')) { a.splice(photoSel, 1); photoSel = -1; mark('photos'); render(); } } }, '刪除'))) : h('p', { class: 'hint' }, '點一張照片來設定標籤、排序或刪除。');
    /* 標籤管理 */
    box.append(h('h2', {}, '標籤管理（心情、手作項目）'), h('p', { class: 'hint', style: 'margin-bottom:10px' }, '前台照片牆有幾排標籤，就有幾個標籤群組。重新命名會一起更新所有照片；刪除標籤會從所有照片拿掉。'));
    S.tagGroups.forEach((g, gi) => {
      const add = () => { const n = addIn.value.trim(); if (!n) return toast('請先輸入名稱'); if (allTags.includes(n)) return toast('已經有這個標籤了'); g.tags.push(n); mark('tagGroups'); render(); };
      const addIn = h('input', { placeholder: `新增「${g.name}」項目`, style: 'max-width:220px', onkeydown: e => { if (e.key === 'Enter' && !e.isComposing) add(); } });
      box.append(h('section', { class: 'tgrp' },
        h('div', { class: 'row', style: 'align-items:center' }, h('input', { value: g.name, 'aria-label': '群組名稱', onchange: e => { g.name = e.target.value; mark('tagGroups'); } }), h('button', { class: 'btn small danger', style: 'flex:0', onclick: () => { if (confirmDel(`刪除群組「${g.name}」和裡面所有標籤？`)) { g.tags.forEach(t => a.forEach(p => p.tags = p.tags.filter(x => x !== t))); S.tagGroups.splice(gi, 1); mark('tagGroups', 'photos'); render(); } } }, '刪除群組')),
        h('div', { class: 'tl' }, g.tags.map((t, ti) => h('span', {}, t,
          h('button', { title: '重新命名', onclick: () => { const n = (prompt('新名稱', t) || '').trim(); if (!n || n === t) return; if (allTags.includes(n)) return toast('已經有這個標籤了'); g.tags[ti] = n; a.forEach(p => p.tags = p.tags.map(x => x === t ? n : x)); S.works.forEach(c => { c.tags = (c.tags || []).map(x => x === t ? n : x); if (gi === catGroup() && c.cat === t) c.cat = n; }); if (gi === catGroup()) { retag(t, n); mark('schedule'); } mark('tagGroups', 'photos', 'works'); render(); } }, '✎'),
          h('button', { title: '刪除', onclick: () => { if (!confirmDel(`刪除標籤「${t}」？`)) return; if (gi === catGroup() && retag(t, '')) mark('schedule'); if (gi === catGroup()) S.works.forEach(c => { if (c.cat === t) { c.cat = ''; mark('works'); } }); g.tags.splice(ti, 1); a.forEach(p => p.tags = p.tags.filter(x => x !== t)); mark('tagGroups', 'photos'); render(); } }, '×')))),
        h('div', { class: 'row', style: 'flex-wrap:nowrap' }, addIn, h('button', { class: 'btn small ghost', style: 'flex:0;white-space:nowrap', onclick: add }, '＋ 新增項目'))));
    });
    box.append(h('button', { class: 'btn ghost', onclick: () => { S.tagGroups.push({ name: '新群組', tags: [] }); mark('tagGroups'); render(); } }, '＋ 新增標籤群組（前台多一排）'));

    box.append(h('h2', { style: 'margin-top:28px' }, '照片'), bar, h('div', { class: 'split', style: 'grid-template-columns:1fr 300px' }, h('div', {}, grid, !idx.length && h('p', { class: 'hint' }, '沒有符合的照片。')), panel));
  }

  /* ═════════ 設定 ═════════ */
  function viewSettings(box) {
    curKeys = ['settings']; const st = S.settings;
    box.append(h('div', { class: 'card' }, h('h2', {}, '教室與老師'),
      F('教室座位數（預約日曆用來判斷同時段是否額滿）', st, 'capacity', { type: 'number' }),
      h('h3', {}, '老師暱稱'), h('p', { class: 'hint' }, '在預約日曆新增／編輯預約時，可以從這份名單選老師；登入後也可以在左下角選「我是誰」，之後新增預約會自動帶入。'),
      h('div', { class: 'tl' }, st.teachers.map((t, i) => h('span', {}, t, h('button', { onclick: () => { st.teachers.splice(i, 1); mark('settings'); render(); } }, '×')))),
      (() => { const i = h('input', { placeholder: '老師暱稱', style: 'max-width:180px' }); return h('div', { class: 'row', style: 'flex-wrap:nowrap' }, i, h('button', { class: 'btn small ghost', style: 'flex:0;white-space:nowrap', onclick: () => { const n = i.value.trim(); if (n && !st.teachers.includes(n)) { st.teachers.push(n); mark('settings'); render(); } } }, '＋ 新增老師')); })()));
    if (!DEMO) {
      if (!who) box.append(h('div', { class: 'card' }, h('h2', {}, '帳號與密碼'), h('p', { class: 'hint' }, 'Apps Script 還是舊版本。請貼上最新的 gas/Code.gs，並部署「新版本」後重新登入。')));
      else { box.append(passwordCard()); if (who.role === 'admin') box.append(accountsCard()); }
    } else {
      box.append(h('div', { class: 'card' }, h('h2', {}, '示範模式'), h('p', { class: 'hint', style: 'margin-bottom:10px' }, '目前沒有串接 Google Sheet（data/config.js 的 api 是空的），所有資料只存在這個瀏覽器。照 gas/部署說明.md 設定完成後就會變成正式模式。'),
        h('button', { class: 'btn danger', onclick: () => { if (confirm('清除這個瀏覽器裡的示範資料，回到初始範例？')) { localStorage.removeItem('wayee-demo'); location.reload(); } } }, '清除示範資料')));
    }
  }

  /* ───── 修改自己的密碼 ───── */
  function passwordCard() {
    const mk = (label, ac) => { const i = h('input', { type: 'password', autocomplete: ac }); return [i, h('label', { class: 'f' }, h('span', { class: 't' }, label), i)]; };
    const [old, oldL] = mk('目前密碼', 'current-password'), [pw, pwL] = mk('新密碼（至少 6 個字）', 'new-password'), [pw2, pw2L] = mk('再輸入一次新密碼', 'new-password');
    return h('form', { class: 'card', onsubmit: async e => {
      e.preventDefault();
      if (!old.value) return toast('請輸入目前密碼');
      if (pw.value.length < 6) return toast('新密碼至少 6 個字');
      if (pw.value !== pw2.value) return toast('兩次輸入的新密碼不一樣');
      await busy(e.target.querySelector('button.btn'), '儲存中', async () => { try { const r = await call('setPassword', { oldPassword: old.value, password: pw.value }); token = r.token; sessionStorage.setItem('wayee-token', token); old.value = pw.value = pw2.value = ''; toast('密碼已更新'); } catch (x) { toast(x.message); } });
    } }, h('h2', {}, '修改我的密碼'), h('p', { class: 'hint', style: 'margin-bottom:10px' }, `目前登入：${who.user}（${ROLE[who.role]}）`),
      h('div', { class: 'row' }, oldL, pwL, pw2L), h('button', { class: 'btn' }, '更新密碼'));
  }

  /* ───── 帳號管理（只有管理員看得到，伺服器端也會檢查） ───── */
  function randomPw(n = 8) {   // 不用容易看錯的 0 O 1 l I
    const set = 'abcdefghjkmnpqrstuvwxyz23456789';
    return [...crypto.getRandomValues(new Uint32Array(n))].map(x => set[x % set.length]).join('');
  }
  async function copyText(text, el) {
    try { await navigator.clipboard.writeText(text); toast('已複製'); }
    catch { el.focus(); el.select(); toast(document.execCommand('copy') ? '已複製' : '請手動複製選取的文字'); }
  }
  const shareText = a => `微雨漫作 後台帳號\n網址：${location.origin}${location.pathname}\n帳號：${a.user}\n密碼：${a.password}\n身分：${ROLE[a.role]}\n登入後請到「設定 → 修改我的密碼」換成自己的密碼。`;
  let draft = { user: '', password: '', role: 'teacher' };
  function accountsCard() {
    draft.password = draft.password || randomPw();
    const user = h('input', { value: draft.user, placeholder: '例如 amy 或 小米老師', autocomplete: 'off', maxlength: 20, oninput: e => draft.user = e.target.value });
    const pw = h('input', { value: draft.password, autocomplete: 'off', spellcheck: 'false', oninput: e => draft.password = e.target.value });
    const role = h('select', { onchange: e => draft.role = e.target.value }, Object.entries(ROLE).reverse().map(([k, n]) => h('option', { value: k, selected: k === draft.role }, n)));
    role.value = draft.role;
    const form = h('form', { onsubmit: async e => {
      e.preventDefault();
      const a = { user: draft.user.trim(), password: draft.password, role: draft.role };
      if (!a.user) return toast('請輸入帳號');
      if (a.password.length < 6) return toast('密碼至少 6 個字');
      await busy(form.querySelector('button[type=submit]'), '建立中', async () => {
        try { const r = await call('createAccount', a); accounts = r.accounts; created = a; draft = { user: '', password: '', role: 'teacher' }; render(); toast('帳號已建立'); }
        catch (x) { toast(x.message); }
      });
    } },
      h('div', { class: 'row' }, h('label', { class: 'f' }, h('span', { class: 't' }, '帳號'), user),
        h('label', { class: 'f' }, h('span', { class: 't' }, '密碼（已自動產生，可自己改）'), pw),
        h('label', { class: 'f' }, h('span', { class: 't' }, '身分'), role)),
      h('div', { class: 'btns2' }, h('button', { class: 'btn', type: 'submit' }, '建立帳號'), h('button', { class: 'btn ghost', type: 'button', onclick: () => { draft.password = pw.value = randomPw(); } }, '換一組密碼')));
    let share = null;
    if (created) {
      const ta = h('textarea', { readonly: true, rows: 6, 'aria-label': '要傳給對方的帳號資訊' }); ta.value = shareText(created);
      share = h('div', { class: 'share' }, h('p', {}, h('b', {}, '帳號已建立，複製下面內容傳給對方。'), h('span', { class: 'hint' }, ' 密碼只會顯示這一次。')), ta,
        h('div', { class: 'btns2' }, h('button', { class: 'btn', type: 'button', onclick: () => copyText(ta.value, ta) }, '複製'), h('button', { class: 'btn ghost', type: 'button', onclick: () => { created = null; render(); } }, '關閉')));
    }
    const rows = accounts.map(a => h('tr', {}, h('td', {}, a.user), h('td', {}, h('span', { class: `badge ${a.role === 'admin' ? '' : 'web'}` }, ROLE[a.role])),
      h('td', {}, a.owner ? h('span', { class: 'hint' }, '主管理員，不能刪除') : a.user === who.user ? h('span', { class: 'hint' }, '目前登入中') : h('button', { class: 'btn small danger', type: 'button', onclick: async e => {
        const btn = e.currentTarget;
        if (!confirmDel(`確定刪除帳號「${a.user}」？刪除後對方立刻無法使用後台。`)) return;
        await busy(btn, '刪除中', async () => { try { const r = await call('deleteAccount', { user: a.user }); accounts = r.accounts; if (created && created.user === a.user) created = null; render(); toast('帳號已刪除'); } catch (x) { toast(x.message); } });
      } }, '刪除'))));
    return h('div', { class: 'card' }, h('h2', {}, '帳號管理'), h('p', { class: 'hint', style: 'margin-bottom:10px' }, '老師可以使用後台所有功能、修改自己的密碼；只有管理員可以新增、刪除帳號。對方忘記密碼時，刪除帳號後用同一個帳號重新建立即可。'),
      form, share, h('h3', {}, `目前帳號（${accounts.length}）`),
      h('div', { class: 'tw' }, h('table', { class: 't' }, h('thead', {}, h('tr', {}, ['帳號', '身分', ''].map(x => h('th', {}, x)))), h('tbody', {}, rows))));
  }

  /* ═════════ 外框 ═════════ */
  const TABS = [['calendar', '預約日曆', viewCalendar], ['hero', '主視覺', viewHero], ['works', '作品說明', viewWorks], ['schedule', '每月課表', viewSchedule], ['photos', '照片牆', viewPhotos], ['settings', '設定', viewSettings]];
  function render() {
    const app = $('#app'), keepScroll = scrollY;
    const view = TABS.find(t => t[0] === tab) || TABS[0], main = h('main', { class: 'main' });
    if (DEMO) main.append(h('p', { class: 'demo' }, '示範模式：還沒串接 Google Sheet，資料只存在這個瀏覽器。'));
    if (view[0] !== 'calendar' && view[0] !== 'settings') main.append(h('div', { class: 'top' }, h('h2', { style: 'margin:0' }, view[1]), h('span', { class: 'grow' }), seedNote(view[0]), h('button', { class: 'btn', id: 'saveBtn', disabled: !dirty.size, onclick: () => saveAll().catch(e => toast(e.message)) }, dirty.size ? `儲存變更（${dirty.size}）` : '已儲存')));
    else main.append(h('div', { class: 'top' }, view[0] === 'settings' ? h('h2', { style: 'margin:0' }, '設定') : null, view[0] === 'settings' ? h('span', { class: 'grow' }) : null, view[0] === 'settings' ? h('button', { class: 'btn', id: 'saveBtn', disabled: !dirty.size, onclick: () => saveAll().catch(e => toast(e.message)) }, dirty.size ? `儲存變更（${dirty.size}）` : '已儲存') : null));
    if (view[0] === 'calendar') { const t = main.querySelector('.top'); if (!t.childNodes.length) t.remove(); }
    marks = [];
    view[2](main);
    paint();
    const meSel = h('select', { onchange: e => { localStorage.setItem('wayee-me', e.target.value); } }, h('option', { value: '' }, '（不指定）'), S.settings.teachers.map(t => h('option', { value: t, selected: t === me() }, t)));
    app.replaceChildren(h('div', { class: 'shell' },
      h('nav', { class: 'side', 'aria-label': '後台選單' }, h('h1', {}, '微雨漫作 後台'), TABS.map(([k, n]) => h('button', { class: 'tab', 'aria-current': k === tab, onclick: () => { created = null; tab = k; localStorage.setItem('wayee-tab', k); render(); scrollTo(0, 0); } }, n + (dirtyIn(k) ? ' •' : ''))), h('span', { class: 'grow' }),
        who && h('p', { class: 'hint who' }, `${who.user}（${ROLE[who.role]}）`),
        h('label', { class: 'hint' }, '我是哪位老師', meSel), h('a', { class: 'hint', href: 'index.html', target: '_blank' }, '看前台（新年版）'), h('a', { class: 'hint', href: 'index_original.html', target: '_blank' }, '看前台（常態版）'), h('button', { class: 'tab', onclick: async () => { try { await call('logout'); } catch { /* 登入已失效也照樣登出 */ } sessionStorage.removeItem('wayee-token'); location.reload(); } }, '登出')),
      main));
    paintSave();
    scrollTo(0, keepScroll);
  }
  const TABKEYS = { hero: ['hero'], works: ['works'], schedule: ['schedule'], photos: ['photos', 'tagGroups'], settings: ['settings'] };
  const dirtyIn = k => (TABKEYS[k] || []).some(x => dirty.has(x)) || (k === 'works' && dirty.has('schedule'));
  const seedNote = k => (!DEMO && TABKEYS[k] && !TABKEYS[k].some(x => S.seeded.includes(x))) ? h('span', { class: 'hint' }, '目前顯示的是範例資料，按「儲存」後才會寫進 Google Sheet') : null;

  /* ───── 登入 ───── */
  function loginView(msg) {
    const user = h('input', { name: 'username', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false', placeholder: '帳號', 'aria-label': '帳號', style: 'margin-bottom:10px' });
    const pw = h('input', { type: 'password', autocomplete: 'current-password', placeholder: DEMO ? '示範模式：隨便輸入' : '密碼', 'aria-label': '密碼' }), er = h('p', { class: 'err', role: 'alert' }, msg || '');
    const go = async e => { e.preventDefault(); er.textContent = ''; if (!DEMO && !user.value.trim()) { er.textContent = '請輸入帳號'; return; } try { const r = await call('login', { user: user.value.trim(), password: pw.value }); token = r.token; sessionStorage.setItem('wayee-token', token); start(); } catch (x) { er.textContent = x.message; } };
    $('#app').replaceChildren(h('form', { class: 'login', onsubmit: go }, h('h1', {}, '微雨漫作 後台'), h('p', { class: 'hint' }, DEMO ? '示範模式（尚未串接 Google Sheet）' : '請輸入帳號與密碼'), user, pw, h('button', { class: 'btn' }, '登入'), er));
    user.focus();
  }
  async function start() { try { await load(); render(); } catch (e) { loginView(e.message); } }
  if (DEMO || token) start(); else loginView();
})();
