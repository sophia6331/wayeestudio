/* 首頁 */
(() => {
  const { D, $, $$, esc, pad, WEEK } = window.WAYEE, W = window.WAYEE;

  const ICONS = { arrow: '<path d="M7 17 17 7M9 7h8v8"/>', calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>', heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>', star: '<path d="m12 3 2.7 5.7 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3 1.2-6.2L3 9.5l6.3-.8z"/>', sparkle: '<path d="M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3"/>' };
  const icon = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k] || ICONS.arrow}</svg>`;
  $('#slides').innerHTML = D.hero.map((s, i) => {
    const out = /^https?:/.test(s.link);
    return `<div class="slide${i ? '' : ' on'}"><img ${i ? 'data-' : 'fetchpriority="high" '}src="${esc(s.image)}" alt=""><div class="copy"><h1>${esc(s.title)}</h1><p>${esc(s.subtitle)}</p><a class="cta" href="${esc(s.link)}"${out ? ' target="_blank" rel="noopener"' : ''}>${esc(s.cta)}<i>${icon(s.icon)}</i></a></div></div>`;
  }).join('');
  $('#heroTabs').innerHTML = D.hero.map((s, i) => `<button type="button" aria-current="${!i}">${esc(s.tab)}</button>`).join('');

  /* 手作項目 tag 的顏色：依名稱固定對應，同一個項目在全站都是同一色 */
  const tagHTML = tags => tags && tags.length ? `<span class="tags-on-img">${tags.map(t => `<span class="tag c${[...t].reduce((n, ch) => n + ch.charCodeAt(0), 0) % 4}">${esc(t)}</span>`).join('')}</span>` : '';
  const card = (c, tag, attr = '') => `<li><${tag} class="card" ${attr}><img src="${esc(c.image)}" alt="${esc(c.name)}"${c.pos ? ` style="object-position:${esc(c.pos)}"` : ''} loading="lazy">${c.pending ? '<span class="pending-mask">待更換</span>' : ''}<span class="label">${tagHTML(c.tags)}<b>${esc(c.name)}</b>${c.note ? `<span>${esc(c.note)}</span>` : ''}</span></${tag}></li>`;
  $('#coreGrid').innerHTML = D.core.map(c => card({ ...c, pending: false }, 'div')).join('');
  $('#wishGrid').innerHTML = D.works.filter(c => c.home && c.published !== false).map(c => card({ ...c, image: (c.images || [])[0] || '' }, 'a', `href="course.html?id=${encodeURIComponent(c.id)}"`)).join('');
  /* 關於微雨：{{ }} → 粗體強調色；空行分段 */
  $('#aboutTitle').textContent = D.about.title;
  $('#aboutText').innerHTML = D.about.text.split(/\n\s*\n/).map(p => `<p>${esc(p).replace(/\{\{(.+?)\}\}/g, '<strong class="hl">$1</strong>')}</p>`).join('');
  $('#aboutImg').src = D.about.image; $('#contactImg').src = D.contact.image;
  $('#services').innerHTML = D.contact.items.map(t => `<li>${esc(t)}</li>`).join('');

  /* 主視覺輪播：每 2.5 秒淡出淡入 */
  let cur = 0, timer;
  const slides = $$('.slide'), tabs = $$('#heroTabs button');
  /* 第一張載完才載其他張，避免開頭同時下載好幾張大圖拖慢首屏 */
  const loadSlide = s => { const im = s.querySelector('img[data-src]'); if (im) { im.src = im.dataset.src; im.removeAttribute('data-src'); } };
  const first = slides[0] && slides[0].querySelector('img'), loadRest = () => slides.forEach(loadSlide);
  if (first) { if (first.complete) loadRest(); else { first.addEventListener('load', loadRest, { once: true }); first.addEventListener('error', loadRest, { once: true }); } }
  const show = i => { loadSlide(slides[i]); cur = i; slides.forEach((s, n) => s.classList.toggle('on', n === i)); tabs.forEach((t, n) => t.setAttribute('aria-current', n === i)); };
  const play = () => { clearInterval(timer); if (slides.length > 1) timer = setInterval(() => show((cur + 1) % slides.length), 2500); };
  tabs.forEach((t, i) => t.onclick = () => { show(i); play(); });
  play();

  /* 月曆：最早 2026/11；29~31 號開站時顯示下個月 */
  const now = new Date(), today = W.todayKey, sessions = W.sessions;
  const FIRST = 2026 * 12 + 10;
  const startMonth = d => Math.max(FIRST, d.getFullYear() * 12 + d.getMonth() + (d.getDate() >= 29 ? 1 : 0));
  const last = Math.max(startMonth(now), ...sessions.map(s => +s.date.slice(0, 4) * 12 + +s.date.slice(5, 7) - 1));
  let month = startMonth(now);
  const eventHTML = s => {
    if (!s.course) return `<div class="event market${s.past ? ' past' : ''}">市集擺攤</div>`;
    const time = s.time ? `<time>${W.timeText(s)}</time>` : '';
    return `<button type="button" class="event${s.hot ? ' hot' : ''}${s.past ? ' past' : ''}${s.full ? ' full' : ''}" data-session="${s.n}"${s.past ? ' aria-disabled="true"' : ''}>${time}<span>${esc(s.course.name)}</span>${s.full ? '<em class="full-tag">額滿</em><span class="sr">（已額滿）</span>' : ''}</button>`;
  };
  function draw() {
    const y = Math.floor(month / 12), m = month % 12, lead = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
    $('#monthLabel').textContent = `${y} 年 ${m + 1} 月`;
    $('#prev').disabled = month <= FIRST; $('#next').disabled = month >= last;
    let cells = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map(d => `<div class="dow">${d}</div>`).join('') + '<div class="day"></div>'.repeat(lead), list = '';
    for (let d = 1; d <= days; d++) {
      const key = `${y}-${pad(m + 1)}-${pad(d)}`, ev = sessions.filter(s => s.date === key).sort((a, b) => a.time.localeCompare(b.time));
      cells += `<div class="day${key === today ? ' today' : ''}"><span class="num">${d}</span>${ev.map(eventHTML).join('')}</div>`;
      if (ev.length) list += `<li class="${key < today ? 'past-day' : ''}"><div class="date">${d}<small>週${WEEK[new Date(y, m, d).getDay()]}</small></div><div>${ev.map(eventHTML).join('')}</div></li>`;
    }
    cells += '<div class="day"></div>'.repeat((7 - (lead + days) % 7) % 7);
    const inMonth = sessions.filter(s => s.date.startsWith(`${y}-${pad(m + 1)}`));
    const none = t => `<div class="empty"><p>${t}</p><p><a href="#wish">先逛逛手作作品，看看想做什麼</a></p></div>`;
    $('#calBody').innerHTML = !inMonth.length ? none('這個月的課表還沒公布。')
      : `<div class="grid">${cells}</div>` + (inMonth.some(s => !s.past) ? `<ul class="agenda">${list}</ul>` : `<div class="agenda">${none('這個月的課程都結束了，看看下個月吧。')}</div>`);
  }
  const sw = $('#viewSwitch'), body = $('#calBody');
  /* 網址帶 ?view=cal 就直接用月曆檢視（只有手機版面有分清單／月曆） */
  const asCal = new URLSearchParams(location.search).get('view') === 'cal';
  body.dataset.view = asCal ? 'cal' : 'list'; sw.setAttribute('aria-checked', asCal);
  sw.onclick = () => { const on = sw.getAttribute('aria-checked') !== 'true'; sw.setAttribute('aria-checked', on); body.dataset.view = on ? 'cal' : 'list'; };
  $('#prev').onclick = () => { month--; draw(); };
  $('#next').onclick = () => { month++; draw(); };
  draw();
  /* 網址帶 #calendar：課表畫完後停在本月課程 */
  if (location.hash === '#calendar') requestAnimationFrame(() => $('#calendar').scrollIntoView({ behavior: 'instant' }));
})();
