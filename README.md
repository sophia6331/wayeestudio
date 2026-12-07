# 微雨漫作 Wayee Studio 官網

純靜態網站（HTML／CSS／JS，不需要編譯），放 GitHub Pages 即可。後台資料存 Google Sheet，照片存 GitHub。

## 頁面

| 檔案 | 說明 |
|---|---|
| `index.html` | 首頁・**聖誕版**（期間限定） |
| `index_original.html` | 首頁・**常態版**（粉嫩色系）。兩個首頁用同一套程式，只差色系與裝飾 |
| `course.html?id=…` | 主題課程介紹內頁（內含預約表單） |
| `craft.html?id=…` | 其他手作課程內頁 |
| `gallery.html` | 完整照片牆 |
| `team.html` | 認識我們（手作老師介紹，首頁「關於微雨」下方按鈕進入）。老師資料在 `data/content.js` 的 `team`，樣式在 `assets/css/team.css` |
| `admin.html` | 後台（不在前台選單，網址自己記） |

內頁會記得你是從哪個首頁進來的，「回首頁」會回到同一個色系。

## 資料夾

```
index.html / index_original.html / course.html / craft.html / gallery.html / admin.html
assets/
  css/  style.css（版型）  admin.css（後台）
  js/   boot.js（啟動、讀資料） model.js（資料整理，前後台共用） common.js（header/footer/預約表單）
        home.js course.js craft.js gallery.js（各頁）  admin.js（後台）
data/
  content.js   網站範例資料與固定文案（關於微雨、聊聊合作、連結…）
  config.js    後台串接設定（貼 Google Apps Script 網址的地方）
theme/
  theme.css    兩個色系的顏色與聖誕裝飾
  theme.js     兩個色系各自用哪一張 logo
gas/
  Code.gs        貼到 Google Apps Script 的後台程式
  部署說明.md     串接步驟
public/images/
  logos/                 header／footer 用的 logo（白、黑、聖誕）
  icons/                 FB／IG／LINE 圖示（放官方檔，見裡面的說明）
  首頁_核心手作課程/       核心手作課程 7 張卡片，檔名＝項目名稱
  首頁_許願課程/           許願課程卡片照片
  首頁_關於微雨/           關於微雨的照片（about.png）
  首頁_聊聊合作/           聊聊合作的照片（還沒放，目前是示意照片）
  認識我們/              老師照片與 IG QR code（Weina.jpg、Amy.jpg、Sophia.webp、qr-*.webp）
  uploads/               後台上傳的照片會自動存在這裡（gallery／courses／crafts／hero）
```

## 圖片到底從哪裡來

網站只會顯示「`data/content.js`（或後台）裡寫了路徑」的圖片。**把檔案放進資料夾不會自動出現**，檔名也要跟 content.js 裡寫的一樣。

- 核心手作課程：`data/content.js` 的 `core` 一項一項寫了 `public/images/首頁_核心手作課程/檔名`。
- 許願課程：`crafts` 的 `images`。
- 關於微雨：`about.image`。
- **還在用網路示意照片（Unsplash）的**：主視覺 3 張、聊聊合作 1 張、主題課程內頁的照片、照片牆 23 張、聖誕樹鈴鐺掛飾／聖誕節小夜燈／編織包包 3 堂的許願卡片。這些之後從後台換成自己的照片。

## 後台

1. 照 `gas/部署說明.md` 把 Google Sheet + Apps Script 設定好，網址貼到 `data/config.js` 的 `api`。
2. 開 `admin.html`，輸入帳號與密碼。沒設定 api 時是「示範模式」，資料只存在自己的瀏覽器。
3. 後台管理：預約日曆（含座位數、老師、備課摘要）、主視覺、主題課程（含下架）、每月課表、其他手作課程、照片牆與標籤、設定（座位數、老師暱稱、密碼、帳號管理；只有管理員能新增、刪除帳號）。
4. 前台每次打開都會向 Google Sheet 讀最新內容；讀不到時用上次的快取，再不行就用 `content.js`。

## 上線（GitHub Pages）

1. 整個資料夾 commit 到 repo。
2. Settings → Pages → Branch 選 `main`／`/(root)`。
3. 之後換圖片、改 `data/content.js` 或 `theme/` 都是改檔案 → commit。
   聖誕結束時，把 `index.html` 的內容換成 `index_original.html` 的（或直接刪掉 `index.html`、把常態版改名）即可。

## 還需要你提供

- FB／IG／LINE 官方圖示（放 `public/images/icons/`）與三個連結（`data/content.js` 的 `links`）。
- 聊聊合作的照片。
- 真實的課程費用、內頁文案與照片（現在都是示範）。
- 照片檔建議壓到 1 MB 以內（現在最大 2.5 MB）。
