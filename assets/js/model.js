/* 前台與後台共用的資料整理：把 content.js（或 Google Sheet 回傳）整理成同一種格式 */
(() => {
  const KEYS = ['hero', 'courses', 'schedule', 'crafts', 'works', 'photos', 'tagGroups', 'settings'];
  const uid = p => `${p}${Math.random().toString(36).slice(2, 8)}`;
  const OLD_IMG = /(public\/images\/(?:首頁_核心手作課程\/(?:扭扭棒|石膏彩繪|黏土手作|鉤針編織|肌理畫|曼陀羅點點畫|羊毛氈)|首頁_許願課程\/(?:動物湯圓吊飾球|聖誕襪掛飾|石膏擺設彩繪盤)|首頁_關於微雨\/about))\.(?:png|jpg)/g;
  const toWebp = o => Object.keys(o).forEach(k => {
    const v = o[k];
    if (typeof v === 'string') o[k] = v.replace(OLD_IMG, '$1.webp'); else if (v && typeof v === 'object') toWebp(v);
  });
  /* 整天開放：每次 1.5 小時，開始時間每 30 分鐘一個 */
  const SLOT = 90, STEP = 30;
  const toMin = t => { const [h, m] = String(t || '0:0').split(':'); return +h * 60 + +m; };
  const toTime = n => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
  const slots = o => { const a = []; if (o.time && o.end) for (let t = toMin(o.time); t + SLOT <= Math.min(toMin(o.end), 1440 - 1); t += STEP) a.push(toTime(t)); return a; };
  const inOpen = (o, t) => !!t && t >= o.time && t < o.end;
  /* 座位：list＝這天的 [[開始時間, 人數], ...]。當天有整天開放 → 每筆佔 1.5 小時，取最多同時人數；否則只算同一開始時間（和 Code.gs 同算法） */
  const load = (list, time, overlap) => {
    list = list || [];
    if (!overlap || !time) return list.reduce((n, [t, k]) => n + ((t || '') === (time || '') ? +k || 0 : 0), 0);
    const from = toMin(time), xs = list.filter(x => x[0]).map(([t, k]) => [toMin(t), +k || 0]);
    const points = [from, ...xs.map(x => x[0]).filter(t => t > from && t < from + SLOT)];
    return Math.max(...points.map(p => xs.reduce((n, [t, k]) => n + (t <= p && p < t + SLOT ? k : 0), 0)));
  };
  /* 手作項目清單：照片牆標籤裡的「手作項目」群組 */
  const catList = groups => ((groups || []).find(g => g.name === '手作項目') || (groups || [])[0] || { tags: [] }).tags;
  /* 沒指定分類的作品：依作品的標籤或名稱猜一個 */
  const guessCat = (name, tags, cats) => cats.find(c => (tags || []).includes(c)) || cats.find(c => (tags || []).some(t => c.includes(t) || t.includes(c)) || String(name).includes(c)) || '';
  /* 開放日的可選作品 → { name, fee, id, cat }；works 是作品說明清單（舊資料的 course／craft 類型也認得） */
  const items = (o, works, cats = []) => (o.items || []).map(it => {
    const w = it.type ? (works || []).find(x => x.id === it.id) : it;
    if (!w || (it.type && w.published === false)) return null;   // 下架的作品不開放預約
    return { name: w.name, fee: w.fee, id: it.type ? it.id : '', cat: it.cat !== undefined ? it.cat : (w.cat || guessCat(w.name, w.tags, cats)) };
  }).filter(Boolean);
  /* 官網的兩層選單：手作項目 → 作品（直接勾選的項目可以沒有作品） */
  const menu = (o, allWorks, cats = []) => {
    const works = items(o, allWorks, cats);
    const names = [...new Set([...(o.cats || []), ...works.map(w => w.cat).filter(Boolean)])];
    const rank = n => { const i = cats.indexOf(n); return i < 0 ? cats.length : i; };
    const list = names.sort((a, b) => rank(a) - rank(b)).map(name => ({ name, works: works.filter(w => w.cat === name) }));
    const other = works.filter(w => !w.cat);
    return other.length ? [...list, { name: '其他', works: other }] : list;
  };
  /* 場次名額：每月課表設「手動名額」就用它（可以比教室座位數多）；沒設就用「設定」的教室座位數 */
  const capOf = (o, def) => (o && +o.cap > 0 ? +o.cap : +def || 10);
  /* 某天某開始時間屬於哪個場次：同時間的固定場次優先，其次是涵蓋這個時間的整天開放 */
  const sessionAt = (schedule, date, time) => {
    const day = (schedule || []).filter(o => o && o.date === date && !o.market);
    return day.find(o => !o.open && (o.time || '') === (time || '')) || day.find(o => o.open && inOpen(o, time)) || null;
  };
  const M = window.WAYEE_MODEL = {
    KEYS, uid, SLOT, STEP, toMin, toTime, slots, inOpen, load, capOf, sessionAt, catList, guessCat, items, menu,
    /* 後台儲存過的集合，會蓋掉 content.js 裡的範例；沒存過的集合沿用範例 */
    /* 舊資料（主題課程 courses＋其他手作 crafts）合併成一份作品說明 works；代號不變，所以課表和網址都不會斷 */
    toWorks(D) {
      const cats = catList(D.tagGroups), out = [];
      Object.entries(D.courses || {}).forEach(([id, c]) => { const p = c.page || {}; out.push({ id, name: c.name, fee: c.fee, published: c.published !== false, images: p.images || [], tags: p.tags || [], gallery: p.gallery || [], description: p.description || '', home: false, cat: guessCat(c.name, p.tags, cats) }); });
      (D.crafts || []).forEach(c => { if (out.some(x => x.id === c.id)) return; const { wish, seats, ...rest } = c; out.push({ ...rest, home: !!wish, published: true, cat: c.cat !== undefined ? c.cat : guessCat(c.name, c.tags, cats) }); });
      return out;
    },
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
        o.id = o.id || `s${i}`;
        if (o.items) o.items = o.items.map(it => it.type ? { ...it, type: 'work' } : it);   // 舊的 course／craft 類型一律視為作品
        return o;
      });
      D.hero = (D.hero || []).map(h => ({ icon: 'arrow', ...h }));
      D.crafts = (D.crafts || []).map(c => ({ tags: [], images: [], ...c }));
      if (!Array.isArray(D.works)) D.works = M.toWorks(D);
      D.works = D.works.map(w => ({ tags: [], images: [], gallery: [], published: true, cat: '', ...w }));
      D.photos = (D.photos || []).map(p => Array.isArray(p) ? { image: p[0], tags: p.slice(1) } : p);
      D.settings = { capacity: 10, teachers: [], ...(D.settings || {}) };
      return D;
    }
  };
})();
