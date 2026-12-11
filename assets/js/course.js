/* 主題課程介紹內頁：course.html?id=課程代號&s=場次 */
(() => {
  const { D, $, $$, esc } = window.WAYEE, W = window.WAYEE;
  const q = new URLSearchParams(location.search), id = q.get('id'), c = D.courses[id], box = $('#course');
  if (!c || !c.page || c.published === false) {
    box.innerHTML = `<div class="missing"><h1>找不到這堂課</h1><p>課程可能已經下架。到本月課程看看其他場次吧。</p><a class="btn" href="index.html#calendar">看本月課程</a></div>`;
    return;
  }
  /* 場次＝這堂課自己的場次，加上有勾選這個作品的「整天開放」場次 */
  const p = c.page, list = W.bookable.filter(s => s.id === id || (s.course.open && s.course.menu.some(m => m.works.some(w => w.id === id))));
  document.title = `${c.name}｜微雨漫作 Wayee Studio`;
  $('#crumb').textContent = c.name;
  const imgs = p.images.slice(0, 5);
  box.innerHTML = `
    <article class="course">
      <div class="course-top">
        <div class="viewer">
          <div class="stage"><img id="stageImg" src="${esc(imgs[0])}" alt="${esc(c.name)}（示意照片 1）"></div>
          ${imgs.length > 1 ? `<div class="thumbs" role="group" aria-label="切換照片">${imgs.map((src, i) => `<button type="button" aria-current="${!i}" aria-label="第 ${i + 1} 張照片" data-i="${i}"><img src="${esc(src.replace('w=1200&h=1200', 'w=200&h=200'))}" alt=""></button>`).join('')}</div>` : ''}
        </div>
        <div class="summary">
          <h1>${esc(c.name)}</h1>
          <ul class="tags">${p.tags.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
          <dl class="facts">
            <div><dt>費用</dt><dd>${esc(W.money(c.fee))}${W.isPrice(c.fee) ? '／人' : ''}</dd></div>
            <div><dt>日期與時間</dt><dd>${list.length ? `<ul class="dates">${list.map(s => `<li>${W.whenText(s)}${W.fullText(s)}</li>`).join('')}</ul>` : '目前沒有開放的場次'}</dd></div>
            <div><dt>地點</dt><dd>${esc(p.place.name)}<br><a data-link="map" target="_blank" rel="noopener">${esc(p.place.address)}</a></dd></div>
          </dl>
          <a class="btn" href="#book">${list.length ? '預約這堂課' : '用 LINE 詢問'}</a>
        </div>
      </div>
      <section class="course-body">
        <h2>課程說明</h2>
        <div class="prose">${esc(p.description).split(/\n{2,}/).map(t => `<p>${t.replace(/\n/g, '<br>')}</p>`).join('')}</div>
        ${p.gallery?.length ? `<ul class="more-photos">${p.gallery.map((src, i) => `<li><img src="${esc(src)}" alt="${esc(c.name)}（示意照片）" loading="lazy"></li>`).join('')}</ul>` : ''}
      </section>
      <section class="book-block" id="book">
        <div class="book-card">${list.length ? W.formHTML('pageForm', '預約課程') : `<h2>預約課程</h2><p class="center">這堂課目前沒有開放的場次，想上課請 LINE 告訴我們。</p><button class="btn wide" data-link="line">用 LINE 詢問</button>`}</div>
      </section>
    </article>`;
  $$('a[data-link]', box).forEach(a => { if (D.links[a.dataset.link]) a.href = D.links[a.dataset.link]; });
  if (list.length) W.mountForm($('#pageForm'), list, q.get('s'), id);

  const stage = $('#stageImg');
  $$('.thumbs button').forEach(b => b.onclick = () => {
    const i = +b.dataset.i; stage.src = imgs[i]; stage.alt = `${c.name}（示意照片 ${i + 1}）`;
    $$('.thumbs button').forEach(x => x.setAttribute('aria-current', x === b));
  });
})();
