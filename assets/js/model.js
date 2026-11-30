/* 前台與後台共用的資料整理：把 content.js（或 Google Sheet 回傳）整理成同一種格式 */
(() => {
  const KEYS = ['hero', 'courses', 'schedule', 'crafts', 'photos', 'tagGroups', 'settings'];
  const uid = p => `${p}${Math.random().toString(36).slice(2, 8)}`;
  const M = window.WAYEE_MODEL = {
    KEYS, uid,
    /* 後台儲存過的集合，會蓋掉 content.js 裡的範例；沒存過的集合沿用範例 */
    merge(D, remote) {
      if (remote) KEYS.forEach(k => { if (remote[k] !== undefined && remote[k] !== null) D[k] = remote[k]; });
      return M.normalize(D);
    },
    normalize(D) {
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
