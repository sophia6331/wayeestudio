/* 網站內容（預覽用）。下一階段改由 Google Sheet 提供，欄位名稱沿用。
   照片暫用 Unsplash 免費授權照片（示意），換成工作室實拍照片時改網址即可。
   標示「示範」的內容是假資料，請勿直接上線。 */
(() => {
const U = (id, w = 900, h) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&q=80&w=${w}${h ? '&h=' + h : ''}`;
const P = {
  crochet: '1648005539099-709d5be525fb', granny: '1728393287642-13bee7126ae8', yarns: '1626779723011-be3a3cf85d50',
  whiteTexture: '1538994426593-a1fc62edcbb4', colorTexture: '1768797054386-436ae26a221f', carving: '1561387543-fdfaf21e4194',
  clayFigure: '1650767555910-22b5d6dd37f2', clayCats: '1695747002599-14e31fb5f78d', feltFriends: '1773499129497-ba52194cad4c',
  feltSheep: '1765740509362-3aed021ef390', dotStone: '1767328163205-6b1d0a900be4', pipeFlowers: '1786743628223-09f188f5e868',
  pipeSunflower: '1775784517789-73cd9a881caa', workshop: '1544928147-79a2dbc1f389', paintClass: '1757085242652-f8cd4d3de889',
  knitting: '1780564080641-e5869749c72e', family: '1766932901295-d4185660341b', hands: '1506806732259-39c2d0268443',
  group: '1560831340-b9679dc9e9f0', paintBowl: '1673339065013-f8411fb93848', pots: '1772449890989-9ce26db7df73',
  paper: '1761864293839-95dcd7d2a6b3', supplies: '1771440047710-0cecac3c9df2'
};
const where = { name: '微雨漫作工作室', address: '238新北市樹林區大有路126號' };

window.WAYEE_DATA = {
            // 色系：morandi（莫蘭迪）或 pastel（粉嫩）
  links: {
    shop: 'https://myship.7-11.com.tw/general/detail/GM2409183546594',
    map: 'https://maps.app.goo.gl/aTvH35vUoVoJKRgVA',
    line: 'http://lin.ee/WptMq2aS',
    fb: 'https://www.facebook.com/p/%E5%BE%AE%E9%9B%A8%E6%BC%AB%E4%BD%9C-Wayee-Studio%E4%B8%89%E5%B3%BD%E5%8C%97%E5%A4%A7-61594167911598/',
    ig: 'https://www.instagram.com/p/DdZESYbzgOw/'
  },
  studio: where,
  hero: [
    { image: U(P.workshop, 1800), tab: '鉤針編織', title: '動手玩，\n把快樂鉤起來', subtitle: '樹林的手作教室，大人小孩都能做出自己的小作品。', cta: '看本月課程', link: '#calendar' },
    { image: U(P.knitting, 1800), tab: '曼陀羅點點畫', title: '一點一點，\n點出好心情', subtitle: '不用會畫畫，跟著節奏點下去就很療癒。', cta: '看手作項目', link: '#core' },
    { image: U(P.paintClass, 1800), tab: '揪團開課', title: '想做什麼，\n許願給我們', subtitle: '找朋友一起揪團，我們幫你開一堂專屬的課。', cta: '去許願', link: '#wish' }
  ],
  /* 核心手作課程：image 放在 public/images/首頁_核心手作課程/（檔名＝項目名稱）；pos 可調整照片裁切的位置 */
  core: [
    { name: '鉤針編織', image: 'public/images/首頁_核心手作課程/鉤針編織.webp' }, { name: '肌理畫', image: 'public/images/首頁_核心手作課程/肌理畫.webp' },
    { name: '黏土手作', image: 'public/images/首頁_核心手作課程/黏土手作.webp', pos: '50% 60%' }, { name: '羊毛氈', image: 'public/images/首頁_核心手作課程/羊毛氈.webp' },
    { name: '曼陀羅點點畫', image: 'public/images/首頁_核心手作課程/曼陀羅點點畫.webp' }, { name: '石膏彩繪', image: 'public/images/首頁_核心手作課程/石膏彩繪.webp' },
    { name: '扭扭棒', image: 'public/images/首頁_核心手作課程/扭扭棒.webp', pos: '50% 40%' }
  ],

  /* 課程（月曆用）。費用皆為示範。有 page 欄位 = 有「主題課程介紹內頁」 */
  courses: {
    mat: { name: '貓掌手編織墊', fee: 800 }, bell: { name: '聖誕扭扭棒風鈴', fee: 650 },
    one: { name: '一對一鉤針編織', fee: 900 }, bag: { name: '羊毛氈手作包', fee: 1200 },
    doll: { name: '皮克敏娃娃編織', fee: 850 }, tray: { name: '石膏盤手作', fee: 600 },
    glove: { name: '聖誕手套編織', fee: 850 }, wreath: { name: '聖誕花圈扭扭棒', fee: 700 },
    art: { name: '自我探索藝術', fee: 1000 },
    texture: { name: '聖誕節奶油肌理畫', fee: 980, page: {
      images: [U(P.colorTexture, 1200, 1200), U(P.whiteTexture, 1200, 1200), U(P.paintClass, 1200, 1200), U(P.hands, 1200, 1200), U(P.supplies, 1200, 1200)],
      tags: ['肌理畫', '聖誕限定', '新手友善', '成人'],
      place: where,
      description: '用刮刀把像奶油一樣的肌理膏抹上畫布，堆出聖誕樹、雪花和禮物盒的立體紋理。不需要繪畫基礎，老師會先示範調色和抹刀手法，再一步步帶你完成一幅 20×20 公分的掛畫。\n\n材料、工具和圍裙都由教室準備，作品當天可帶回家（需放置一天待乾）。（示範文案）',
      gallery: [U(P.paintBowl, 900, 700), U(P.paper, 900, 700), U(P.whiteTexture, 900, 700)]
    } },
    lamp: { name: '聖誕捏捏小夜燈', fee: 750, page: {
      images: [U(P.clayFigure, 1200, 1200), U(P.clayCats, 1200, 1200), U(P.carving, 1200, 1200), U(P.family, 1200, 1200)],
      tags: ['黏土手作', '聖誕限定', '親子可報'],
      place: where,
      description: '用輕黏土捏出聖誕小屋和小動物，裝上 LED 燈座，就是一盞暖暖的小夜燈。適合親子一起做，小朋友負責造型，大人幫忙細節。\n\n課程約 2 小時，作品當天帶回。（示範文案）',
      gallery: [U(P.workshop, 900, 700), U(P.group, 900, 700)]
    } },
    clay: { name: '聖誕黏土手作（捏捏系列）', fee: 750, page: {
      images: [U(P.clayCats, 1200, 1200), U(P.clayFigure, 1200, 1200), U(P.carving, 1200, 1200)],
      tags: ['黏土手作', '聖誕限定', '新手友善'],
      place: where,
      description: '捏捏系列的聖誕版：圓滾滾的麋鹿、雪人和薑餅人，做成吊飾或擺飾都可以。（示範文案）',
      gallery: [U(P.family, 900, 700)]
    } }
  },

  /* [日期, 時間, 課程代號, 是否主打]；market = 市集擺攤（不開放報名） */
  schedule: [
    ['2026-11-05','09:30','mat'],['2026-11-05','15:00','bell'],['2026-11-06','19:30','one'],['2026-11-07','10:30','bag'],
    ['2026-11-08','10:00','mat'],['2026-11-12','10:00','doll'],['2026-11-12','13:00','tray'],['2026-11-13','19:30','one'],
    ['2026-11-14','','market'],['2026-11-15','','market'],['2026-11-17','','texture'],
    ['2026-11-19','10:00','glove'],['2026-11-19','12:00','texture'],['2026-11-19','14:00','one'],['2026-11-20','19:30','one'],['2026-11-21','','lamp',true],
    ['2026-11-22','10:00','wreath'],['2026-11-22','15:00','mat'],['2026-11-24','10:00','one'],['2026-11-26','','texture'],['2026-11-27','19:30','one'],
    ['2026-11-28','','market'],['2026-11-28','','clay',true],['2026-11-29','','market'],['2026-11-30','','art',true],
    /* 以下 12 月為示範排程 */
    ['2026-12-03','10:00','mat'],['2026-12-05','10:30','lamp',true],['2026-12-11','19:30','one'],['2026-12-12','14:00','clay',true],
    ['2026-12-13','14:00','texture'],['2026-12-17','10:00','wreath'],['2026-12-19','13:30','texture'],['2026-12-26','10:30','bag']
  ],

  /* 其他手作課程（首頁「許願課程」顯示所有 wish:true 的項目）。內容皆為示範 */
  crafts: [
    { id: 'xmas-pipe-bell', wish: true, name: '聖誕樹鈴鐺掛飾', note: '幼兒園新手也能扭得很棒', tags: ['扭扭棒'], pending: true,
      images: [U(P.pipeFlowers, 900, 1200)],
      description: '用扭扭棒扭出一棵小聖誕樹，掛上鈴鐺，幼兒園小朋友也能自己完成。（示範文案）', duration: '約 1.5 小時', technique: '扭扭棒纏繞、塑形', audience: '4 歲以上，親子可同行', seats: '2～8 人成團', fee: 'NT$ 450／人' },
    { id: 'xmas-night-light', wish: true, name: '聖誕節小夜燈', note: '用你的手繪溫暖夜晚', tags: ['曼陀羅點點畫'], pending: true,
      images: [U(P.dotStone, 900, 1200)],
      description: '用點點筆在燈罩上畫出曼陀羅圖案，點亮後是一盞溫暖的聖誕小夜燈。（示範文案）', duration: '約 2 小時', technique: '點點畫、配色', audience: '8 歲以上', seats: '2～8 人成團', fee: 'NT$ 780／人' },
    { id: 'tangyuan-ball', wish: true, name: '動物湯圓吊飾球', note: '冬至搓黏土湯圓 再做成Q版吊飾', tags: ['黏土'], pos: '40% 50%',
      images: ['public/images/首頁_許願課程/動物湯圓吊飾球.webp'],
      description: '冬至來搓黏土湯圓，把小動物藏進圓滾滾的球裡，做成可愛的Q版吊飾。（示範文案）', duration: '約 2 小時', technique: '黏土搓揉、捏塑', audience: '6 歲以上', seats: '2～8 人成團', fee: 'NT$ 650／人' },
    { id: 'xmas-stocking', wish: true, name: '聖誕襪掛飾', note: '可當筆筒又能掛在聖誕樹上唷!', tags: ['黏土'], pos: '50% 55%',
      images: ['public/images/首頁_許願課程/聖誕襪掛飾.webp'],
      description: '用黏土捏一隻聖誕襪，放得進筆也掛得上聖誕樹，裡面還坐著一位小聖誕老公公。（示範文案）', duration: '約 2.5 小時', technique: '黏土塑形、上色', audience: '8 歲以上', seats: '2～8 人成團', fee: 'NT$ 750／人' },
    { id: 'crochet-bag', wish: true, name: '編織包包', note: '把愛也包進去 成了最溫暖的禮物', tags: ['鉤針編織'], pending: true,
      images: [U(P.crochet, 900, 1200)],
      description: '從起針開始，一針一針鉤出一只小包包，送給重要的人，或留給自己。（示範文案）', duration: '約 3 小時', technique: '鎖針、短針、收邊', audience: '12 歲以上，零基礎可', seats: '2～6 人成團', fee: 'NT$ 980／人' },
    { id: 'plaster-plate', wish: true, name: '石膏擺設彩繪盤', note: '從選型、灌模到彩繪 完全手作', tags: ['石膏彩繪'],
      images: ['public/images/首頁_許願課程/石膏擺設彩繪盤.webp'],
      description: '從挑選模具、灌石膏到上色，完整做出一只擺放小物的彩繪盤。（示範文案）', duration: '約 2.5 小時', technique: '灌模、彩繪', audience: '8 歲以上', seats: '2～8 人成團', fee: 'NT$ 680／人' }
  ],


  /* 照片牆標籤與照片（後台可管理） */
  tagGroups: [
    { name: '手作項目', tags: ['鉤針編織', '肌理畫', '黏土手作', '羊毛氈', '曼陀羅點點畫', '石膏彩繪', '扭扭棒'] },
    { name: '心情', tags: ['療癒', '開心', '專注', '送禮', '節慶'] }
  ],
  photos: [
    [P.crochet, '鉤針編織', '療癒'], [P.pipeSunflower, '扭扭棒', '送禮'], [P.colorTexture, '肌理畫', '專注'],
    [P.feltSheep, '羊毛氈', '節慶'], [P.clayCats, '黏土手作', '開心'], [P.dotStone, '曼陀羅點點畫', '療癒'],
    [P.granny, '鉤針編織', '專注'], [P.paintBowl, '石膏彩繪', '專注'], [P.pipeFlowers, '扭扭棒', '節慶'],
    [P.feltFriends, '羊毛氈', '開心'], [P.whiteTexture, '肌理畫', '療癒'], [P.clayFigure, '黏土手作', '療癒'],
    [P.yarns, '鉤針編織', '開心'], [P.workshop, '扭扭棒', '開心'], [P.carving, '黏土手作', '專注'],
    [P.knitting, '鉤針編織', '療癒'], [P.pots, '石膏彩繪', '送禮'], [P.paintClass, '肌理畫', '開心'],
    [P.family, '黏土手作', '開心'], [P.hands, '肌理畫', '專注'], [P.supplies, '石膏彩繪', '專注'],
    [P.group, '羊毛氈', '節慶'], [P.paper, '曼陀羅點點畫', '專注']
  ].map(([id, craft, mood]) => ({ image: U(id, 700, 875), tags: [craft, mood] })),

  /* 關於微雨：{{ }} 包起來的字會變成粗體＋強調色；空一行＝新段落 */
  about: { title: '微雨漫作 Wayee Studio', image: 'public/images/首頁_關於微雨/about.webp', text: '讓手作成為生活裡的白噪音。\n\n{{「微雨」}} 如同大自然的白噪音，細細的雨聲，讓日常的喧囂漸漸沉靜。\n\n{{「漫作」}} 代表自在而緩慢的創作，不急著完成，也不必追求完美，享受每一個創作的當下。\n\n微雨漫作是一個結合多元手作與自我藝術探索的空間，透過黏土、石膏、編織、羊毛氈、奶油肌理畫、曼陀羅點點畫等不同的創作媒材，感受指尖的溫度與藝術帶來的美好。\n\n我們相信，手作不只是完成一件作品，更是一種與自己相處的方式。在創作的過程中放慢腳步、感受內在情緒，也慢慢探索與認識自己。\n\n希望微雨漫作能成為生活中的一處小小角落，讓每個來到這裡的人，都能暫時放下忙碌，自在創作，找回屬於自己的生活節奏。\n\n讓創作安放日常，讓心情自在呼吸。' },
  contact: { image: 'public/images/首頁_聊聊合作/co-up.webp', items: ['員工療育手作課程', '派對手作活動', '樂齡手作活動', '節慶主題工作坊', '小班課程規劃', '一對一私教', '場地租用'] },
  /* 認識我們（team.html）：paras 每個項目一段，用 **文字** 表示粗體；照片放 public/images/認識我們/；ig 沒有就不顯示圖示；doodle 可選 yarn／palette／clay */
  team: [
    { id: 'weina', name: 'Weina', skill: '編織．羊毛氈手作', doodle: 'yarn', photo: 'public/images/認識我們/Weina.jpg', pos: '50% 22%',
      ig: { handle: 'w2.crochet', url: 'https://www.instagram.com/w2.crochet/', qr: 'public/images/認識我們/qr-w2.crochet.webp?v=2' },
      paras: ['平常很喜歡 **編織** 和 **羊毛氈**，也愛研究各種不同的手作。每次做起來就容易忘記時間，總想著再做一點，因為真的很期待作品完成的樣子！', '腦袋總是不停地運轉，想著還有哪些有趣的手作可以嘗試。', '成立手作工作室後，更期待把自己喜歡的事分享給大家，一起動手做，**享受作品從無到有的驚喜與成就感**。', '不會手作也沒關係，我們一起慢慢來，享受過程、做得開心就好！'] },
    { id: 'amy', name: 'Amy', skill: '繪畫．曼陀羅．肌理畫', doodle: 'palette', photo: 'public/images/認識我們/Amy.jpg', pos: '50% 22%',
      ig: { handle: 'meeholdspace', url: 'https://www.instagram.com/meeholdspace/', qr: 'public/images/認識我們/qr-meeholdspace.webp?v=2' },
      paras: ['本業是 **麻醉專科護理師**，因為喜歡畫畫，發現自己能在創作的過程中獲得放鬆與療癒，因此開始投入藝術創作與藝術自我探索。', '希望透過不同的媒材與創作方式，讓更多人感受到藝術的美好。', '**覺得自己不會畫畫也沒關係！**在這裡沒有標準答案，會幫助你慢慢尋找屬於自己的快樂與自在'] },
    { id: 'sophia', name: 'Sophia', skill: '跨領域黏土手作', doodle: 'clay', photo: 'public/images/認識我們/Sophia.webp', pos: '50% 20%',
      ig: { handle: 'Yola_Clay', url: 'https://www.instagram.com/Yola_Clay/', qr: 'public/images/認識我們/qr-Yola_Clay.webp?v=2' },
      paras: ['一位陪女兒練習黏土太入戲，也走火入魔到自己當老師的媽媽。', '在金融業工作14年，所以喜歡**把AI、科學、財商和商業捏進課堂**，跳脫傳統的單純捏塑。更擅長將各種包裝耗材，透過黏土與創意**賦予新生命**，像是藥罐變聖誕襪，紅包袋做擺飾...', '現在，就來跟我和女兒 Yola 小小老師玩黏土吧！'] }
  ]
};
})();
