/* 後台串接設定：把 Google Apps Script 部署後的「網頁應用程式網址」貼在 api 裡。
   留空 = 單純顯示 data/content.js 的內容（預約表單不會送出，後台是示範模式）。 */
window.WAYEE_CONFIG = {
  api: 'https://script.google.com/macros/s/AKfycbybn6iiEQ-_SChUaRb2VbuxbTi8lEJizn2o1_OLFVreV0yRXVRMYODwi83yOotPdtoz/exec',   // 例：'https://script.google.com/macros/s/AKfy.../exec'
  liffId: '2013323755-vYS177Ou',   // LINE LIFF ID（公開資訊，可放前台）
  liffLive: false                  // false = 測試期：只有網址帶 ?line=1 的人會看到「用 LINE 預約」；測試完成改成 true，所有人都用 LINE 預約
};
