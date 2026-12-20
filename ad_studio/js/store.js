/* =====================================================================
   進度與設定（全部存在這台電腦的瀏覽器 localStorage，不經過任何伺服器）
   ---------------------------------------------------------------------
   · 身分：只有「暱稱」。同一台電腦可以有好幾個暱稱，各自一份進度
   · 換電腦：用「💾 下載進度」存成 .json，到另一台用「📂 匯入進度」
   · ⚠️ 本機版的限制：清除瀏覽器資料、電腦教室還原卡都會清掉進度；
     學生按 F12 也能改自己的紀錄 —— 這是學習紀錄，不是成績

   資料形狀（localStorage）：
     adstudio-me              → { nick }            目前是誰
     adstudio-nicks           → ["小安", …]          這台電腦用過的暱稱
     adstudio-p-<暱稱>         → { levels: { W0: { done, extra, tries, at, lastAt } … } }
     adstudio-d-<暱稱>-<key>   → 草稿（W3 鏡頭清單打到一半）
     adstudio-ai              → { name, url, login }  ⚙️ AI 工具（沒有就用 config.js）
   ===================================================================== */
(function () {
  var P = 'adstudio', APP = 'ad-studio';

  // 本機額度不足時，保留本頁最新輸入，讓學生仍能下載完整進度。
  var temporary = new Map();
  function get(k) {
    if (temporary.has(k)) return temporary.get(k);
    try { return localStorage.getItem(k); } catch (e) { return null; }
  }
  function set(k, v) {
    try { localStorage.setItem(k, v); temporary.delete(k); return true; }
    catch (e) { if (k !== P + '-test') { temporary.set(k, v); fire('store:full'); } return false; }
  }
  function del(k) { temporary.delete(k); try { localStorage.removeItem(k); } catch (e) {} }
  function parse(s, fb) { try { return s ? JSON.parse(s) : fb; } catch (e) { return fb; } }
  function fire(name) { try { window.dispatchEvent(new CustomEvent(name)); } catch (e) {} }
  function clean(nick) { return String(nick || '').replace(/[\s<>"'`]/g, '').slice(0, 12); }
  function pKey(n) { return P + '-p-' + n; }
  function dKey(n, k) { return P + '-d-' + n + '-' + k; }

  var STORE = {
    /** 瀏覽器能不能存檔（無痕模式、被封鎖時會是 false） */
    temporary: function () { return temporary.size > 0; },
    ok: function () { var k = P + '-test'; if (!set(k, '1')) return false; del(k); return true; },

    /** 目前是誰：{ nick } 或 null */
    me: function () { var p = parse(get(P + '-me'), null); return p && p.nick ? p : null; },

    /** 這台電腦用過的暱稱 */
    nicks: function () { return parse(get(P + '-nicks'), []).filter(Boolean); },

    /** 用暱稱開始。回傳錯誤訊息或 '' */
    login: function (nick) {
      var n = clean(nick);
      if (!n) return '請取一個暱稱（不用真實姓名）';
      if (Array.from(n).length < 2) return '暱稱至少 2 個字';
      set(P + '-me', JSON.stringify({ nick: n }));
      var list = this.nicks().filter(function (x) { return x !== n; }); list.unshift(n);
      set(P + '-nicks', JSON.stringify(list.slice(0, 40)));
      fire('store:switch');
      return '';
    },
    logout: function () { del(P + '-me'); fire('store:switch'); },

    /** 清掉某個暱稱在這台電腦的進度（包含草稿） */
    forget: function (nick) {
      var n = clean(nick); if (!n) return;
      del(pKey(n)); del(dKey(n, 'shots'));
      try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf(P + '-d-' + n + '-') === 0) del(k); }); } catch (e) {}
      set(P + '-nicks', JSON.stringify(this.nicks().filter(function (x) { return x !== n; })));
      var m = this.me(); if (m && m.nick === n) del(P + '-me');
      fire('store:switch');
    },

    load: function () {
      var m = this.me(); if (!m) return { levels: {} };
      var d = parse(get(pKey(m.nick)), null);
      return d && d.levels ? d : { levels: {} };
    },
    hasData: function (nick) { var d = parse(get(pKey(clean(nick))), null); return !!(d && d.levels && Object.keys(d.levels).length); },

    /** 某一步的紀錄：{ done, extra, tries, at, lastAt } 或 null */
    level: function (id) { return this.load().levels[id] || null; },

    /** 寫入一步：done 只會從 false 變 true；extra 合併。回傳 { record, improved } */
    saveLevel: function (id, rec) {
      var m = this.me(); if (!m) return { record: null, improved: false };
      var d = this.load(), old = d.levels[id] || { tries: 0 }, next = Object.assign({}, old), improved = false;
      if (!rec.autosave) next.tries = (old.tries || 0) + 1;
      next.lastAt = Date.now();
      if (rec.done && !old.done) { next.done = true; next.at = Date.now(); improved = true; }
      if (rec.pending != null) next.pending = !!rec.pending;
      if (rec.extra) next.extra = Object.assign({}, old.extra || {}, rec.extra);
      d.levels[id] = next;
      set(pKey(m.nick), JSON.stringify(d));
      fire('store:change');
      return { record: next, improved: improved };
    },

    /** 草稿（不算進度）：draft(key) 讀、draft(key, value) 寫 */
    draft: function (key, value) {
      var m = this.me(); if (!m) return null;
      if (value === undefined) return get(dKey(m.nick, key));
      set(dKey(m.nick, key), value);
      return value;
    },

    /** 匯出成 .json 的內容 */
    exportJSON: function () {
      var m = this.me() || {};
      return JSON.stringify({ app: APP, v: 1, nick: m.nick, data: this.load(), drafts: { shots: this.draft('shots') }, at: new Date().toISOString() }, null, 1);
    },
    /** 讀進度檔：回傳 { err } 或 { nick, data, drafts, at }（還沒寫入） */
    readFile: function (text) {
      var o = parse(text, null);
      if (!o || o.app !== APP || !o.data || !o.data.levels) return { err: '這不是廣告工作站的進度檔' };
      var n = clean(o.nick); if (Array.from(n).length < 2) return { err: '進度檔裡的暱稱至少要有 2 個字' };
      return { nick: n, data: o.data, drafts: o.drafts || {}, at: o.at };
    },
    /** 把 readFile 讀到的進度寫進這台電腦，並切換成那個暱稱 */
    restore: function (f) {
      set(pKey(f.nick), JSON.stringify(f.data));
      if (f.drafts && f.drafts.shots) set(dKey(f.nick, 'shots'), f.drafts.shots); else del(dKey(f.nick, 'shots'));
      return this.login(f.nick);
    }
  };

  /* ── ⚙️ AI 工具設定：config.js 是預設值，這台電腦改過就用改過的 ── */
  // 舊裝置設定與分享網址也只允許開啟 Gemini 首頁。
  var gemini = 'https://gemini.google.com/app';
  function validTool(t) {
    return t && t.name && (!t.url || t.url === gemini);
  }
  var SETTINGS = {
    gemini: gemini,
    defaults: function () {
      var t = window.CONFIG && CONFIG.AI_TOOL;
      return validTool(t) ? Object.assign({url:'', login:''}, t) :
        {name:'Gemini 教育版', url:gemini, login:'學校的 Google 帳號'};
    },
    aiTool: function () {
      var s = parse(get(P + '-ai'), null);
      return validTool(s) ? s : this.defaults();
    },
    isCustom: function () { return !!get(P + '-ai'); },
    /** 回傳錯誤訊息或 '' */
    setAiTool: function (t) {
      var o = { name: String(t.name || '').trim().slice(0, 24), url: String(t.url || '').trim(), login: String(t.login || '').trim().slice(0, 24) };
      if (!o.name) return '請填 AI 工具的名稱';
      if (!validTool(o)) return '只可開啟 Gemini，或選擇只複製提示詞';
      set(P + '-ai', JSON.stringify(o)); fire('settings:change'); return '';
    },
    reset: function () { del(P + '-ai'); fire('settings:change'); },
    /** 分享網址：index.html?ai=名稱&ai_url=網址&ai_login=登入方式 */
    shareUrl: function () {
      var t = this.aiTool(), q = '?ai=' + encodeURIComponent(t.name) + (t.url ? '&ai_url=' + encodeURIComponent(t.url) : '') + (t.login ? '&ai_login=' + encodeURIComponent(t.login) : '');
      return location.href.split('#')[0].split('?')[0] + q;
    },
    /** 打開分享網址時套用（套用後把網址上的參數拿掉） */
    fromUrl: function () {
      var q; try { q = new URLSearchParams(location.search); } catch (e) { return; }
      if (!q.get('ai')) return;
      var err = this.setAiTool({ name: q.get('ai'), url: q.get('ai_url') || '', login: q.get('ai_login') || '' });
      try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
      return err ? '' : this.aiTool().name;
    }
  };

  window.STORE = STORE;
  window.SETTINGS = SETTINGS;
})();
