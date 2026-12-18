/* 完整照片牆：兩排標籤篩選、往下捲動自動載入 */
(() => {
  const { D, $, $$, esc } = window.WAYEE, W = window.WAYEE;
  const picked = D.tagGroups.map(() => '');
  $('#filters').innerHTML = `<div class="wrap">${D.tagGroups.map((g, gi) => `
    <div class="tag-row" role="group" aria-label="${esc(g.name)}"><span class="row-name">${esc(g.name)}</span>
      <div class="chips"><button type="button" data-g="${gi}" data-t="" aria-pressed="true">全部</button>${g.tags.map(t => `<button type="button" data-g="${gi}" data-t="${esc(t)}" aria-pressed="false">${esc(t)}</button>`).join('')}</div>
    </div>`).join('')}</div>`;
  $('.float-line').innerHTML = W.icon('line', 'LINE');

  const wall = $('#wall'), STEP = 12;
  let list = [], shown = 0;
  const more = () => {
    const next = list.slice(shown, shown + STEP);
    wall.insertAdjacentHTML('beforeend', next.map((p, i) => `<li><button type="button" data-photo="${D.photos.indexOf(p)}"><img src="${esc(p.image)}" alt="${esc(p.tags.join('、'))}（示意照片）" loading="lazy"></button></li>`).join(''));
    shown += next.length;
    $('#more').textContent = shown < list.length ? '' : list.length ? '已經看到最後一張了' : '';
  };
  const apply = () => {
    list = D.photos.filter(p => picked.every(t => !t || p.tags.includes(t)));
    wall.innerHTML = ''; shown = 0; more();
    $('#count').textContent = list.length ? `共 ${list.length} 張` : '';
    if (!list.length) wall.innerHTML = `<li class="none">這個組合還沒有照片，換個標籤看看。</li>`;
  };
  $('#filters').onclick = e => {
    const b = e.target.closest('[data-g]'); if (!b) return;
    picked[b.dataset.g] = b.dataset.t;
    $$(`[data-g="${b.dataset.g}"]`).forEach(x => x.setAttribute('aria-pressed', x === b));
    apply();
  };
  new IntersectionObserver(es => { if (es[0].isIntersecting && shown < list.length) more(); }, { rootMargin: '600px' }).observe($('#more'));
  apply();

  /* 點照片看大圖 */
  const box = $('#photo');
  wall.onclick = e => {
    const b = e.target.closest('[data-photo]'); if (!b) return;
    const p = D.photos[b.dataset.photo];
    $('#photoImg').src = p.image.replace('w=700&h=875', 'w=1200&h=1500'); $('#photoImg').alt = b.querySelector('img').alt;
    $('#photoTags').innerHTML = p.tags.map(t => `<li>${esc(t)}</li>`).join('');
    box.showModal();
  };
})();
