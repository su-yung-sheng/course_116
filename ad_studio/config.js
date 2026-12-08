/* =====================================================================
   🎬 30 秒廣告工作站 · 設定檔
   ---------------------------------------------------------------------
   老師只需要看這一支：改「AI 工具」的預設值。
   · 網站本身不是 AI、不連任何 AI 服務。這裡只決定「↗ 開啟 ○○」按鈕
     要打開哪個網站、提示詞要學生貼到哪裡。
   · 學生（或老師在投影的電腦上）也可以按頁面右上的「⚙️ AI 工具」改，
     改的結果只存在那台電腦的瀏覽器。
   · 全班統一：在「⚙️ AI 工具」裡按「複製分享網址」，把網址發給學生，
     打開就會套用同一組設定。
   ===================================================================== */
window.CONFIG = {
  /* 預設 AI 工具：name 顯示名稱、url 開啟的網址（https 開頭）、login 用什麼帳號登入（可留空） */
  AI_TOOL: { name: 'Gemini 教育版', url: 'https://gemini.google.com/app', login: '學校的 Google 帳號' },

  /* 「⚙️ AI 工具」裡的快速選項（可增減） */
  AI_PRESETS: [
    { name: 'Gemini 教育版', url: 'https://gemini.google.com/app', login: '學校的 Google 帳號' },
    { name: 'Microsoft Copilot', url: 'https://copilot.microsoft.com/', login: '學校的 Microsoft 帳號' },
    { name: 'ChatGPT', url: 'https://chatgpt.com/', login: '' }
  ]
};
