/* =====================================================================
   🔌 廣告工作站轉接（11602/media.html ↔ ad_studio/，2026-12-22）
   ---------------------------------------------------------------------
   單元四的廣告工作站 W0～W5 和獨立版 ad_studio/ 用「同一份程式」：media.html 直接載入 ad_studio/js、ad_studio/css，
   所以改 ad_studio/ 就等於改課程，不用再搬一次。這支只負責兩邊不一樣的地方：
     · 進度：獨立版 STORE.level(id)、saveLevel(id, rec) → 課程的 STORE.level('media', id)…（登入、雲端、教師端照舊）
     · W3 分鏡草稿：直接存進 W3 的學習紀錄（含試拍照片的草稿會超過雲端草稿上限，換電腦會不見）
     · 身分：獨立版用暱稱，課程用「班級 座號 姓名」
     · AI 工具：用 config.js 的 AI_TOOL
     · 什麼時候畫：等學生打開「🎬 廣告工作站」分頁、登入好、雲端進度讀回來之後（AD_BRIDGE.open）
   載入順序：config.js → store.js → ui.js → 這支 → ad_studio/js/content.js → 其他 ad_studio/js → studio.js → media-studio.js
   課程其他頁面用兩個以上參數呼叫 STORE，行為完全不變。
   ===================================================================== */
(function () {
  var MOD = 'media', S = window.STORE, UI = window.UI;
  window.AD_HOST = { base: '../ad_studio/', autosave: true,
    demo: function () { var D = window.MEDIA_DEMO || {}; return { url: D.schoolUrl || '', login: '學校帳號' }; } };   // W0 示範影片：和「看示範」同一個學校雲端連結

  /* ── 進度 ── */
  var level = S.level, save = S.saveLevel, load = S.load, draft = S.draft, me = S.me;
  S.level = function (mod, id) { return id === undefined ? level.call(S, MOD, mod) : level.call(S, mod, id); };
  S.saveLevel = function (mod, id, rec) { return rec === undefined ? save.call(S, MOD, mod, id) : save.call(S, mod, id, rec); };
  S.load = function () {   // 獨立版讀 load().levels；不可列舉，存檔時不會多寫一份
    var d = load.call(S);
    Object.defineProperty(d, 'levels', { value: (d.modules[MOD] || {}).levels || {}, enumerable: false, configurable: true });
    return d;
  };
  S.draft = function (key, value) {
    if (key !== 'shots') return arguments.length < 2 ? draft.call(S, key) : draft.call(S, key, value);
    if (value === undefined) { var x = (level.call(S, MOD, 'W3') || {}).extra; return x && x.shots ? JSON.stringify(x.shots) : null; }
    try { save.call(S, MOD, 'W3', { extra: { shots: JSON.parse(value) }, autosave: true, pending: true }); } catch (e) {}
    return value;
  };
  S.temporary = function () { return false; };
  S.me = function () { var p = me.call(S); if (p) p.nick = p.cls + ' 班 ' + p.seat + ' 號 ' + p.name; return p; };

  /* ── AI 工具 ── */
  var gemini = 'https://gemini.google.com/app';
  window.SETTINGS = {
    gemini: gemini,
    aiTool: function () { return Object.assign({ name: '老師指定的 AI 工具', url: '', login: '' }, (window.CONFIG && CONFIG.AI_TOOL) || {}); }
  };

  /* ── 獨立版 ui.js 有、課程 ui.js 沒有的小工具 ── */
  UI.fileSafe = UI.fileSafe || function (s) { return String(s || '').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 40); };
  UI.copy = UI.copy || function (text, cb) {
    function old() {   // http、舊瀏覽器：用選取＋複製
      var t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(t); t.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} t.remove(); cb && cb(ok);
    }
    try { if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(text).then(function () { cb && cb(true); }, old); return; } } catch (e) {}
    old();
  };
  UI.download = UI.download || function (name, text, type) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type || 'application/json' }));
    a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  UI.exportProgress = UI.exportProgress || function () { UI.toast('進度會自動儲存，不用下載。'); };

  /* ── 什麼時候開始畫 ── */
  var start = null, opened = false, begun = false, waited = false;
  UI.requireNick = function (ready) { start = ready; go(); };
  function loading() { return S.cloudState && S.cloudState() === 'loading' && !waited; }
  function go() {
    if (begun || !opened || !start || !S.me() || loading()) return;
    begun = true;
    var h = location.hash; start();
    if (/^#W\d$/.test(h) && location.hash !== h) location.hash = h;   // 第一次就用 #W3 這種網址打開 → 直接到那一步
    if (window.AD_BRIDGE.landing) setTimeout(function () { var p = document.getElementById('panel'); if (p && scrollY < 50) p.scrollIntoView({ block: 'start' }); }, 250);   // 從闖關地圖進來：直接看到這一步，不用往下找
  }
  window.addEventListener('store:change', go);
  window.addEventListener('cloud:state', go);
  window.AD_BRIDGE = {
    landing: false,   // media-studio.js：這一頁是直接打開工作站的（不是自己點分頁）
    open: function () {
      opened = true; go();
      if (begun) return;
      var box = document.getElementById('studio');
      if (box && !box.children.length) box.innerHTML = '<section class="card"><p class="soft">正在讀取你的進度……還沒登入的話，請先登入。</p></section>';
      setTimeout(function () { waited = true; go(); }, 8000);   // 雲端太慢：先用這台電腦的進度
    },
    /** 離開分頁：影片、配樂不要在背景繼續播 */
    close: function () { document.querySelectorAll('#studio video, #studio audio').forEach(function (m) { try { m.pause(); } catch (e) {} }); }
  };
})();
