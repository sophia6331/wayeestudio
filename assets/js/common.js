/* 各頁共用：Header、Footer、預約表單 pop out、提示訊息 */
console.info('wayee build 20261222c');
(() => {
  const D = window.WAYEE_DATA, page = document.body.dataset.page;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0'), WEEK = '日一二三四五六';
  const W = window.WAYEE = { D, $, $$, esc, pad, WEEK };

  /* 主題（聖誕／粉嫩）：theme/theme.js 決定 logo，theme/theme.css 決定顏色與裝飾 */
  const themeName = document.documentElement.dataset.theme || 'original';
  W.home = themeName === 'original' ? 'index_original.html' : 'index.html';
  const T = W.theme = window.WAYEE_THEME || { logoHeader: 'public/images/logos/white.png', logoHeaderSolid: 'public/images/logos/black.png', logoFooter: 'public/images/logos/black.png' };

  /* 場次 */
  const now = new Date();
  W.todayKey = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const MD = window.WAYEE_MODEL;
  W.sessions = D.schedule.map((o, n) => {
    if (o.open) {   // 整天開放：預約時自選時段與項目
      const course = { name: o.title || '手作自由選', fee: '依項目而定', open: true, menu: MD.menu(o, D.works, MD.catList(D.tagGroups)), slots: MD.slots(o), end: o.end };
      return { n, id: '', date: o.date, time: o.time || '', hot: o.hot, cap: o.cap, course, past: o.date < W.todayKey };
    }
    const t = o.course && D.works.find(w => w.id === o.course), shown = t && t.published !== false;
    const course = o.market ? null : t ? { name: t.name, fee: t.fee, page: shown || undefined } : { name: o.title || '手作課', fee: o.fee || 0 };
    return { n, id: o.course || '', date: o.date, time: o.time || '', hot: o.hot, cap: o.cap, course, past: o.date < W.todayKey };
  });
  W.workOf = id => D.works.find(w => w.id === id);
  W.bookable = W.sessions.filter(s => s.course && !s.past && (!s.course.open || (s.course.slots.length && s.course.menu.length))).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  /* 座位：已預約人數達到這個場次的名額（每月課表的手動名額，沒設就用「設定」的教室座位數）→ 前台顯示已額滿、不能預約（後台老師仍可手動加人） */
  W.cap = +(D.settings && D.settings.capacity) || 10;
  W.booked = D.booked || {};
  const hasOpen = date => D.schedule.some(o => o.open && o.date === date);
  W.left = (s, time) => MD.capOf(s, W.cap) - MD.load(W.booked[s.date], time === undefined ? s.time : time, hasOpen(s.date));
  W.refreshFull = () => W.sessions.forEach(s => s.full = !!s.course && !s.past && (s.course.open ? !s.course.slots.some(t => W.left(s, t) > 0) : W.left(s) <= 0));
  W.refreshFull();
  W.fullText = s => s.full ? '（已額滿）' : '';
  W.timeText = s => s.course && s.course.open ? `${s.time}–${s.course.end}` : s.time;
  W.whenText = s => `${s.date.replace(/-/g, '/')}（${WEEK[new Date(s.date + 'T00:00').getDay()]}）${W.timeText(s) || '時間另行通知'}`;
  W.shortWhen = s => `${+s.date.slice(5, 7)}/${+s.date.slice(8)}（${WEEK[new Date(s.date + 'T00:00').getDay()]}）${W.timeText(s)}`;
  /* 費用：純數字顯示成 NT$；文字（如「依現場作品而定」）照原文顯示 */
  W.isPrice = v => /^[\d,]+$/.test(String(v ?? '').trim());
  W.money = v => W.isPrice(v) ? `NT$ ${Number(String(v).replace(/,/g, '')).toLocaleString()}` : String(v ?? '').trim() || '請 LINE 詢問';

  /* 社群圖示：把官方 logo 放到 public/images/icons/，再把檔名和副檔名登記在下面（沒登記就只顯示文字，不會產生 404）
     例：const ICON_FILES = { facebook: 'svg', instagram: 'svg', line: 'png' }; */
  const ICON_FILES = {};
  const icon = (file, text) => `${ICON_FILES[file] ? `<img src="public/images/icons/${file}.${ICON_FILES[file]}" alt="">` : ''}<span>${text}</span>`;
  W.icon = icon;

  /* Header / Footer / 預約視窗 */
  const home = page === 'home' ? '' : W.home;
  $('#header').innerHTML = `
    <a class="brand" href="${W.home}">${T.logoHeader === T.logoHeaderSolid ? `<img class="logo" src="${T.logoHeader}" alt="">` : `<img class="logo logo-hero" src="${T.logoHeader}" alt=""><img class="logo logo-solid" src="${T.logoHeaderSolid}" alt="">`}<span><b>微雨漫作</b><small>Wayee Studio</small></span></a>
    <button class="menu-btn" aria-expanded="false" aria-controls="nav"><i></i><span class="sr">選單</span></button>
    <nav id="nav" aria-label="主選單">
      <a href="${home}#news">最新活動</a><a href="${home}#calendar">本月課程</a><a href="${home}#about">關於微雨</a><a href="${home}#contact">聊聊合作</a>
      <a class="shop" data-link="shop" target="_blank" rel="noopener">線上商城<span class="sr">（另開視窗）</span></a>
    </nav>`;
  /* 點 logo：回到最上面，網址不帶 #news（首頁上不重新整理；內頁則照連結回首頁） */
  if (page === 'home') $('.brand').addEventListener('click', e => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); history.replaceState(null, '', location.pathname + location.search); });
  $('#footer').innerHTML = `
    <img src="${T.logoFooter}" alt="微雨漫作標誌" width="85" height="100">
    <p class="studio">微雨漫作工作室</p>
    <p><a data-link="map" target="_blank" rel="noopener">${esc(D.studio.address)}</a></p>
    <ul class="social">
      <li><button data-link="fb" aria-label="Facebook">${icon('facebook', 'FB')}</button></li>
      <li><button data-link="ig" aria-label="Instagram">${icon('instagram', 'IG')}</button></li>
      <li><button data-link="line" aria-label="LINE">${icon('line', 'LINE')}</button></li>
    </ul>`;
  W.formHTML = (id, title) => `
    <form class="book-form" id="${id}">
      ${title ? `<h2>${title}</h2>` : ''}
      <label>課程名稱<select name="session" required></select></label>
      <label>日期與時間<input name="when" readonly tabindex="-1"></label>
      <label data-open hidden>時段（每次 1.5 小時）<select name="slot" required disabled></select></label>
      <div class="pick" data-cats hidden><span>手作項目</span><div class="opts" role="radiogroup" aria-label="手作項目"></div></div>
      <div class="pick" data-works hidden><span>作品</span><div class="opts" role="radiogroup" aria-label="作品"></div></div>
      <label>費用（每人）<input name="fee" readonly tabindex="-1"></label>
      <label>人數<span class="stepper"><button type="button" data-step="-1" aria-label="減少人數">−</button><input name="people" type="number" min="1" max="20" value="1" required inputmode="numeric"><button type="button" data-step="1" aria-label="增加人數">＋</button></span></label>
      <p class="full-note" hidden><b>已額滿</b>　想候補或詢問能否加位，請<button type="button" class="text-link" data-link="line">用 LINE 告訴我們</button>。</p>
      ${D.liffId ? '' : '<label>LINE 暱稱（選填）<input name="nick" maxlength="40" autocomplete="nickname" placeholder="讓我們認得你"></label>'}
      <button class="btn wide">${D.liffId ? '用 LINE 預約' : '送出預約'}</button>
      ${D.liffId ? '<p class="line-note">按下後會開啟 LINE 登入，<br>確認與課前提醒都會傳到你的 LINE。</p>' : ''}
    </form>`;
  document.body.insertAdjacentHTML('beforeend', `
    <dialog id="booking" aria-label="預約課程">
      <button class="close" data-close aria-label="關閉">×</button>
      ${W.formHTML('dlgForm', '預約課程')}
      <div id="done" hidden>
        <img src="${T.logoFooter}" alt="" width="94" height="110">
        <h2 tabindex="-1">預約成功！</h2>
        <p data-ok>確認訊息已傳到你的 LINE，<br>課前一天早上也會提醒你。</p>
        <p data-nopush hidden>也歡迎加入 <a data-link="line" href="http://lin.ee/WptMq2aS" target="_blank" rel="noopener"><strong>LINE 官方帳號</strong></a> 方便連絡唷！</p>
        <button class="btn wide" data-nopush hidden data-link="line">加入 LINE 官方帳號</button>
        <button class="btn wide" data-ok data-close>完成</button>
        <small>${D.api ? '' : '這是設計預覽版，資料尚未送出。'}</small>
      </div>
    </dialog>
    <dialog id="friendGate" aria-label="加入官方帳號">
      <button class="close" data-close aria-label="關閉">×</button>
      <div class="gate">
        <img src="${T.logoFooter}" alt="" width="94" height="110">
        <h2 tabindex="-1">還差一步</h2>
        <p>預約前請先加入官方帳號，<br>確認與課前提醒才傳得到你的 LINE。</p>
        <a class="btn wide gate-add" data-link="line" href="http://lin.ee/WptMq2aS" target="_blank" rel="noopener">加入官方帳號</a>
        <button type="button" class="btn wide ghost" data-retry>我已加入，繼續預約</button>
        <small>你填的資料都還在，不用重填。</small>
      </div>
    </dialog>
    <dialog id="sending" aria-live="assertive">
      <div data-busy><i class="spinner" aria-hidden="true"></i><p>預約送出中，請稍候…</p></div>
      <div data-fail hidden>
        <h2 tabindex="-1"></h2>
        <p></p>
        <button type="button" class="btn wide" data-close>返回表單</button>
        <button type="button" class="text-link" data-link="line">用 LINE 告訴我們</button>
      </div>
    </dialog>
    <p id="toast" role="status"></p>`);

  /* 送出中的遮罩與失敗訊息。用 dialog 才能蓋在預約彈窗上面 */
  const sending = $('#sending'), busy = $('[data-busy]', sending), fail = $('[data-fail]', sending);
  sending.addEventListener('cancel', e => { if (!busy.hidden) e.preventDefault(); });   // 送出中不讓 Esc 關掉
  const showBusy = text => { $('p', busy).textContent = text || '預約送出中，請稍候…'; busy.hidden = false; fail.hidden = true; sending.classList.remove('failed'); if (!sending.open) sending.showModal(); };
  const showFail = (title, text) => {
    busy.hidden = true; fail.hidden = false; sending.classList.add('failed');
    $('h2', fail).textContent = title; $('p', fail).textContent = text;
    if (!sending.open) sending.showModal();
    $('h2', fail).focus();
  };

  let toastTimer;
  W.toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600); };
  $$('a[data-link]').forEach(a => { if (D.links[a.dataset.link]) a.href = D.links[a.dataset.link]; });

  /* Header 捲動、手機選單 */
  const header = $('#header'), menu = $('.menu-btn'), nav = $('#nav');
  const onScroll = () => header.classList.toggle('solid', page !== 'home' || scrollY > 30 || nav.classList.contains('open'));
  const setMenu = open => { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); onScroll(); };
  addEventListener('scroll', onScroll, { passive: true });
  menu.onclick = () => setMenu(!nav.classList.contains('open'));
  nav.onclick = e => { if (e.target.closest('a')) setMenu(false); };
  onScroll();

  /* 預約表單：課程名稱帶入日期與費用 */
  const dlg = $('#booking'), dlgForm = $('#dlgForm'), done = $('#done');
  /* opts.work：作品頁沒有指定場次時，客人是來預約「這個作品」，但場次是同手作項目的其他時段；opts.label：選單文字 */
  W.mountForm = (form, list, selected, workId, opts = {}) => {
    const f = form.elements;
    const labelOf = s => (opts.label ? opts.label(s) : `${s.course.name}｜${W.shortWhen(s)}`) + W.fullText(s);
    const own = s => opts.work && !s.course.open && s.id !== opts.work.id;   // 同時段開的是別的作品
    f.session.innerHTML = list.map(s => `<option value="${s.n}">${esc(labelOf(s))}</option>`).join('');
    if (selected != null && list.some(s => s.n == selected)) f.session.value = selected;
    const price = v => W.money(v);
    const catBox = form.querySelector('[data-cats]'), workBox = form.querySelector('[data-works]');
    const radios = (name, list, req = true) => list.map((x, i) => `<label><input type="radio" name="${name}" value="${i}"${req ? ' required' : ''}><span>${esc(x.name)}</span></label>`).join('');
    const picked = () => {   // 目前點選的手作項目與作品
      const c = (W.sessions[f.session.value] || {}).course, on = n => form.querySelector(`[name=${n}]:checked`);
      const cat = c && c.open && on('cat') ? c.menu[on('cat').value] : null;
      return { cat, work: cat && on('work') ? cat.works[on('work').value] : null };
    };
    const update = () => {
      const s = W.sessions[f.session.value]; if (!s) return;
      const slot = s.course.open && f.slot.value, { cat, work } = picked();
      f.when.value = slot ? W.whenText({ date: s.date, time: `${slot}–${MD.toTime(MD.toMin(slot) + MD.SLOT)}` }) : W.whenText(s);
      f.fee.value = !s.course.open ? price(own(s) ? opts.work.fee : s.course.fee) : work ? price(work.fee) : cat && opts.work && cat.name === opts.work.cat ? price(opts.work.fee) : cat && !cat.works.length ? '依作品而定' : '依項目而定';
    };
    /* 額滿狀態：課程選單、時段選單加註「已額滿」；選到額滿場次時，送出按鈕改成「已額滿・LINE 詢問候補」（按了開 LINE，不會送出預約） */
    const btn = form.querySelector('button.btn'), note = form.querySelector('.full-note');
    const slotLabel = (s, t) => `${t}–${MD.toTime(MD.toMin(t) + MD.SLOT)}${W.left(s, t) > 0 ? '' : '（已額滿）'}`;
    const state = () => {
      const s = W.sessions[f.session.value]; if (!s) return;
      [...f.session.options].forEach(o => { const x = W.sessions[o.value]; o.textContent = labelOf(x); });
      if (s.course.open) [...f.slot.options].forEach(o => { if (!o.value) return; o.disabled = W.left(s, o.value) <= 0; o.textContent = slotLabel(s, o.value); if (o.disabled && o.selected) f.slot.value = ''; });
      btn.type = s.full ? 'button' : 'submit'; btn.classList.toggle('is-full', !!s.full); note.hidden = !s.full;
      if (s.full) btn.dataset.link = 'line'; else delete btn.dataset.link;
      btn.textContent = s.full ? '已額滿・LINE 詢問候補' : D.liffId ? '用 LINE 預約' : '送出預約';
    };
    const showWorks = () => {
      const { cat } = picked(), list = cat ? cat.works : [];
      workBox.hidden = !list.length; workBox.querySelector('.opts').innerHTML = radios('work', list, !opts.work) + (list.length ? `<label><input type="radio" name="work" value="-1"${opts.work ? '' : ' required'}><span>到教室再逛逛</span></label>` : '');   // 不指定作品：預約只記手作項目
    };
    const fill = () => {
      const s = W.sessions[f.session.value]; if (!s) return;
      const open = !!s.course.open;
      form.querySelectorAll('label[data-open]').forEach(l => { l.hidden = !open; l.querySelector('select').disabled = !open; });
      f.slot.innerHTML = open ? `<option value="">請選擇時段</option>${s.course.slots.map(t => `<option value="${t}"${W.left(s, t) > 0 ? '' : ' disabled'}>${slotLabel(s, t)}</option>`).join('')}` : '';
      catBox.hidden = !open; catBox.querySelector('.opts').innerHTML = open ? radios('cat', s.course.menu) : '';
      showWorks();
      /* 從作品頁進來：整天開放場次先幫忙點好這個作品和它的手作項目 */
      const mi = open && workId ? s.course.menu.findIndex(m => m.works.some(w => w.id === workId)) : -1;
      const ci = mi >= 0 ? mi : open && opts.work ? s.course.menu.findIndex(m => m.name === opts.work.cat) : -1;   // 沒指定這個作品 → 至少先點好同一個手作項目
      if (ci >= 0) {
        catBox.querySelector(`[value="${ci}"]`).checked = true; showWorks();
        if (mi >= 0) workBox.querySelector(`[value="${s.course.menu[ci].works.findIndex(w => w.id === workId)}"]`).checked = true;
      }
      update(); state();
    };
    f.session.onchange = fill; f.slot.onchange = update;
    catBox.onchange = () => { showWorks(); update(); }; workBox.onchange = update; fill();
    form.onsubmit = async e => {
      e.preventDefault();
      const s = W.sessions[f.session.value], keep = f.session.value;
      const { cat, work } = picked(), pw = opts.work;
      const item = s.course.open ? work || (pw && cat.name === pw.cat ? { name: pw.name, id: pw.id } : { name: cat.name, id: '' }) : own(s) ? { name: pw.name, id: pw.id } : { name: s.course.name, id: s.id }, time = s.course.open ? f.slot.value : s.time;
      const finish = (pushed = true) => { form.reset(); f.session.value = keep; fill(); W.showDone(pushed); };
      /* 送出前先用目前的座位資料擋一次（最後還是以後台 Google Sheet 為準） */
      const left = W.left(s, time), noSeat = n => n > 0 ? `這個時段目前只剩 ${n} 個座位，請調整人數或換個時段。` : '這個時段剛剛額滿了，請換個時段，或用 LINE 詢問能否加位。';
      if (s.full || +f.people.value > left) { state(); return showFail(left > 0 ? '座位不夠了' : '這個時段已額滿', noSeat(left)); }
      if (!D.api) return finish();
      /* LINE 登入：還沒登入就先存下填好的資料、跳去 LINE 登入，登入回來後自動送出 */
      const auth = {};
      if (D.liffId) {
        if (!await W.liffReady) return showFail('LINE 登入暫時無法使用', '請稍後再試，或直接用 LINE 告訴我們。');
        if (!liff.isLoggedIn() || !liff.getIDToken()) return W.lineLogin(form);
        auth.idToken = liff.getIDToken(); auth.accessToken = liff.getAccessToken();
      }
      btn.disabled = true;
      showBusy();
      const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 30000);
      fetch(D.api, { method: 'POST', signal: stop.signal, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'createBooking', date: s.date, time, course: item.name, courseId: item.id, people: +f.people.value, fee: f.fee.value, ...(f.nick ? { nick: f.nick.value.trim() || '（未填）' } : {}), ...auth }) })
        .then(r => r.json()).then(j => {
          if (!j.ok && j.error === 'full') {   // 剛好被別人訂走：更新座位資料，畫面改成最新狀態
            if (j.booked) W.booked = j.booked;
            W.refreshFull();
            return showFail(j.left > 0 ? '座位不夠了' : '這個時段已額滿', noSeat(j.left || 0));
          }
          if (!j.ok && j.error === 'not_friend') { sending.close(); return W.friendGate(form); }   // 還不是官方帳號好友：預約還沒建立，先請他加入
          if (!j.ok && (j.error === 'bad_token' || j.error === 'need_login')) {   // 登入逾時（ID token 只有 1 小時）：重新登入再自動送出
            sending.close();
            if (liff.isInClient()) return showFail('登入逾時了', '請關掉這個視窗，重新整理頁面後再送出一次。');
            liff.logout(); return W.lineLogin(form);
          }
          if (!j.ok) return showFail('預約沒有成功', '資料沒有送進系統，請再試一次，或直接用 LINE 告訴我們。');
          sending.close();
          (W.booked[s.date] = W.booked[s.date] || []).push([time || '', +f.people.value]); W.refreshFull();   // 這台裝置馬上反映剛訂走的座位
          /* LINE Tag 轉換：預約確實送出成功才記一次（基本程式碼在各頁 <head>） */
          if (window._lt) window._lt('send', 'cv', { type: 'Conversion' }, ['f967157d-2060-4a28-ae30-4876cce420a3']);
          finish(j.pushed !== false);
        })
        /* 斷線或逾時：後台可能已經收到，不能直接說失敗，避免客人重複預約 */
        .catch(() => showFail('無法確認是否預約成功', '網路不穩或等候太久。為避免重複預約，請先用 LINE 跟我們確認。'))
        .finally(() => { clearTimeout(timer); btn.disabled = false; state(); });
    };
  };
  W.openBooking = n => { W.mountForm(dlgForm, W.bookable, n); dlgForm.hidden = false; done.hidden = true; dlg.showModal(); };
  W.showDone = (pushed = true) => { $$('[data-ok]', done).forEach(e => e.hidden = !pushed); $$('[data-nopush]', done).forEach(e => e.hidden = pushed); dlgForm.hidden = true; done.hidden = false; if (!dlg.open) dlg.showModal(); $('h2', done).focus(); };

  /* ───── LINE 登入（LIFF）─────
     每一頁都載入並 init（官方規定），但不會自動登入；只有按「用 LINE 預約」而且還沒登入時，才跳去 LINE 登入。
     跳走前把填好的資料放進回來的網址（?wd=…），登入回來後自動還原表單並送出。 */
  const DRAFT_PARAM = 'wd', DRAFT_KEY = 'wayee-draft', DRAFT_TTL = 30 * 60e3;
  W.liffReady = !D.liffId ? Promise.resolve(false) : new Promise(res => {
    const sc = document.createElement('script');
    sc.src = 'https://static.line-scdn.net/liff/edge/2/sdk.js';
    sc.onload = () => liff.init({ liffId: D.liffId }).then(() => res(true)).catch(err => { console.warn('LIFF init 失敗', err); res(false); });
    sc.onerror = () => res(false);
    document.head.appendChild(sc);
  });
  W.lineLogin = form => {
    const f = form.elements, on = n => form.querySelector(`[name=${n}]:checked`);
    const draft = { w: form.id === 'dlgForm' ? 'dlg' : 'page', n: f.session.value, sl: f.slot.disabled ? '' : f.slot.value, c: on('cat') ? on('cat').value : '', k: on('work') ? on('work').value : '', p: f.people.value, t: Date.now() };
    const u = new URL(location.href); u.hash = '';
    [...u.searchParams.keys()].forEach(k => { if (/^liff|^code$|^state$|^friendship/.test(k) || k === DRAFT_PARAM) u.searchParams.delete(k); });
    const back = u.toString();   // 回來要到的頁面（不含草稿）
    u.searchParams.set(DRAFT_PARAM, JSON.stringify(draft));
    /* 手機的 LINE App 登入完常會回到網站首頁、網址上的資料會不見，所以同時存一份在這台裝置，回來後再導回原頁面 */
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ d: draft, back, u: u.toString() })); } catch { }
    showBusy('正在前往 LINE 登入…請稍候，登入後會自動完成預約');
    liff.login({ redirectUri: u.toString() });
  };
  const fire = (el, type, bubbles) => el.dispatchEvent(new Event(type, { bubbles: !!bubbles }));
  const resume = d => {   // 登入回來：把表單還原成跳走前的樣子，再按下送出
    let form;
    if (d.w === 'dlg') { W.openBooking(+d.n); form = dlgForm; } else form = $('.book-form:not(#dlgForm)');
    if (!form) return;
    const f = form.elements;
    f.session.value = d.n; fire(f.session, 'change');
    if (d.sl) { f.slot.value = d.sl; fire(f.slot, 'change'); }
    const pick = (name, v) => { const r = v !== '' && form.querySelector(`[name=${name}][value="${v}"]`); if (r) { r.checked = true; fire(r, 'change', true); } };
    pick('cat', d.c); pick('work', d.k);
    f.people.value = d.p;
    if (form.id !== 'dlgForm') form.scrollIntoView({ block: 'center' });
    form.requestSubmit();
  };
  const readSaved = () => { try { const v = JSON.parse(localStorage.getItem(DRAFT_KEY)); return v && v.d && Date.now() - v.d.t <= DRAFT_TTL ? v : null; } catch { return null; } };
  const clearSaved = () => { try { localStorage.removeItem(DRAFT_KEY); } catch { } };
  if (D.liffId) {
    const sp = new URL(location.href).searchParams, saved = readSaved();
    /* 手機登入回來常落在首頁（網址帶 ?liff.state=…）。LIFF init 之後只會把網址「改寫」成原頁面，畫面內容仍是首頁，所以 init 之後要再檢查一次 */
    if (sp.has(DRAFT_PARAM) || sp.has('liff.state') || saved) Promise.all([W.liffReady, new Promise(r => window.WAYEE_BOOTED ? r() : document.addEventListener('wayee:ready', r, { once: true }))]).then(([ok]) => {
      const wdNow = new URL(location.href).searchParams.get(DRAFT_PARAM);
      let d = null;
      if (wdNow) { try { d = JSON.parse(wdNow); } catch { } }
      else if (ok && saved && liff.isLoggedIn()) d = saved.d;   // 網址上的資料不見了：用這台裝置存的那份
      else return;   // 一般瀏覽：不處理
      if (d && d.w === 'page' && !$('.book-form:not(#dlgForm)')) {   // 預約是在課程頁填的，但現在畫面是別頁：整頁重新載入到正確的頁面
        const target = wdNow ? location.href : saved.u;
        try { if (sessionStorage.getItem('wayee-hop') !== target) { sessionStorage.setItem('wayee-hop', target); location.replace(target); return; } } catch { }
      }
      const u = new URL(location.href); u.searchParams.delete(DRAFT_PARAM); history.replaceState(null, '', u);   // 網址上不留這串資料
      clearSaved(); try { sessionStorage.removeItem('wayee-hop'); } catch { }
      if (!d || Date.now() - d.t > DRAFT_TTL) return;
      if (!ok || !liff.isLoggedIn()) return W.toast('LINE 登入沒有完成，預約還沒送出');
      resume(d);
    }).finally(() => setTimeout(() => { const e = document.getElementById('earlyBusy'); if (e) e.remove(); }, 400));
  }
  /* 還不是官方帳號好友：預約還沒建立。加入後按「我已加入」，用同一份資料再送一次 */
  const gate = $('#friendGate'); let gateForm = null;
  W.friendGate = form => { gateForm = form; gate.showModal(); $('h2', gate).focus(); };
  $('[data-retry]', gate).onclick = () => { gate.close(); if (gateForm) gateForm.requestSubmit(); };

  /* 點選處理 */
  document.addEventListener('click', e => {
    const ev = e.target.closest('[data-session]');
    if (ev) {
      const s = W.sessions[ev.dataset.session];
      if (s.past) return W.toast('這堂課已經結束了');
      if (s.course.page) { location.href = `course.html?id=${s.id}&s=${s.n}`; return; }
      return W.openBooking(s.n);
    }
    const link = e.target.closest('button[data-link]');
    if (link) {
      const url = D.links[link.dataset.link];
      if (url) open(url, '_blank', 'noopener');
      else if (dlg.open) $('small', done).textContent = 'LINE 官方帳號連結待提供。';
      else W.toast('連結待提供');
      return;
    }
    const st = e.target.closest('[data-step]');
    if (st) { const p = st.closest('form').elements.people; p.value = Math.min(20, Math.max(1, (+p.value || 1) + +st.dataset.step)); return; }
    if (e.target.closest('[data-close]')) return e.target.closest('dialog').close();
    if (e.target.tagName === 'DIALOG' && e.target !== sending) { const r = e.target.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.target.close(); }
  });

  /* 直接開啟 #段落 網址時，內容畫完後再定位一次 */
  if (location.hash) addEventListener('load', () => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' }));
})();
