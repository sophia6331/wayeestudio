/* 作品說明內頁：course.html?id=作品代號（舊的 craft.html 會自動轉址到這裡） */
(() => {
  const { D, $, $$, esc } = window.WAYEE, W = window.WAYEE;
  const q = new URLSearchParams(location.search), id = q.get('id'), c = D.works.find(x => x.id === id), box = $('#course');
  if (!c || c.published === false) {
    box.innerHTML = `<div class="missing"><h1>找不到這個作品</h1><p>作品可能已經下架。回首頁看看其他手作作品吧。</p><a class="btn" href="index.html#wish">看手作作品</a></div>`;
    return;
  }
  /* 場次：有指定這個作品的（固定場次、或整天開放有勾選）就只列這些；
     沒有指定 → 今天起到下個月底、同一個手作項目的時段（固定場次也算，到教室再選這個作品） */
  const pinned = W.bookable.filter(s => s.id === id || (s.course.open && s.course.menu.some(m => m.works.some(w => w.id === id))));
  const now = new Date(), e = new Date(now.getFullYear(), now.getMonth() + 2, 0), endKey = `${e.getFullYear()}-${W.pad(e.getMonth() + 1)}-${W.pad(e.getDate())}`;
  const sameCat = s => c.cat && (s.course.open ? s.course.menu.some(m => m.name === c.cat) : (W.workOf(s.id) || {}).cat === c.cat);
  const fallback = !pinned.length, list = fallback ? W.bookable.filter(s => s.date <= endKey && sameCat(s)) : pinned;
  document.title = `${c.name}｜微雨漫作 Wayee Studio`;
  $('#crumb').textContent = c.name;
  const imgs = (c.images || []).filter(Boolean).slice(0, 5);
  const fact = (k, v) => v ? `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>` : '';
  box.innerHTML = `
    <article class="course">
      <div class="course-top">
        <div class="viewer">
          ${imgs.length ? `<div class="stage"><img id="stageImg" src="${esc(imgs[0])}" alt="${esc(c.name)}（示意照片 1）"></div>` : ''}
          ${imgs.length > 1 ? `<div class="thumbs" role="group" aria-label="切換照片">${imgs.map((src, i) => `<button type="button" aria-current="${!i}" aria-label="第 ${i + 1} 張照片" data-i="${i}"><img src="${esc(src.replace('w=1200&h=1200', 'w=200&h=200'))}" alt=""></button>`).join('')}</div>` : ''}
        </div>
        <div class="summary">
          <h1>${esc(c.name)}</h1>
          ${(c.tags || []).length ? `<ul class="tags">${c.tags.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
          <dl class="facts grid2">
            ${fact('耗時', c.duration)}${fact('技法', c.technique)}${fact('對象', c.audience)}
            <div class="full"><dt>費用</dt><dd>${esc(W.money(c.fee))}${W.isPrice(c.fee) ? '／人' : ''}</dd></div>
            <div class="full"><dt>日期與時間</dt><dd>${list.length ? `<ul class="dates">${list.map(s => `<li>${W.whenText(s)}${W.fullText(s)}</li>`).join('')}</ul>${fallback ? `<p class="note">這個作品沒有指定場次，列出的是「${esc(c.cat)}」的開放時段，到教室再選這個作品。</p>` : ''}` : '目前沒有開放的時段'}</dd></div>
          </dl>
          <a class="btn" href="#book">${list.length ? '預約這個作品' : '用 LINE 詢問'}</a>
        </div>
      </div>
      <section class="course-body">
        ${c.description ? `<h2>作品說明</h2><div class="prose">${esc(c.description).split(/\n{2,}/).map(t => `<p>${t.replace(/\n/g, '<br>')}</p>`).join('')}</div>` : ''}
        ${(c.gallery || []).filter(Boolean).length ? `<ul class="more-photos">${c.gallery.filter(Boolean).map(src => `<li><img src="${esc(src)}" alt="${esc(c.name)}（示意照片）" loading="lazy"></li>`).join('')}</ul>` : ''}
      </section>
      <section class="book-block" id="book">
        <div class="book-card">${list.length ? W.formHTML('pageForm', '預約課程') : `<h2>預約課程</h2><p class="center">目前還沒有開放這個作品的時段。用 LINE 告訴我們想來的日期，我們幫你安排。</p><button class="btn wide" data-link="line">用 LINE 詢問</button>`}</div>
      </section>
    </article>`;
  $$('a[data-link]', box).forEach(a => { if (D.links[a.dataset.link]) a.href = D.links[a.dataset.link]; });
  if (list.length) W.mountForm($('#pageForm'), list, q.get('s'), id, fallback ? { work: c, label: s => `${W.shortWhen(s)}｜${s.course.open ? '整天開放，自由選作品' : `同時段開課：${s.course.name}`}` } : {});

  const stage = $('#stageImg');
  $$('.thumbs button').forEach(b => b.onclick = () => {
    const i = +b.dataset.i; stage.src = imgs[i]; stage.alt = `${c.name}（示意照片 ${i + 1}）`;
    $$('.thumbs button').forEach(x => x.setAttribute('aria-current', x === b));
  });
})();
