/* 前台與後台共用的資料整理：把 content.js（或 Google Sheet 回傳）整理成同一種格式 */
(() => {
  const KEYS = ['hero', 'courses', 'schedule', 'crafts', 'photos', 'tagGroups', 'settings'];
  const uid = p => `${p}${Math.random().toString(36).slice(2, 8)}`;
  const OLD_PNG = /(public\/images\/(?:首頁_核心手作課程\/扭扭棒|首頁_核心手作課程\/石膏彩繪|首頁_核心手作課程\/黏土手作|首頁_許願課程\/動物湯圓吊飾球|首頁_許願課程\/聖誕襪掛飾|首頁_關於微雨\/about))\.png/g;
  const toWebp = o => Object.keys(o).forEach(k => {
    const v = o[k];
    if (typeof v === 'string') o[k] = v.replace(OLD_PNG, '$1.webp'); else if (v && typeof v === 'object') toWebp(v);
  });
  /* 整天開放：從開始時間起每 1.5 小時一個時段 */
  const SLOT = 90;
  const toMin = t => { const [h, m] = String(t || '0:0').split(':'); return +h * 60 + +m; };
  const toTime = n => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
  const allSlots = o => { const a = []; if (o.time && o.end) for (let t = toMin(o.time); t + SLOT <= Math.min(toMin(o.end), 1440 - 1); t += SLOT) a.push(toTime(t)); return a; };
  const slots = o => allSlots(o).filter(t => !(o.off || []).includes(t));
  /* 開放日的可選項目 → { name, fee, id }；courses 是 { 代號: 課程 } */
  const items = (o, courses, crafts) => (o.items || []).map(it => {
    if (it.type === 'course') { const c = courses[it.id]; return c && { name: c.name, fee: c.fee, id: it.id }; }
    if (it.type === 'craft') { const c = crafts.find(x => x.id === it.id); return c && { name: c.name, fee: c.fee, id: it.id }; }
    return { name: it.name, fee: it.fee, id: '' };
  }).filter(Boolean);
  const M = window.WAYEE_MODEL = {
    KEYS, uid, SLOT, toMin, toTime, allSlots, slots, items,
    /* 後台儲存過的集合，會蓋掉 content.js 裡的範例；沒存過的集合沿用範例 */
    merge(D, remote) {
      if (remote) KEYS.forEach(k => { if (remote[k] !== undefined && remote[k] !== null) D[k] = remote[k]; });
      return M.normalize(D);
    },
    normalize(D) {
      toWebp(D);   // Google Sheet 裡存的舊 .png 路徑，自動改指向壓縮後的 .webp
      const plain = {}, themed = {};
      Object.entries(D.courses || {}).forEach(([id, c]) => { if (c.page) themed[id] = { published: true, ...c }; else plain[id] = c; });
      D.courses = themed;
      D.schedule = (D.schedule || []).map((x, i) => {
        let o;
        if (Array.isArray(x)) {
          const [date, time, id, hot] = x; o = { date, time: time || '', hot: !!hot };
          if (themed[id]) o.course = id; else if (plain[id]) { o.title = plain[id].name; o.fee = plain[id].fee; } else { o.market = true; o.title = '市集擺攤'; }
        } else o = { time: '', ...x };
        o.id = o.id || `s${i}`; return o;
      });
      D.hero = (D.hero || []).map(h => ({ icon: 'arrow', ...h }));
      D.crafts = (D.crafts || []).map(c => ({ tags: [], images: [], ...c }));
      D.photos = (D.photos || []).map(p => Array.isArray(p) ? { image: p[0], tags: p.slice(1) } : p);
      D.settings = { capacity: 10, teachers: [], ...(D.settings || {}) };
      return D;
    }
  };
})();
