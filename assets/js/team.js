/* 認識我們：手作老師介紹。資料在 data/content.js 的 team（照片放 public/images/認識我們/） */
(() => {
  const { D, $, esc } = window.WAYEE;

  /* 名牌旁的小塗鴉：毛線球／調色盤／黏土愛心 */
  const DOODLE = {
    yarn: '<svg viewBox="0 0 48 48"><circle cx="22" cy="25" r="14" class="f1"/><path d="M10 21Q22 13 34 21M9 28Q22 20 35 28M13 35Q22 28 31 35M17 12Q15 25 20 38"/><path d="M34 35Q42 41 44 31Q46 23 40 19" fill="none"/></svg>',
    palette: '<svg viewBox="0 0 48 48"><path d="M24 6C12 6 5 15 5 25c0 9 7 15 15 15 4 0 4-4 2-6-2-3 0-6 4-6h6c6 0 11-4 11-10C43 11 35 6 24 6Z" class="f2"/><circle cx="15" cy="21" r="2.6" class="d1"/><circle cx="22" cy="14" r="2.6" class="d2"/><circle cx="31" cy="15" r="2.6" class="d3"/><circle cx="36" cy="23" r="2.6" class="d4"/></svg>',
    clay: '<svg viewBox="0 0 48 48"><path d="M24 41C8 30 6 19 13 14c5-4 10-1 11 3 1-4 6-7 11-3 7 5 5 16-11 27Z" class="f3"/><path d="M17 22q3-2 6 0M26 26q3-2 6 0" fill="none"/></svg>'
  };
  const IG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5.2"/><circle cx="12" cy="12" r="4.1"/><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none"/></svg>';
  const BRUSH = '<svg class="brush" viewBox="0 0 240 60" preserveAspectRatio="none" aria-hidden="true"><path d="M8 18C14 8 60 12 120 9c50-2 94-3 112 4 6 3 4 9 1 15 5 6 3 16-5 20-38 6-88 2-128 5-40 3-72 1-86-3-8-4-4-12-7-18-3-6-2-10 1-14Z" fill="currentColor"/></svg>';

  /* 電腦版：滑鼠移上去顯示 QR code 與帳號；手機沒有 hover，直接點圖示開 IG（見 team.css） */
  const igHTML = ig => ig ? `<span class="t-ig-wrap"><a class="t-ig" href="${esc(ig.url)}" target="_blank" rel="noopener" aria-label="Instagram @${esc(ig.handle)}（另開視窗）">${IG}</a><span class="ig-pop" aria-hidden="true"><img src="${esc(ig.qr)}" alt="" width="132" height="132"><b>@${esc(ig.handle)}</b></span></span>` : '';

  /* 段落：先跳脫字元，再把 **文字** 換成粗體 */
  const para = t => `<p>${esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')}</p>`;

  $('#teamGrid').innerHTML = (D.team || []).map(t => `
    <li class="t-card" data-id="${esc(t.id)}">
      <div class="t-side">
        <div class="t-photo"><img src="${esc(t.photo)}" alt="${esc(t.name)} 老師"${t.pos ? ` style="object-position:${esc(t.pos)}"` : ''} loading="lazy"></div>
        <h2 class="t-name">${BRUSH}<span>${esc(t.name)}</span><i class="doodle">${DOODLE[t.doodle] || ''}</i></h2>
      </div>
      <div class="t-body">
        <p class="t-skill">${esc(t.skill)}</p>
        <p class="t-div" aria-hidden="true">♥</p>
        <div class="t-text">${t.paras.map(para).join('')}</div>
        <div class="t-ig-slot">${igHTML(t.ig)}</div>
      </div>
    </li>`).join('');
})();
