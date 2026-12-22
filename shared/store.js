/* =====================================================================
   身分與進度（單一來源）── 本機版＋☁️ 雲端版（Firebase，2026-12-09）
   ---------------------------------------------------------------------
   ★ 所有頁面只透過 window.STORE 讀寫進度，不直接碰 localStorage。API 兩種版本一樣，各單元頁面一行都不用改。

   ☁️ 雲端版（下面 FIREBASE 填好、而且不是在 localhost 預覽時自動啟用；docs/02「Google 登入＋Firestore」）：
      · 學校 Google 帳號登入（qfm學號@mail.qfm.kh.edu.tw），班級座號姓名從名冊 /roster/{學號} 帶出
      · 進度照樣先寫進這台電腦（畫面立刻更新），再由 shared/cloud.js 上傳到 Firestore {學期}-progress/{學號}；
        換電腦、還原卡清掉之後，一登入就從雲端拿回來（星星取最佳、草稿取最新）
      · 星星附伺服器收據（rc），老師可以驗證；真正把關的是 shared/firestore.rules（只能寫自己的、要在名冊上、學期鎖）
      · localhost 預覽、測試一律本機版；?cloud=fake 用假的 Firebase 測雲端流程（tests/test_cloud.mjs）

   ⚠️ 本機版的限制：進度只在「這台電腦的這個瀏覽器」；還原卡關機就清掉；按 F12 可以改自己的星星（沒有收據，老師驗得出來）

   資料形狀（和日後 Firestore 文件 {學期}-progress/{學號} 同一個樣子）：
     {
       modules: {
         python: { levels: { P1: { stars: 3, score: 100, tries: 2, at: 1690000000000 } } },
         arduino: { levels: { S1: { done: true, at: … } } }
       }
     }
   ===================================================================== */
(function () {
  var PREFIX = 'c116';

  function safeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function safeSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function safeDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function parse(s, fb) { try { return s ? JSON.parse(s) : fb; } catch (e) { return fb; } }

  function term() { return (window.CONFIG && window.CONFIG.TERM) || '11601'; }
  function profileKey() { return PREFIX + '-profile'; }            // 名冊跨學期共用（同一批學生）
  function progressKey(p) { return PREFIX + '-' + term() + '-progress-' + p.cls + '-' + p.seat; }
  function draftKey(p, key) { return PREFIX + '-' + term() + '-draft-' + p.cls + '-' + p.seat + '-' + key; }
  function metaKey(p, k) { return PREFIX + '-' + term() + '-' + k + '-' + p.cls + '-' + p.seat; }   // 雲端用：待上傳清單、草稿時間

  /* ── ☁️ 雲端設定：兩學期同一個 Firebase 專案（老師建好專案後把「網頁應用程式」的設定貼在這裡；docs/02）──
     這些值本來就是公開的（瀏覽器一定拿得到），安全靠的是 shared/firestore.rules，不是藏設定。 */
  var FIREBASE = (window.CONFIG && window.CONFIG.FIREBASE) || {   // 2026-12-09 老師建的專案 suyungsheng-116（Analytics 沒用到，measurementId 不放）
    apiKey: 'AIzaSyBhk09EHlqIf8CPr5w5gpWSacftPXGAQrI',
    authDomain: 'suyungsheng-116.firebaseapp.com',
    projectId: 'suyungsheng-116',
    storageBucket: 'suyungsheng-116.firebasestorage.app',
    messagingSenderId: '855476740207',
    appId: '1:855476740207:web:6c71d990bbeee60c242d9a'
  };
  function isLocal() { return /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === 'file:'; }
  var CLOUD_MODE = (function () {
    try {
      var q = location.search, k = PREFIX + '-cloud-mode';
      if (isLocal()) {
        if (/[?&]cloud=fake\b/.test(q)) sessionStorage.setItem(k, 'fake');
        if (/[?&]cloud=off\b/.test(q)) sessionStorage.removeItem(k);
        if (sessionStorage.getItem(k) === 'fake') return 'fake';
        return /[?&]cloud=1\b/.test(q) && FIREBASE.apiKey ? 'real' : '';   // localhost 預設本機版；?cloud=1 才連真的專案
      }
      return FIREBASE.apiKey ? 'real' : '';
    } catch (e) { return ''; }
  })();
  var CLOUD = null;   // shared/cloud.js 載入後掛上來：{ state, signIn, signOut, schedule, flush }
  if (CLOUD_MODE && !window.C116_NO_AUTOCLOUD) {   // 名冊管理頁自己連 Firebase，會先設 C116_NO_AUTOCLOUD
    try {   // 和這支 store.js 同一個資料夾的 cloud.js（ES 模組）
      var me = document.currentScript && document.currentScript.src;
      var sc = document.createElement('script'); sc.type = 'module'; sc.src = (me ? me.replace(/store\.js(\?.*)?$/, '') : '../shared/') + 'cloud.js';
      document.head.appendChild(sc);
    } catch (e) {}
  }
  /** 雲端：記下「這一筆要上傳」（存在這台電腦，斷線或還沒載入完也不會掉），再請 cloud.js 排程 */
  function queue(p, item) {
    if (!CLOUD_MODE || !p || !p.sid) return;
    var k = metaKey(p, 'pending'), L = parse(safeGet(k), []);
    if (L.indexOf(item) < 0) { L.push(item); safeSet(k, JSON.stringify(L)); }
    if (CLOUD) CLOUD.schedule(item);
  }
  /* 兩筆同一關的紀錄合併成一筆（換電腦、還原卡清掉後，雲端和這台電腦各有一份時用）：
     有收據的優先（和 saveLevel 一樣：伺服器確認過的成績取代網頁自己算的）→ 星多的 → 比較新的；
     完成、次數、分數、extra 兩邊都留 */
  function mergeRec(a, b) {
    if (!a) return b; if (!b) return a;
    var w, o;
    if (!!a.rc !== !!b.rc) { w = a.rc ? a : b; o = w === a ? b : a; }
    else if ((a.stars || 0) !== (b.stars || 0)) { w = (a.stars || 0) > (b.stars || 0) ? a : b; o = w === a ? b : a; }
    else { var ka = a.at || 0, kb = b.at || 0; if (ka === kb) { ka = a.lastAt || 0; kb = b.lastAt || 0; }   // 完成時間一樣（工作站寫到一半）→ 看最後修改時間，不讓舊電腦的內容蓋掉新的
      w = ka >= kb ? a : b; o = w === a ? b : a; }
    var r = Object.assign({}, o, w);
    r.tries = Math.max(a.tries || 0, b.tries || 0);
    r.lastAt = Math.max(a.lastAt || 0, b.lastAt || 0) || undefined; if (!r.lastAt) delete r.lastAt;
    if (a.score != null || b.score != null) r.score = Math.max(a.score == null ? -1 : a.score, b.score == null ? -1 : b.score);
    if (a.done || b.done) r.done = true;
    if (a.extra || b.extra) r.extra = Object.assign({}, o.extra || {}, w.extra || {});
    var c = (a.lastAt || 0) >= (b.lastAt || 0) ? a : b; if (c.code != null) r.code = c.code; else if (r.code == null) delete r.code;
    if (a.sa || b.sa) { var A = a.sa || [], B = b.sa || [], S = []; for (var i = 0; i < Math.max(A.length, B.length); i++) S[i] = A[i] && B[i] ? Math.min(A[i], B[i]) : (A[i] || B[i] || null); r.sa = S; }   // 每顆星最早拿到的時間
    if (a.da || b.da) r.da = a.da && b.da ? Math.min(a.da, b.da) : (a.da || b.da);
    if (!w.rc) { delete r.rc; delete r.ts; }
    return r;
  }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

  var STORE = {
    /** 目前登入的學生，沒有就回 null */
    me: function () {
      var p = parse(safeGet(profileKey()), null);
      if (CLOUD_MODE && p && !p.sid) return null;   // 雲端版只認從 Google 登入、名冊帶出來的身分
      return p && p.cls && p.seat ? p : null;
    },

    /** 登入（本機版：班級＋座號＋姓名）。回傳錯誤訊息或 '' */
    login: function (cls, seat, name) {
      if (CLOUD_MODE) return '請用學校的 Google 帳號登入';
      cls = String(cls || '').trim(); seat = String(seat || '').trim(); name = String(name || '').trim();
      if (!/^9\d{2}$/.test(cls)) return '班級請填三位數，例如 901';
      if (!/^\d{1,2}$/.test(seat) || +seat > 40) return '座號請填 0～40';   // 0＝測試帳號（2026-12-12 老師）
      if (!name) return '請填姓名';
      seat = String(+seat).padStart(2, '0');
      safeSet(profileKey(), JSON.stringify({ cls: cls, seat: seat, name: name.slice(0, 12) }));
      fire();
      return '';
    },

    logout: function () {
      if (CLOUD) CLOUD.flush();
      safeDel(profileKey()); fire();
      if (CLOUD) CLOUD.signOut();
    },

    /** 讀整份進度 */
    load: function () {
      var p = this.me();
      if (!p) return { modules: {} };
      var d = parse(safeGet(progressKey(p)), null);
      return d && d.modules ? d : { modules: {} };
    },

    /** 某一關的紀錄 */
    level: function (mod, id) {
      var m = this.load().modules[mod];
      return (m && m.levels && m.levels[id]) || null;
    },

    /** 某模組所有關卡紀錄 */
    levels: function (mod) {
      var m = this.load().modules[mod];
      return (m && m.levels) || {};
    },

    /**
     * 寫入一關的成績。★ 星星只會變多不會變少（取最佳），tries 累加。
     * 回傳 { record, improved }
     */
    saveLevel: function (mod, id, rec) {
      var p = this.me();
      if (!p) return { record: null, improved: false };
      var d = this.load();
      d.modules[mod] = d.modules[mod] || { levels: {} };
      d.modules[mod].levels = d.modules[mod].levels || {};
      var old = d.modules[mod].levels[id] || { stars: 0, tries: 0 };
      var next = Object.assign({}, old);
      if (!rec.autosave) next.tries = (old.tries || 0) + 1;   // autosave：廣告工作站邊寫邊存，不算一次作答（2026-12-22）
      next.lastAt = Date.now();
      var improved = false;
      if (rec.rc && !old.rc && (old.stars || 0) > (rec.stars || 0)) { next.stars = rec.stars || 0; next.rc = rec.rc; next.ts = rec.ts; next.at = Date.now(); }   // 有收據的成績取代網頁自己算、沒有收據的舊成績
      else if ((rec.stars || 0) > (old.stars || 0)) { next.stars = rec.stars; next.at = Date.now(); improved = true; if (rec.rc) { next.rc = rec.rc; next.ts = rec.ts; } else { delete next.rc; delete next.ts; } }   // 沒有收據的新成績：舊收據對不上新星數，拿掉   // rc：伺服器簽發的收據（老師可以驗證這顆星是真的）
      else if (rec.rc && (rec.stars || 0) === (old.stars || 0) && !old.rc) { next.rc = rec.rc; next.ts = rec.ts; }
      if (rec.score != null && (old.score == null || rec.score > old.score)) next.score = rec.score;
      if (rec.done && !old.done) { next.done = true; next.at = next.at || Date.now(); improved = true; }
      if (rec.pending != null) next.pending = !!rec.pending;   // 完成後又改了內容 → 畫面顯示「待檢查」；done 照舊保留
      if (rec.extra) next.extra = Object.assign({}, old.extra || {}, rec.extra);
      if (rec.code != null) next.code = String(rec.code).slice(0, 8000);   // Python：保留最後一次送出的程式
      /* sa：第 1、2、3 顆星第一次拿到的時間（教師端「每週評分」只算當週新增的星，同 115；重做沒進步不變） */
      var now = Date.now(), sa = (old.sa || []).slice();
      for (var k = 0; k < (next.stars || 0); k++) if (!sa[k]) sa[k] = now;
      if (sa.length) next.sa = sa;
      if (next.done && !old.done) next.da = now;   // 完成（工作站這種不計星的步驟）的時間
      d.modules[mod].levels[id] = next;
      safeSet(progressKey(p), JSON.stringify(d));
      queue(p, 'lv|' + mod + '|' + id);
      if (rec.autosave) fireSoon(); else fire();
      return { record: next, improved: improved };
    },

    /** 模組總星數 */
    moduleStars: function (mod) {
      var lv = this.levels(mod), n = 0;
      for (var k in lv) if (Object.prototype.hasOwnProperty.call(lv, k)) n += (lv[k].stars || 0);
      return n;
    },

    /** 單元的一個部分（config.js 的 parts）：有 mod 就只算那幾關，沒有就算整個 id 模組 */
    partStars: function (p) {
      if (!p.mod) return this.moduleStars(p.id);
      var self = this; return (p.levels || []).reduce(function (a, id) { return a + ((self.level(p.mod, id) || {}).stars || 0); }, 0);
    },
    partDone: function (p) {
      if (!p.mod) return this.moduleDone(p.id);
      var self = this; return (p.levels || []).filter(function (id) { var r = self.level(p.mod, id); return r && ((r.stars || 0) > 0 || r.done); }).length;
    },

    /** 模組完成幾關（stars ≥ 1 或 done） */
    moduleDone: function (mod) {
      var lv = this.levels(mod), n = 0;
      for (var k in lv) if (lv[k] && ((lv[k].stars || 0) > 0 || lv[k].done)) n++;
      return n;
    },

    /** 暫存草稿（Python 編輯器用；不算進度） */
    draft: function (key, value) {
      var p = this.me(); if (!p) return null;
      var k = draftKey(p, key);
      if (value === undefined) return safeGet(k);
      value = String(value);
      if (safeGet(k) === value) return value;
      safeSet(k, value);
      if (CLOUD_MODE && p.sid) { var tk = metaKey(p, 'draftAt'), T = parse(safeGet(tk), {}); T[key] = Date.now(); safeSet(tk, JSON.stringify(T)); queue(p, 'dr|' + key); }
      return value;
    },

    /** 匯出／匯入（換電腦時用；日後接 Firestore 就不需要了） */
    exportJSON: function () {
      return JSON.stringify({ v: 1, term: term(), me: this.me(), data: this.load(), at: new Date().toISOString() }, null, 2);
    },
    importJSON: function (text) {
      if (CLOUD_MODE) return '雲端版的進度會自動存在雲端，不用匯入';
      var o = parse(text, null);
      if (!o || !o.data || !o.me) return '檔案格式不對';
      if (o.term !== term()) return '這是 ' + o.term + ' 的進度檔，現在是 ' + term();
      var p = this.me();
      if (!p || p.cls !== o.me.cls || p.seat !== o.me.seat) return '這份進度是 ' + o.me.cls + ' 班 ' + o.me.seat + ' 號的，和目前登入的人不同';
      safeSet(progressKey(p), JSON.stringify(o.data)); fire();
      return '';
    },

    /* ── ☁️ 雲端版（shared/cloud.js 用；頁面不要直接呼叫）──────────── */
    /** '' 本機版／'real' 真的 Firebase／'fake' 測試用 */
    cloudMode: function () { return CLOUD_MODE; },
    /** 雲端狀態：'off' 本機版／'loading'／'out' 還沒登入／'in' 登入且同步好／'error' */
    cloudState: function () { return !CLOUD_MODE ? 'off' : CLOUD ? CLOUD.state : 'loading'; },
    cloudError: function () { return CLOUD ? CLOUD.error || '' : ''; },
    cloudSignIn: function () { return CLOUD ? CLOUD.signIn() : Promise.reject(new Error('系統還在載入，請稍等一下再按')); },
    /* 老師在教師端打的分數（{學期}-grades/{學號}；例如 5016B 的 ard）；本機版、還沒登入 → null */
    cloudGrade: function () { return CLOUD_MODE ? cloudIn().then(function () { return CLOUD.grade(); }) : Promise.resolve(null); },
    /* 老師在教師端設定的開放時間（{學期}-config/open；例如 5016B）；本機版 → null（改用 config.js 的 ARDUINO_OPEN） */
    cloudOpen: function () {
      if (!CLOUD_MODE) return Promise.resolve(null);
      if (!openP) { openP = cloudIn().then(function () { return CLOUD.openCfg(); }); openP.catch(function () { openP = null; }); }   // 一頁只讀一次；讀失敗下次再讀
      return openP;
    },
    /** 今天在不在開放期間：o = { from, to }（YYYY-MM-DD）；沒有開始日＝不開放，沒有結束日＝一直開放 */
    inOpen: function (o, day) {
      var d = day || new Date(), t = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      return !!(o && o.from && t >= o.from && (!o.to || t <= o.to));
    },
    _cloud: {
      firebase: FIREBASE,
      attach: function (api) { CLOUD = api; },
      setMe: function (p) { if (p) safeSet(profileKey(), JSON.stringify(p)); else safeDel(profileKey()); },
      pending: function (p) { return parse(safeGet(metaKey(p, 'pending')), []); },
      done: function (p, items) { var L = parse(safeGet(metaKey(p, 'pending')), []).filter(function (x) { return items.indexOf(x) < 0; }); safeSet(metaKey(p, 'pending'), JSON.stringify(L)); },
      /** 一筆待上傳的東西現在的值：lv → 關卡紀錄；dr → { v, t } */
      value: function (p, item) {
        var a = item.split('|');
        if (a[0] === 'lv') { var d = parse(safeGet(progressKey(p)), null), m = d && d.modules && d.modules[a[1]]; return (m && m.levels && m.levels[a[2]]) || null; }
        var v = safeGet(draftKey(p, a[1])); if (v == null) return null;
        return { v: v, t: parse(safeGet(metaKey(p, 'draftAt')), {})[a[1]] || 0 };
      },
      /**
       * 把雲端那一份（{ modules, drafts }）合併進這台電腦；回傳「這台電腦比較新、要傳上去」的項目。
       * 有變動就 fire()，畫面會重畫。
       */
      merge: function (p, remote) {
        remote = remote || {};
        var d = parse(safeGet(progressKey(p)), null); if (!d || !d.modules) d = { modules: {} };
        var up = [], changed = false, RM = remote.modules || {};
        Object.keys(RM).concat(Object.keys(d.modules)).forEach(function (mod) {
          var rl = (RM[mod] && RM[mod].levels) || {}, ll = (d.modules[mod] && d.modules[mod].levels) || {};
          Object.keys(rl).concat(Object.keys(ll)).forEach(function (id) {
            var m = mergeRec(ll[id] || null, rl[id] || null);
            if (!same(m, ll[id] || null)) { d.modules[mod] = d.modules[mod] || { levels: {} }; d.modules[mod].levels = d.modules[mod].levels || {}; d.modules[mod].levels[id] = m; changed = true; }
            if (!same(m, rl[id] || null)) { var it = 'lv|' + mod + '|' + id; if (up.indexOf(it) < 0) up.push(it); }
          });
        });
        if (changed) safeSet(progressKey(p), JSON.stringify(d));
        var RD = remote.drafts || {}, tk = metaKey(p, 'draftAt'), T = parse(safeGet(tk), {}), tChanged = false;
        Object.keys(RD).forEach(function (key) {
          var r = RD[key] || {}, lv = safeGet(draftKey(p, key)), lt = T[key] || 0;
          if (lv == null || (r.t || 0) > lt) { if (r.v != null && lv !== r.v) { safeSet(draftKey(p, key), String(r.v)); changed = true; } T[key] = r.t || 0; tChanged = true; }
          else if (lv !== r.v) up.push('dr|' + key);
        });
        Object.keys(T).forEach(function (key) { if (!(key in RD) && safeGet(draftKey(p, key)) != null) up.push('dr|' + key); });
        if (tChanged) safeSet(tk, JSON.stringify(T));
        if (up.length) { var L = parse(safeGet(metaKey(p, 'pending')), []); up.forEach(function (x) { if (L.indexOf(x) < 0) L.push(x); }); safeSet(metaKey(p, 'pending'), JSON.stringify(L)); }
        if (changed) fire();
        return up;
      },
      fire: function () { fire(); }
    }
  };

  /* 等雲端登入好（重新開頁面時，身分先從這台電腦拿到、雲端還在連線；太早讀會讀到空的，2026-12-22 修） */
  var openP = null;
  function cloudIn() {
    return new Promise(function (res, rej) {
      function off() { window.removeEventListener('cloud:state', chk); }
      function chk() { var s = CLOUD ? CLOUD.state : 'loading'; if (s === 'in') { off(); res(); } else if (s === 'error') { off(); rej(new Error('cloud')); } }
      window.addEventListener('cloud:state', chk); chk();
    });
  }
  var soon = null;
  function fireSoon() { clearTimeout(soon); soon = setTimeout(fire, 400); }   // 打字時不要每個字都重畫整頁
  function fire() { try { window.dispatchEvent(new CustomEvent('store:change')); } catch (e) {} }
  window.STORE = STORE;
})();
