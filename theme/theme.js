/* 兩個色系各自的 logo：
   聖誕版  header 固定用聖誕 logo，footer 用黑色 logo
   常態版  header 平常用白色 logo、捲動變白底後用黑色 logo，footer 用黑色 logo */
window.WAYEE_THEMES = {
  newyear: { logoHeader: 'public/images/logos/newyear_gold.png', logoHeaderSolid: 'public/images/logos/newyear.png', logoFooter: 'public/images/logos/newyear.png' },
  christmas: { logoHeader: 'public/images/logos/christmas.png', logoHeaderSolid: 'public/images/logos/christmas.png', logoFooter: 'public/images/logos/black.png' },
  original: { logoHeader: 'public/images/logos/white.png', logoHeaderSolid: 'public/images/logos/black.png', logoFooter: 'public/images/logos/black.png' }
};
window.WAYEE_THEME = window.WAYEE_THEMES[document.documentElement.dataset.theme] || window.WAYEE_THEMES.original;
