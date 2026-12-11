/* 其他手作課程內頁：craft.html?id=項目代號 */
(() => {
  const { D, $, $$, esc } = window.WAYEE, W = window.WAYEE;
  const c = D.crafts.find(x => x.id === new URLSearchParams(location.search).get('id')), box = $('#craft');
  if (!c) {
    box.innerHTML = `<div class="missing"><h1>找不到這個手作課程</h1><p>回到首頁看看其他許願課程吧。</p><a class="btn" href="index.html#wish">看許願課程</a></div>`;
    return;
  }
  document.title = `${c.name}｜微雨漫作 Wayee Studio`;
  $('#crumb').textContent = c.name;
  const n = c.images.length;
  /* 有勾選這個作品的「整天開放」場次：有就顯示日期時間與預約表單，沒有維持 LINE 揪團 */
  const list = W.bookable.filter(s => s.course.open && s.course.menu.some(m => m.works.some(w => w.id === c.id)));
  /* 已排定場次 1 人就開課；沒排場次沿用後台填的名額（例：2～8 人成團） */
  const max = (String(c.seats || '').match(/(\d+)\s*人/) || [])[1];
  const seats = !list.length ? c.seats : max > 1 ? `1～${max} 人，1 人即可開課` : '1 人即可開課';
  box.innerHTML = `
    <article class="craft">
      <div class="carousel" aria-roledescription="carousel" aria-label="${esc(c.name)}照片">
        <div class="track" id="track" tabindex="0">${c.images.map((src, i) => `<img src="${esc(src)}" alt="${esc(c.name)}（示意照片 ${i + 1}／${n}）"${i ? ' loading="lazy"' : ''}>`).join('')}</div>
        ${c.pending ? '<span class="pending-mask">待更換</span>' : ''}
        ${n > 1 ? `<button class="arrow prev" type="button" aria-label="上一張">‹</button><button class="arrow next" type="button" aria-label="下一張">›</button>
        <div class="dots">${c.images.map((_, i) => `<button type="button" aria-label="第 ${i + 1} 張" aria-current="${!i}"></button>`).join('')}</div>` : ''}
      </div>
      <div class="craft-info">
        <h1>${esc(c.name)}</h1>
        <div class="lede">${esc(c.description).split(/\n{2,}/).map(t => `<p>${t.replace(/\n/g, '<br>')}</p>`).join('')}</div>
        <dl class="facts grid2">
          <div><dt>耗時</dt><dd>${esc(c.duration)}</dd></div>
          <div><dt>技法</dt><dd>${esc(c.technique)}</dd></div>
          <div><dt>對象</dt><dd>${esc(c.audience)}</dd></div>
          <div><dt>名額</dt><dd>${esc(seats)}</dd></div>
          <div class="full"><dt>費用</dt><dd>${esc(c.fee)}</dd></div>
          ${list.length ? `<div class="full"><dt>日期與時間</dt><dd><ul class="dates">${list.map(s => `<li>${W.whenText(s)}${W.fullText(s)}</li>`).join('')}</ul></dd></div>` : ''}
        </dl>
        ${list.length ? `<a class="btn" href="#book">預約這堂課</a>
        <p class="note">想約其他日期？<button type="button" class="text-link" data-link="line">用 LINE 告訴我們</button></p>` : `<button class="btn line-btn" data-link="line">${W.icon('line', '')}LINE 帳號預約</button>
        <p class="note">揪滿成團人數就開課，LINE 告訴我們想上的日期和人數。</p>`}
      </div>
    </article>
    ${list.length ? `<section class="book-block" id="book"><div class="book-card">${W.formHTML('pageForm', '預約課程')}</div></section>` : ''}`;
  if (list.length) W.mountForm($('#pageForm'), list, null, c.id);
  if (n < 2) return;
  const track = $('#track'), dots = $$('.dots button');
  const go = i => track.scrollTo({ left: track.clientWidth * Math.max(0, Math.min(n - 1, i)), behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  const at = () => Math.round(track.scrollLeft / track.clientWidth);
  track.addEventListener('scroll', () => dots.forEach((d, i) => d.setAttribute('aria-current', i === at())), { passive: true });
  dots.forEach((d, i) => d.onclick = () => go(i));
  $('.arrow.prev').onclick = () => go(at() - 1);
  $('.arrow.next').onclick = () => go(at() + 1);
  track.onkeydown = e => { if (e.key === 'ArrowLeft') go(at() - 1); if (e.key === 'ArrowRight') go(at() + 1); };
})();
