/* 啟動器：先讀 data/content.js（範例資料）→ 有設定 api 就向 Google Sheet 要最新內容 → 再依序載入這一頁要用的 js */
(() => {
  const me = document.currentScript, run = (me.dataset.run || '').split(',').filter(Boolean);
  const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.async = false; s.onload = ok; s.onerror = () => no(src); document.head.appendChild(s); });
  const timeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no('timeout'), ms))]);
  /* 先把這頁會用到的 js 全部預載（和等 Google Sheet 同時進行），之後依序執行時直接從快取拿 */
  const base = ['data/content.js', 'data/config.js', 'assets/js/model.js'];
  [...base, ...run].forEach(href => { const l = document.createElement('link'); l.rel = 'preload'; l.as = 'script'; l.href = href; document.head.appendChild(l); });
  (async () => {
    await Promise.all(base.map(load));   // async=false：同時下載、依插入順序執行
    const D = window.WAYEE_DATA, api = (window.WAYEE_CONFIG || {}).api, M = window.WAYEE_MODEL;
    D.api = api || '';
    /* LINE 預約開關：config.js 的 liffLive 設 true 才對所有人開放；測試期在任何頁面網址加 ?line=1 就只有自己看到新流程 */
    const cfg = window.WAYEE_CONFIG || {};
    if (/[?&]line=1(&|$)/.test(location.search)) { try { sessionStorage.setItem('wayee-line', '1'); localStorage.setItem('wayee-line', '1'); } catch { } }
    let tester = false; try { tester = sessionStorage.getItem('wayee-line') === '1' || localStorage.getItem('wayee-line') === '1'; } catch { }
    D.liffId = cfg.liffId && (cfg.liffLive || tester) ? cfg.liffId : '';
    let remote = null;
    if (api) {
      try { remote = (await timeout(fetch(`${api}?action=content`).then(r => r.json()), 6000)).data; localStorage.setItem('wayee-cache', JSON.stringify(remote)); }
      catch { try { remote = JSON.parse(localStorage.getItem('wayee-cache')); } catch { } }
    }
    M.merge(D, remote);
    D.booked = (remote && remote.booked) || {};   // 各時段已預約人數，判斷「已額滿」用
    for (const src of run) await load(src);
    window.WAYEE_BOOTED = true; document.dispatchEvent(new Event('wayee:ready'));   // 這一頁的 js 都載入完：LINE 登入回來後，等這個訊號才自動送出預約
    /* 內頁的「回首頁」連結，依目前色系導向 index.html 或 index_original.html */
    const home = (window.WAYEE || {}).home;
    if (home && home !== 'index.html') document.querySelectorAll('a[href^="index.html"]').forEach(a => a.setAttribute('href', a.getAttribute('href').replace('index.html', home)));
  })().catch(e => { console.error('載入失敗：', e); document.body.insertAdjacentHTML('afterbegin', '<p style="padding:24px;text-align:center">頁面載入失敗，請重新整理。</p>'); });
})();
