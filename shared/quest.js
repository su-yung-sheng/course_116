/* =====================================================================
   🧩 跨單元任務引擎（方案 B「我的手機」；docs/07 第五節、docs/08、docs/18、docs/20）
   ---------------------------------------------------------------------
   QUEST.mount({ root: '#quest' })：網址 ?q=Q1&n=2 ＝ Q1 第 2 次來回；沒有 q ＝ 四條任務的總表
   · 題目、正解、判斷都在驗證伺服器（server/56_quest.js）：qs 開局 → qq 每一步 → qf 結算發收據
   · 這支只畫畫面：① 拆解（order）② 手動做（photos 照片、bin 短除法、msg 留言、wav 錄音；zip 看懂壓縮）
     ③ 找規律（multi）④ 抽象化（sort3、names）⑤ 排積木（order blocks）⑤⑥ 寫 Python＋測試（code，程式在瀏覽器裡跑）
     ⑦ 用在平台上（batch 用自己的程式處理全部、sort3／multi／num 做決定、decide／fmt 選方案、reason 寫理由）
   · 收據存進 STORE（mod＝quest、lv＝Q1-1…），extra 帶技能樹、手算的題目、變數名稱、方案（「我的手機」的數值會用到）
   · 開放規則（docs/18）：做完前置就開，不看日期；網頁看 CAPSULE.phone() 的 quests，伺服器開局時再驗一次收據
   需要：config.js、store.js、ui.js、api.js、pyrunner.js、mypc-story.js、capsule.js
   ===================================================================== */
(function () {
  var esc = function (s) { return UI.esc(String(s == null ? '' : s)); };
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function mbOf(p) { return p[0] * p[1] * p[2] / 8 / 1048576; }
  function fmt(n, d) { return Number(n).toLocaleString('zh-TW', { maximumFractionDigits: d == null ? 1 : d }); }
  function size(mb) { return mb >= 1024 ? fmt(mb / 1024, 2) + ' GB' : fmt(mb, 1) + ' MB'; }
  function mmss(sec) { sec = Math.round(sec); var m = Math.floor(sec / 60), s = sec % 60; return (m ? m + ' 分 ' : '') + s + ' 秒'; }
  function bytesOf(s) { try { return new Blob([s || '']).size; } catch (e) { return String(s || '').length; } }
  function lastNum(events) {
    var out = (events || []).filter(function (e) { return e[0] === 'out'; }).map(function (e) { return e[1]; }).join('');
    var m = out.replace(/,/g, '').match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi);
    return m ? parseFloat(m[m.length - 1]) : null;
  }
  function binOf(n, w) { var s = Number(n).toString(2); while (s.length < w) s = '0' + s; return s; }
  function msgCount(s) { s = String(s); return [(s.match(/[\u3400-\u9fff\uac00-\ud7af]/g) || []).length, (s.match(/[A-Za-z0-9]/g) || []).length]; }
  function wavBytes(p) { return p[0] * p[1] * p[2] * p[3] / 8; }
  function bitRuns(events) { var out = (events || []).filter(function (e) { return e[0] === 'out'; }).map(function (e) { return e[1]; }).join(''); return out.match(/(?<![0-9])[01]+(?![0-9])/g) || []; }
  function outText(events) { return (events || []).filter(function (e) { return e[0] === 'out'; }).map(function (e) { return e[1]; }).join(''); }
  function nums(events) { var m = outText(events).replace(/,/g, '').match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi); return m ? m.map(parseFloat) : []; }
  function dots(bits, cls) { return '<span class="q-dots' + (cls ? ' ' + cls : '') + '" aria-label="' + esc(bits) + '">' + String(bits).split('').map(function (b) { return '<i class="' + (b === '1' ? 'on' : '') + '"></i>'; }).join('') + '</span>'; }
  var WHY = { mb: 'MB 算得不對：一張的 MB（選壓縮要 ÷ 10）× 300 張', full: '<b>存不下</b>：要的空間比手機剩下的多', blur: '<b>不夠清楚</b>：班導要像素至少 1920 × 1080、全彩' };
  var WHY_F = { mb: 'MB 算得不對：WAV 用你的 App 算一段（Byte）× 30 ÷ 1024 ÷ 1024；MP3 是 16 KB × 60 秒 × 30 ÷ 1024', full: '<b>存不下</b>：要的空間比手機剩下的多（維修時清出來的空間也算進去了）', low: '<b>音質不夠</b>：班導要取樣頻率至少 22050 Hz' };

  function mount(opts) {
    var root = document.querySelector(opts.root), S = window.CAPSULE_STORY, C = window.CONFIG;
    var qs = new URLSearchParams(location.search), q = qs.get('q'), n = +qs.get('n') || 0;
    var R = null, G = null;   // R：伺服器開局回傳；G：畫面狀態
    function $(s) { return root.querySelector(s); }
    function rec(id) { return STORE.level('quest', id) || null; }
    function names() { var r = rec(q + '-1'); return (r && r.extra && r.extra.names) || (R && R.names0) || {}; }
    function tok(s) { var nm = names(); return String(s).replace(/\{(\w+)\}/g, function (_, k) { return nm[k] || k; }); }   // 積木、起始程式裡的 {w}…換成學生自己取的變數名稱
    function codeKey(k) { return 'quest-' + q + '-' + (k || 'code'); }
    function myApp() { var r = rec(q + '-2'); return (G && G.code) || (n > 2 && r && r.code) || STORE.draft(codeKey('code')) || (r && r.code) || ''; }   // 第 2 次寫的 App
    function wallet() {   // 這位學生存的收據（伺服器逐一驗章：檢查前置、算點數）
      var out = [];
      (C.MODULES || []).forEach(function (m) {
        var gs = m.parts ? m.parts.map(function (p) { return { mod: p.mod || p.id, levels: p.levels }; }) : [{ mod: m.id, levels: m.levels || [] }];
        gs.forEach(function (g) { g.levels.forEach(function (id) { var r = STORE.level(g.mod, id); if (r && r.rc) out.push({ mod: g.mod, lv: id, stars: r.stars, ts: r.ts, rc: r.rc }); }); });
      });
      return out;
    }

    /* ── 沒指定任務：四條任務總表 ── */
    function overview() {
      var D = CAPSULE.phone();
      UI.topbar('#topbar', { title: '🧩 跨單元任務', kicker: '上學期主線 · 四條任務 × 三次來回' });
      var by = {}; D.quests.forEach(function (x) { (by[x.p.q] = by[x.p.q] || []).push(x); });
      root.innerHTML = '<p class="small">每條任務來回 3 次：🗂️ 單元一手算 → 🛠️ 單元二寫成 App → 🖥️ 單元三碰到平台的限制、做決定。<b>做完前面的就開，不看日期</b>；晚做不扣分。</p>' +
        ['Q2', 'Q3', 'Q4', 'Q1'].map(function (k) {
          var Q = S.quests[k], V = (by[k] || []).sort(function (a, b) { return a.p.n - b.p.n; });
          return '<section class="card mt2"><h2 class="black" style="font-size:1.1rem">' + Q.icon + ' ' + k + ' ' + esc(Q.name) + ' <span class="tiny soft">（' + esc(Q.app) + '）</span>' + (Q.ready ? '' : ' <span class="chip">建置中</span>') + '</h2><div class="qv-list mt1">' +
            V.map(function (v) {
              var st = v.ok ? '✅ 完成' : !v.open ? '🔒 先完成：' + esc(v.p.need) : !v.live ? '🔓 可以做了（建置中）' : '🔓 可以做了';
              var inner = '<b>第 ' + v.p.n + ' 次</b>・' + esc(Q.visits[v.p.n - 1]) + '<br><span class="tiny soft">建議第 ' + v.p.w + ' 週' + (v.makeup ? ' · ⏪ 補做' : v.late ? ' · ⏪ 還沒完成' : '') + '</span><br><span class="tiny">' + st + '</span>';
              return v.live && (v.open || v.ok) ? '<a class="qv' + (v.ok ? ' ok' : '') + '" href="quest.html?q=' + k + '&n=' + v.p.n + '">' + inner + '</a>' : '<div class="qv lock">' + inner + '</div>';
            }).join('') + '</div></section>';
        }).join('');
    }

    /* ── 某一次來回 ── */
    function visitNav(D) {
      var V = D.quests.filter(function (x) { return x.p.q === q; }).sort(function (a, b) { return a.p.n - b.p.n; });
      return '<nav class="qv-list" aria-label="三次來回">' + V.map(function (v) {
        var cur = v.p.n === n, label = '<b>' + (v.ok ? '✅ ' : '') + '第 ' + v.p.n + ' 次</b>・' + esc(S.quests[q].visits[v.p.n - 1]) + '<br><span class="tiny soft">建議第 ' + v.p.w + ' 週</span>';
        return (v.open || v.ok) ? '<a class="qv' + (cur ? ' on' : '') + (v.ok ? ' ok' : '') + '" href="quest.html?q=' + q + '&n=' + v.p.n + '"' + (cur ? ' aria-current="page"' : '') + '>' + label + '</a>'
          : '<div class="qv lock' + (cur ? ' on' : '') + '">' + label + '<br><span class="tiny">🔒 ' + esc(v.p.need) + '</span></div>';
      }).join('') + '</nav>';
    }
    function phoneSide(D) {
      return '<div class="phone q-phone ' + CAPSULE.skin() + '" role="group" aria-label="模擬手機：' + esc(D.name) + '"><span class="ph-notch" aria-hidden="true"></span>' +
        '<div class="ph-top"><b>' + esc(D.name) + '</b><span aria-hidden="true">📶 🔋</span></div>' +
        '<div class="ph-m"><span>💾 剩 ' + size(Math.max(0, D.storage.free)) + '</span><span>' + D.storageGB + ' GB</span></div><span class="bar' + (D.storage.full ? ' over' : D.storage.low ? ' warn' : '') + '"><i style="width:' + Math.min(100, D.storage.used / D.storage.total * 100).toFixed(1) + '%"></i></span>' +
        '<div class="ph-m"><span>🧠 RAM ' + fmt(D.ram.used / 1024, 1) + ' GB</span><span>' + S.phone.ramGB + ' GB</span></div><span class="bar' + (D.ram.crash ? ' over' : '') + '"><i style="width:' + Math.min(100, D.ram.used / D.ram.total * 100).toFixed(0) + '%"></i></span>' +
        '<div class="ph-m"><span>🪙 點數</span><span>' + D.points + ' 點</span></div>' +
        '<p class="tiny mt1" style="color:#cbd5e1">故事第 ' + D.week + ' 週 · <a href="mypc.html" style="color:#c7d2fe">📱 我的手機 →</a></p></div>';
    }
    function page() {
      var D = CAPSULE.phone(), Q = S.quests[q], me = D.quests.filter(function (x) { return x.p.q === q && x.p.n === n; })[0];
      if (!Q || !me) { overview(); return; }
      UI.topbar('#topbar', { title: Q.icon + ' ' + q + ' ' + Q.name, kicker: '跨單元任務 · 第 ' + n + ' 次來回 · ' + Q.visits[n - 1] });
      root.innerHTML = '<p class="small"><a class="bold" href="quest.html">← 四條任務</a></p>' + visitNav(D) +
        '<div class="q-layout mt2"><aside class="q-side">' + phoneSide(D) + '</aside><section class="card" id="q-main" aria-live="polite"></section></div>';
      var M = $('#q-main');
      if (!Q.ready) { M.innerHTML = '<p class="note">🚧 這條任務還在建置中（docs/09～11）。先做 Q1 📷 班遊照片吧！</p>'; return; }
      if (!me.open && !me.ok) {
        M.innerHTML = '<h2 class="black" style="font-size:1.15rem">🔒 還沒開放</h2><p class="mt1">先完成：<b>' + esc(me.p.need) + '</b></p>' +
          '<ul class="small mt1">' + me.miss.map(function (g) { return '<li><a class="bold" href="' + esc(CAPSULE.href(g[0], g[1])) + '">' + esc(CAPSULE.levelName(g[0], g[1])) + ' →</a>（現在 ' + CAPSULE.starsOf(g[0], g[1]) + '⭐，要 ' + g[2] + '⭐）</li>'; }).join('') + '</ul>' +
          '<p class="small soft mt1">做完前面的就會開，不看日期；晚做不扣分（docs/18）。</p>';
        return;
      }
      if (me.ok && !G) {
        M.innerHTML = '<h2 class="black" style="font-size:1.15rem">✅ 這一次已經完成了</h2>' + doneSummary(rec(q + '-' + n)) +
          '<div class="row mt2"><button class="btn" type="button" id="again">🔁 再做一次（練習，星星不變）</button>' + nextLink() + '</div>';
        $('#again').onclick = start;
        return;
      }
      start();
    }
    function nextLink() { return n < 3 ? '<a class="btn primary" href="quest.html?q=' + q + '&n=' + (n + 1) + '">前往第 ' + (n + 1) + ' 次 →</a>' : '<a class="btn primary" href="mypc.html">📱 看我的手機 →</a>'; }
    function doneSummary(r) {
      var x = (r && r.extra) || {}, t = x.tree || {}, br = S.tree.filter(function (b) { return t[b.id]; }).map(function (b) { return b.icon + ' ' + b.t + ' ＋' + t[b.id] + ' 節'; });
      var nm = x.names ? Object.keys(x.names).map(function (k) { return '<code>' + esc(x.names[k]) + '</code>'; }).join('、') : '';
      return (br.length ? '<p class="small mt1">🌳 技能樹：' + br.join('、') + '</p>' : '') +
        (nm ? '<p class="small mt1">🎯 你的變數名稱：' + nm + '</p>' : '') +
        (x.planT && x.store ? '<p class="small mt1">💾 你的方案：' + esc(x.planT) + (x.gb ? '、換 256 GB 手機（花 ' + x.spend + ' 點）' : '、不換手機') + '，300 張 ' + size(x.store) + '</p>' : '') +
        (x.planT && x.adds ? '<p class="small mt1">💾 你的格式：' + esc(x.planT) + '，30 段 ' + size(x.adds[0][1]) + '</p>' : '') +
        (x.reason ? '<p class="small mt1">📝 你的理由：' + esc(x.reason) + '</p>' : '') +
        (x.fill ? '<p class="small mt1">✍️ 這次用填空版過關：「📋 演算法」先長半節，之後用完整版再做一次就能補滿。</p>' : '') +
        (x.makeup ? '<p class="small mt1">⏪ 用補做模式完成（② 只做 1 題）。</p>' : '');
    }

    function start() {
      var M = $('#q-main'); M.innerHTML = '<p class="soft">連線到驗證伺服器…</p>';
      var r1 = rec(q + '-1'), hand = n > 1 && r1 && r1.extra && (r1.extra.hand || r1.extra.photos);
      API.call('qs', { q: q, n: n, who: STORE.me(), wallet: wallet(), hand: hand || null, cos: CAPSULE.phone().cosSpent || 0 }).then(function (r) {
        R = r; G = { s: 0, hearts: r.hearts, hand: 0, t0: Date.now(), done: [], repair: false };
        draw();
      }, function (e) {
        if (e && e.err === 'locked') { M.innerHTML = '<p class="note bad">🔒 伺服器說前面的還沒完成（或收據對不上）：' + esc((e.need || []).join('、')) + '。先回去把它完成吧。</p>'; return; }
        M.innerHTML = (e && e.err === 'offline'
          ? '<p class="note bad">📴 連不上驗證伺服器（可能沒網路，或學校網路擋住了）。</p><p class="small mt1">跨單元任務的題目和答案都放在伺服器上（評分與防弊），所以<b>一定要連線才能做</b>，沒有練習模式。其他單元可以先用練習模式。請檢查網路後再試一次，或跟老師說。</p>'
          : '<p class="note bad">⚠️ ' + esc(API.msg(e)) + '</p><p class="small soft mt1">跨單元任務一定要連上驗證伺服器才能做。</p>') +
          '<div class="row mt1"><button class="btn" type="button" id="retry">再試一次</button></div>';
        $('#retry').onclick = function () { API.retry(); start(); };
      });
    }

    /* ── 外框：❤️、步驟、游標、回饋 ── */
    function draw() {
      var M = $('#q-main'), st = R.steps[G.s];
      if (!st) { finish(); return; }
      M.innerHTML = '<div class="row between"><h2 class="black" style="margin:0;font-size:1.15rem">' + esc(R.title) + '</h2><span><span id="q-rep"></span> <span class="q-hearts" id="q-hearts"></span></span></div>' +
        '<div class="q-steps mt1" aria-label="運算思維步驟">' + R.steps.map(function (x, i) { return '<span class="q-stp' + (i < G.s ? ' ok' : i === G.s ? ' on' : '') + '">' + esc(x.mark) + '</span>'; }).join('') + '</div>' +
        (R.makeup && G.s === 0 ? '<p class="note small mt1">⏪ <b>補做模式</b>：你比建議的週次晚了兩週以上，② 手動做只要做 1 題就好，其他步驟和星星都一樣。</p>' : '') +
        '<div class="q-cursor"><div class="q-av" aria-hidden="true"><span>' + esc((S.guide && S.guide.icon) || '🖱️') + '</span></div><div class="q-say"><b class="q-who">' + esc((S.guide && S.guide.name) || '游標') + '</b>' + (G.s === 0 && !G.introDone ? R.intro + '<br>' : '') + st.say + '</div></div>' +
        '<div id="q-demo"></div><div id="q-body"></div><div id="q-fb" class="mt2" aria-live="polite"></div>';
      G.introDone = true;
      hud();
      (TYPES[st.type] || function () { $('#q-body').textContent = '（這種步驟還不支援）'; })(st);
    }
    function hud() {
      var h = $('#q-hearts'); if (!h) return;
      h.textContent = G.repair ? '' : '❤️'.repeat(G.hearts) + '🤍'.repeat(Math.max(0, 3 - G.hearts));
      h.setAttribute('aria-label', '愛心 ' + G.hearts + ' 顆');
      $('#q-rep').innerHTML = (G.repair ? '<span class="q-repair">🩹 修復站 · 不扣心</span>' : '') + (G.repair && G.demoOk ? ' <button type="button" class="btn sm" id="q-demo-btn">👀 看一次示範</button>' : '');
      var d = $('#q-demo-btn'); if (d) d.onclick = demo;
    }
    /* 👀 看一次示範（修復站第 2 次起，docs/18）：換一組數字把這一步做一遍，看完再用自己的數字做 */
    function demo() {
      var box = $('#q-demo'); if (!box) return;
      box.innerHTML = '<p class="small soft">載入示範…</p>';
      API.call('qh', { run: R.run, what: 'demo' }).then(function (r) {
        var D = r.demo || {};
        box.innerHTML = '<div class="note q-demo"><div class="row between"><b>' + esc(D.title || '👀 示範') + '</b><button type="button" class="btn sm" id="q-demo-x">收起</button></div><ol class="q-req mt1">' +
          (D.lines || []).map(function (t) { return '<li>' + tok(t) + '</li>'; }).join('') + '</ol></div>';
        $('#q-demo-x').onclick = function () { box.innerHTML = ''; };
      }, function (e) { box.innerHTML = '<p class="note bad small">⚠️ ' + esc(API.msg(e)) + '</p>'; });
    }
    function fb(html, kind) { var f = $('#q-fb'); if (f) f.innerHTML = html ? '<div class="note ' + (kind || '') + '">' + html + '</div>' : ''; }
    /* 送出一步：回傳 Promise（伺服器的結果）；統一處理 ❤️、修復站、下一步 */
    function send(v, k) {
      return API.call('qq', { run: R.run, s: G.s, k: k || 0, v: v }).then(function (r) {
        G.hearts = r.hearts;
        if (r.repair) { G.repair = true; }
        if (r.demo && !G.demoOk) { G.demoOk = true; setTimeout(hud, 0); }
        if (r.next) R.steps[G.s + 1] = r.next;   // 下一步的題目（有些要用到這一步的結果）
        hud();
        if (r.repairDone) { repaired(); return null; }
        return r;
      }, function (e) {
        if (e && (e.err === 'dead' || e.err === 'run-expired')) { fb('⚠️ ' + esc(API.msg(e)) + ' <button class="btn sm" type="button" id="q-re">重新開始這一次</button>', 'bad'); $('#q-re').onclick = start; return null; }
        fb('⚠️ ' + esc(API.msg(e)), 'bad'); return null;
      });
    }
    function repaired() {
      $('#q-body').innerHTML = '';
      fb('🩹 <b>修好了！</b>卡住的那一步你已經會了。❤️ 用完的這一局到這裡結束，重新開始一次就能拿到 ⭐（數字和剛剛一樣）。<div class="row mt1"><button class="btn go" type="button" id="q-re">🔁 重新開始這一次</button></div>', 'ok');
      $('#q-re').onclick = start;
    }
    function heartNote(r) { return r && r.repair ? '（❤️ 用完了，進入 🩹 修復站：把這一步做完，不再扣心）' : ''; }
    function next(delay) { setTimeout(function () { G.s++; draw(); }, delay == null ? 900 : delay); }

    /* ── 各種步驟 ── */
    var TYPES = {};
    var TOTAL = { photo: [300, '張照片', '張'], bin: [280, '天', '天'], msg: [30, '則留言', '則'], wav: [30, '段錄音', '段'] };
    /* 依序點進格子（拆解、排積木；⤷＝放在「重複／如果」裡面的積木；積木用語和單元二一樣） */
    TYPES.order = function (st) {
      var cards = st.cards.map(function (c, i) { return { i: i, t: tok(c.t), k: c.k, in: c.in }; });
      var slots = new Array(st.n).fill(null), pool = shuffle(cards), bad = -1;
      function cls(c) { return (st.blocks ? ' blk ' + ({ ask: 'ask', var: 'var', look: 'look', ctl: 'ctl' }[c.k] || '') : '') + (c.in ? ' q-in' : ''); }
      function paint() {
        $('#q-body').innerHTML = '<p>' + st.prompt + '</p><div class="q-slots">' + slots.map(function (c, i) {
          return '<button type="button" class="q-slot' + (c ? ' filled' : '') + (bad === i ? ' bad' : '') + (c ? cls(c) : '') + '" data-i="' + i + '"><span class="n" aria-hidden="true">' + (i + 1) + '</span><span class="sr-only">第 ' + (i + 1) + ' 格：</span>' + (c ? esc(c.t) + '<span class="sr-only">（點一下拿回來）</span>' : '<span class="empty">點下面的卡片放進來</span>') + '</button>';
        }).join('') + '</div><div class="q-pool">' + pool.map(function (c, j) { return slots.indexOf(c) >= 0 ? '' : '<button type="button" class="pick' + cls(c) + '" data-p="' + j + '">' + esc(c.t) + '</button>'; }).join('') + '</div>' +
          '<div class="row mt2"><button class="btn go" type="button" id="q-chk"' + (slots.indexOf(null) >= 0 ? ' disabled' : '') + '>✅ 檢查順序</button></div>';
        root.querySelectorAll('.q-slot').forEach(function (b) { b.onclick = function () { slots[+b.dataset.i] = null; bad = -1; fb(''); paint(); }; });
        root.querySelectorAll('.q-pool .pick').forEach(function (b) { b.onclick = function () { var k = slots.indexOf(null); if (k < 0) return; slots[k] = pool[+b.dataset.p]; bad = -1; fb(''); paint(); }; });
        $('#q-chk').onclick = function () {
          send(slots.map(function (c) { return c.i; })).then(function (r) {
            if (!r) return;
            if (r.ok) { fb(st.ok || '對！', 'ok'); next(st.ok && st.ok.length > 40 ? 1800 : 900); return; }
            bad = r.bad; fb('第 ' + (r.bad + 1) + ' 格不對（前面的格子留著，從這一格重排）。' + esc(r.hint || '') + heartNote(r), 'bad'); slots = slots.map(function (c, i) { return i < r.bad ? c : null; }); pool = shuffle(cards); paint();
          });
        };
      }
      paint();
    };

    /* ── ② 手動做：四種題目共用的流程（計時、送出、答錯換一題、做完顯示花了多久）── */
    function calcBox() {
      return '<div class="q-calc"><label for="q-calc">🧮 計算機</label><input class="input" id="q-calc" placeholder="例如 44100*16*2*60/8" autocomplete="off"><span id="q-calc-out" class="bold"></span></div>';
    }
    function bindCalc() {
      var c = $('#q-calc'); if (!c) return;
      c.oninput = function () {
        var s = this.value.replace(/×/g, '*').replace(/÷/g, '/'), o = $('#q-calc-out');
        if (!/^[\d+\-*/().\s]*$/.test(s) || !s.trim()) { o.textContent = ''; return; }
        try { var x = Function('"use strict";return (' + s + ')')(); o.textContent = isFinite(x) ? '＝ ' + fmt(x, 4) : ''; } catch (e) { o.textContent = ''; }
      };
    }
    function handStep(st, H) {
      var k = st.k || 0, item = st.item, tick = null, hint = '', T = TOTAL[st.kind] || TOTAL.photo;
      function paint() {
        $('#q-body').innerHTML = '<p class="bold">✍️ <b>手動做</b>：第 ' + (k + 1) + ' ／ ' + st.n + ' ' + T[2] + ' <span class="q-clock" id="q-clk"></span></p>' + H.body(item) +
          (hint ? '<div class="note mt1 small">💡 ' + hint + '</div>' : '');
        var t0 = Date.now();
        clearInterval(tick); tick = setInterval(function () { var c = document.getElementById('q-clk'); if (!c) { clearInterval(tick); return; } c.textContent = '⏱️ ' + mmss(G.hand + (Date.now() - t0) / 1000); }, 500);
        bindCalc(); if (H.bind) H.bind(item);
        root.querySelectorAll('#q-body input.q-enter').forEach(function (x) { x.onkeydown = function (e) { if (e.key === 'Enter') $('#q-ok').click(); }; });
        $('#q-ok').onclick = function () {
          var v = H.read(item);
          if (v && v.err) { fb(v.err, 'warn'); return; }
          send(v).then(function (r) {
            if (!r) return;
            if (r.ok) {
              G.hand += (Date.now() - t0) / 1000; clearInterval(tick);
              fb('答對了：' + esc(r.why), 'ok'); G.done = r.done || G.done;
              if (r.step > G.s) {   // 3 題都做完
                var nx = R.steps[G.s + 1];
                if (nx && nx.type === 'zip') { next(); return; }
                setTimeout(function () {
                  $('#q-body').innerHTML = '<div class="q-vsum"><div class="card"><span class="small soft">你做 ' + st.n + ' ' + T[2] + '花了</span><b>' + mmss(G.hand) + '</b></div><div class="card"><span class="small soft">' + T[0] + ' ' + T[2] + '大約要</span><b>' + mmss(G.hand / st.n * T[0]) + '</b></div></div>' +
                    '<p class="mt2">😵 ' + (st.after || '') + '先別急，看看這 ' + st.n + ' 次有什麼<b>一樣的地方</b>。</p><div class="row"><button class="btn go" type="button" id="q-nx">下一步 →</button></div>';
                  fb(''); $('#q-nx').onclick = function () { next(0); };
                }, 1100);
                return;
              }
              k++; item = r.item; hint = ''; H.reset && H.reset(); setTimeout(function () { fb(''); paint(); }, 900); return;
            }
            item = r.item; hint = r.hint; H.reset && H.reset(); fb('不對喔，換一' + (st.kind === 'photo' ? '張照片' : st.kind === 'bin' ? '個數字' : st.kind === 'msg' ? '則留言' : '段錄音') + '再試一次。' + heartNote(r), 'bad'); paint();
          });
        };
        var f = root.querySelector('#q-body input'); if (f) f.focus();
      }
      paint();
    }
    function readNum(sel, msg) { var raw = $(sel).value.trim(); return !raw || isNaN(parseFloat(raw.replace(/,/g, ''))) ? null : raw; }
    /* 📷 照片：沒壓縮的 MB */
    TYPES.photos = function (st) {
      function thumb(p) { return ' q-thumb' + (p[0] === p[1] ? ' sq' : p[0] / p[1] > 1.5 ? ' wide' : '') + (p[2] === 8 ? ' c8' : ''); }
      handStep(st, {
        body: function (photo) {
          return '<div class="q-photo"><div class="' + thumb(photo) + '" aria-hidden="true"></div><dl class="q-kv"><dt>寬</dt><dd>' + photo[0] + ' 像素</dd><dt>高</dt><dd>' + photo[1] + ' 像素</dd><dt>量化</dt><dd>' + (photo[2] === 8 ? '灰階 8 位元' : '全彩 24 位元（RGB 各 8）') + '</dd></dl></div>' +
            '<div class="q-ans"><label for="q-in" class="bold">沒有壓縮時多大？</label><input class="input q-enter" id="q-in" inputmode="decimal" autocomplete="off"> <b>MB</b><button class="btn go" type="button" id="q-ok">確認</button></div>' +
            '<p class="small soft">四捨五入到小數第一位。</p>' + calcBox();
        },
        read: function () { var v = readNum('#q-in'); return v == null ? { err: '先輸入一個數字。' } : v; }
      });
    };
    /* 🔢 天數：課本的短除法（一直 ÷ 2，寫商數和餘數），最後點亮 8 個圓點 */
    TYPES.bin = function (st) {
      var W = st.width || 8, rows, bits;
      function reset() { rows = [{ q: '', r: null }]; bits = new Array(W).fill(0); }
      reset();
      function divd(i, item) { return i === 0 ? item[0] : rows[i - 1].q; }
      function grid(item) {
        return '<table class="q-div"><caption class="sr-only">短除法</caption><tbody>' + rows.map(function (x, i) {
          return '<tr><td class="q-two">2 )</td><td class="q-dd" id="q-dd-' + i + '">' + esc(divd(i, item) === '' ? '?' : divd(i, item)) + '</td><td class="q-nw">商</td><td><input class="input q-qi" data-i="' + i + '" inputmode="numeric" autocomplete="off" aria-label="第 ' + (i + 1) + ' 次的商數" value="' + esc(x.q) + '"></td>' +
            '<td>餘</td><td><button type="button" class="pick q-ri" data-i="' + i + '" aria-label="第 ' + (i + 1) + ' 次的餘數：' + (x.r == null ? '還沒填' : x.r) + '（點一下切換 0／1）">' + (x.r == null ? '?' : x.r) + '</button></td></tr>';
        }).join('') + '</tbody></table>' +
          '<div class="row mt1"><button type="button" class="btn sm" id="q-add">＋ 再除一次</button><button type="button" class="btn sm" id="q-del"' + (rows.length < 2 ? ' disabled' : '') + '>－ 刪掉最後一行</button></div>';
      }
      handStep(st, {
        reset: reset,
        body: function (item) {
          return '<div class="q-widget"><span class="small soft">📱 主畫面小工具：離畢業還有</span><b class="q-day">' + item[0] + ' 天</b></div>' +
            '<p class="small mt1">每一行都是「上面的數 ÷ 2」：寫下商數和餘數，一直除到商數是 0；餘數點一下會在 0 和 1 之間切換。</p>' + grid(item) +
            '<p class="bold mt2">把 ' + W + ' 個圓點點亮（亮＝1、暗＝0；從左到右、從上到下，第 1 個是最高位）</p><div class="q-dots big" role="group" aria-label="' + W + ' 個圓點">' +
            bits.map(function (b, i) { return '<button type="button" class="q-dot' + (b ? ' on' : '') + '" data-i="' + i + '" aria-pressed="' + !!b + '" aria-label="第 ' + (i + 1) + ' 個圓點"></button>'; }).join('') + '</div>' +
            '<p class="small soft" id="q-bitstr">' + bits.join('') + '</p><div class="row mt1"><button class="btn go" type="button" id="q-ok">確認</button></div>';
        },
        bind: function (item) {
          var redraw = function () { var g = root.querySelector('.q-div'), add = $('#q-add').parentNode, tmp = document.createElement('div'); tmp.innerHTML = grid(item); g.replaceWith(tmp.firstChild); add.replaceWith(tmp.lastChild); TYPES.bin.bindGrid(); };
          TYPES.bin.bindGrid = function () {
            root.querySelectorAll('.q-qi').forEach(function (x) { x.oninput = function () { var i = +x.dataset.i; rows[i].q = x.value.trim(); var d = document.getElementById('q-dd-' + (i + 1)); if (d) d.textContent = rows[i].q || '?'; }; });
            root.querySelectorAll('.q-ri').forEach(function (b) { b.onclick = function () { var i = +b.dataset.i; rows[i].r = rows[i].r === 0 ? 1 : 0; b.textContent = rows[i].r; b.setAttribute('aria-label', '第 ' + (i + 1) + ' 次的餘數：' + rows[i].r + '（點一下切換 0／1）'); }; });
            $('#q-add').onclick = function () { if (rows.length >= 12) return; rows.push({ q: '', r: null }); redraw(); var l = root.querySelectorAll('.q-qi'); l[l.length - 1].focus(); };
            $('#q-del').onclick = function () { if (rows.length > 1) { rows.pop(); redraw(); } };
          };
          TYPES.bin.bindGrid();
          root.querySelectorAll('.q-dot').forEach(function (b) { b.onclick = function () { var i = +b.dataset.i; bits[i] = bits[i] ? 0 : 1; b.classList.toggle('on', !!bits[i]); b.setAttribute('aria-pressed', !!bits[i]); $('#q-bitstr').textContent = bits.join(''); }; });
        },
        read: function () {
          if (rows.some(function (x) { return x.q === '' || x.r == null; })) return { err: '每一行的商數和餘數都要填（餘數點一下會出現 0／1）。' };
          if (rows[rows.length - 1].q !== '0') return { err: '還沒除完：要一直除到<b>商數是 0</b>（按「＋ 再除一次」）。' };
          return { rows: rows.map(function (x) { return [x.q, x.r]; }), bits: bits.join('') };
        }
      });
    };
    /* 💬 留言：Big-5、Unicode 各幾個 Byte */
    TYPES.msg = function (st) {
      handStep(st, {
        body: function (s) {
          return '<div class="q-chat"><span class="small soft">💬 畢業留言</span><div class="q-bubble" aria-label="留言：' + esc(s) + '">' + Array.from(String(s)).map(function (c) { return '<span class="q-ch">' + esc(c) + '</span>'; }).join('') + '</div></div>' +
            '<div class="q-ans"><label for="q-b5" class="bold">Big-5</label><input class="input q-enter" id="q-b5" inputmode="numeric" autocomplete="off"> <b>Byte</b></div>' +
            '<div class="q-ans"><label for="q-uni" class="bold">Unicode</label><input class="input q-enter" id="q-uni" inputmode="numeric" autocomplete="off"> <b>Byte</b><button class="btn go" type="button" id="q-ok">確認</button></div>' +
            '<p class="small soft">一格一個字。課本 1-2：Big-5 中文 2 Byte、英文字母和數字 1 Byte；Unicode 常以 16 位元（2 Byte）表示 1 個字元。</p>';
        },
        read: function () { var a = readNum('#q-b5'), b = readNum('#q-uni'); return a == null || b == null ? { err: 'Big-5 和 Unicode 兩格都要填。' } : { b5: a, uni: b }; }
      });
    };
    /* 🎙️ 錄音：幾個 Byte、有沒有超過上限 */
    TYPES.wav = function (st) {
      var over = null;
      handStep(st, {
        reset: function () { over = null; },
        body: function (p) {
          return '<div class="q-photo"><div class="q-rec" aria-hidden="true">🎙️</div><dl class="q-kv"><dt>取樣頻率</dt><dd>' + p[0] + ' Hz</dd><dt>量化</dt><dd>' + p[1] + ' 位元</dd><dt>通道</dt><dd>' + (p[2] === 1 ? '單聲道' : '雙聲道（立體聲）') + '</dd><dt>長度</dt><dd>' + p[3] + ' 秒</dd></dl></div>' +
            '<div class="q-ans"><label for="q-in" class="bold">沒有壓縮（WAV）時多大？</label><input class="input q-enter" id="q-in" inputmode="numeric" autocomplete="off"> <b>Byte</b></div>' +
            '<p class="bold mt1">上限每段 ' + fmt(st.limit) + ' Byte：</p><div class="q-opts" role="group" aria-label="有沒有超過上限"><button type="button" class="pick' + (over === true ? ' on' : '') + '" data-o="1" aria-pressed="' + (over === true) + '">⚠️ 超過上限</button><button type="button" class="pick' + (over === false ? ' on' : '') + '" data-o="0" aria-pressed="' + (over === false) + '">✅ 沒有超過</button></div>' +
            '<div class="row mt1"><button class="btn go" type="button" id="q-ok">確認</button></div>' + calcBox();
        },
        bind: function () { root.querySelectorAll('[data-o]').forEach(function (b) { b.onclick = function () { over = b.dataset.o === '1'; root.querySelectorAll('[data-o]').forEach(function (x) { var on = (x.dataset.o === '1') === over; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); }; }); },
        read: function () { var a = readNum('#q-in'); if (a == null) return { err: '先輸入幾個 Byte。' }; if (over == null) return { err: '再選一下：有沒有超過上限？' }; return { bytes: a, over: over }; }
      });
    };
    /* 看懂壓縮：照片（JPEG）／錄音（MP3） */
    TYPES.zip = function (st) {
      var ps = st.items, ask = ps[st.ask], wav = st.kind === 'wav', T = TOTAL[st.kind] || TOTAL.photo;
      $('#q-body').innerHTML = (wav
        ? '<p class="bold">🎙️ 錄音機 App 的檔案列表</p><table class="q-cmp"><thead><tr><th>錄音</th><th>✍️ WAV（沒壓縮）</th><th>🎵 存成 MP3</th></tr></thead><tbody>' +
          ps.map(function (p) { return '<tr><td>' + p[0] + ' Hz／' + p[1] + ' 位元／' + (p[2] === 1 ? '單' : '雙') + '聲道／' + p[3] + ' 秒</td><td>' + fmt(wavBytes(p) / 1024) + ' KB</td><td>' + (p === ask ? '❓' : fmt(st.mp3KB * p[3], 0) + ' KB') + '</td></tr>'; }).join('') + '</tbody></table>'
        : '<p class="bold">🖼️ 相簿 App 裡的「檔案大小」</p><table class="q-cmp"><thead><tr><th>照片</th><th>✍️ 公式算的（沒壓縮）</th><th>🖼️ 相簿實際存的</th></tr></thead><tbody>' +
          ps.map(function (p) { return '<tr><td>' + p[0] + ' × ' + p[1] + (p[2] === 8 ? '（灰階）' : '') + '</td><td>' + fmt(mbOf(p)) + ' MB</td><td>' + (p === ask ? '❓' : fmt(mbOf(p) / st.zip, 2) + ' MB') + '</td></tr>'; }).join('') + '</tbody></table>') +
        '<div class="note mt2 small">' + st.note + '</div>' +
        '<div class="q-ans"><label for="q-in" class="bold">' + (wav ? ask[3] + ' 秒這段存成 MP3，大約幾 KB？' : ask[0] + ' × ' + ask[1] + ' 這張，壓縮後大約幾 MB？') + '</label><input class="input" id="q-in" inputmode="decimal" autocomplete="off"> <b>' + (wav ? 'KB' : 'MB') + '</b><button class="btn go" type="button" id="q-ok">確認</button></div>';
      $('#q-in').onkeydown = function (e) { if (e.key === 'Enter') $('#q-ok').click(); };
      $('#q-ok').onclick = function () {
        var raw = $('#q-in').value.trim(); if (!raw) { fb('先輸入一個數字。', 'warn'); return; }
        send(raw).then(function (r) {
          if (!r) return;
          if (!r.ok) { fb(esc(r.hint) + heartNote(r), 'bad'); return; }
          fb('對！' + esc(r.why), 'ok');
          setTimeout(function () {
            $('#q-body').innerHTML = '<div class="q-vsum"><div class="card"><span class="small soft">你算 3 ' + T[2] + '花了</span><b>' + mmss(G.hand) + '</b></div><div class="card"><span class="small soft">' + T[0] + ' ' + T[2] + '大約要</span><b>' + mmss(G.hand / 3 * T[0]) + '</b></div></div>' +
              '<p class="mt2">😵 ' + (wav ? '全班 30 段，每個人手機的錄音設定都不一樣……' : '一天都算不完……') + '先別急，看看這 3 次計算有什麼<b>一樣的地方</b>。</p><div class="row"><button class="btn go" type="button" id="q-nx">下一步 →</button></div>';
            fb(''); $('#q-nx').onclick = function () { next(0); };
          }, 1100);
        });
      };
    };
    /* 找規律／做決定：複選或單選（one）；選錯的選項有自己的回饋 */
    TYPES.multi = function (st) {
      var k = 0;
      function paint() {
        var x = st.qs[k], sel = {};
        $('#q-body').innerHTML = '<p>' + (st.mark.indexOf('③') === 0 ? '🔍 <b>找規律</b>' : '🤔') + '（' + (k + 1) + '／' + st.qs.length + '）：' + x.q + '</p><div class="q-opts' + (st.one ? ' q-one' : '') + '" role="group">' +
          x.o.map(function (o, i) { return '<button type="button" class="pick" data-i="' + i + '" aria-pressed="false">' + esc(o) + '</button>'; }).join('') +
          '</div><div class="row mt2"><button class="btn go" type="button" id="q-chk">✅ 確認</button></div>';
        root.querySelectorAll('.q-opts .pick').forEach(function (b) {
          b.onclick = function () {
            if (st.one) { sel = {}; root.querySelectorAll('.q-opts .pick').forEach(function (y) { y.classList.remove('on'); y.setAttribute('aria-pressed', 'false'); }); }
            sel[b.dataset.i] = !sel[b.dataset.i]; b.classList.toggle('on', !!sel[b.dataset.i]); b.setAttribute('aria-pressed', !!sel[b.dataset.i]);
          };
        });
        $('#q-chk').onclick = function () {
          var v = Object.keys(sel).filter(function (i) { return sel[i]; }).map(Number);
          if (!v.length) { fb('先選一個。', 'warn'); return; }
          send(v, k).then(function (r) {
            if (!r) return;
            if (!r.ok) {
              fb((r.fbs && r.fbs.length ? '<ul class="q-req">' + r.fbs.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '') + (r.miss ? '還有 ' + r.miss + ' 個該做的沒選。' : '') + esc(r.hint || '') + heartNote(r), 'bad'); paint(); return;
            }
            fb(r.why, 'ok'); k++;
            if (k >= st.qs.length) {
              if ((r.why || '').length > 120) { $('#q-body').innerHTML = '<div class="row mt1"><button class="btn go" type="button" id="q-nx">下一步 →</button></div>'; $('#q-nx').onclick = function () { fb(''); next(0); }; }
              else next(1800);
            } else setTimeout(function () { fb(''); paint(); }, 1200);
          });
        };
      }
      paint();
    };
    /* 算一算：一題一題填數字（或一串 0／1） */
    TYPES.num = function (st) {
      var k = 0;
      function paint() {
        var x = st.qs[k];
        $('#q-body').innerHTML = '<p>🧮（' + (k + 1) + '／' + st.qs.length + '）' + x.q + '</p><div class="q-ans"><label class="sr-only" for="q-in">答案</label><input class="input' + (x.bits ? ' q-bits' : '') + '" id="q-in" ' + (x.bits ? 'maxlength="' + (x.bits + 8) + '" spellcheck="false"' : 'inputmode="decimal"') + ' autocomplete="off"> <b>' + esc(x.unit) + '</b><button class="btn go" type="button" id="q-ok">確認</button></div>';
        $('#q-in').onkeydown = function (e) { if (e.key === 'Enter') $('#q-ok').click(); };
        $('#q-in').focus();
        $('#q-ok').onclick = function () {
          var raw = $('#q-in').value.trim(); if (!raw) { fb('先輸入答案。', 'warn'); return; }
          if (x.bits && !/^[01\s]+$/.test(raw)) { fb('只能填 0 和 1。', 'warn'); return; }
          send(raw, k).then(function (r) {
            if (!r) return;
            if (!r.ok) { fb(esc(r.hint || '再算一次。') + heartNote(r), 'bad'); return; }
            fb(r.why || '對！', 'ok'); k++;
            if (k >= st.qs.length) next(1800); else setTimeout(function () { fb(''); paint(); }, 1200);
          });
        };
      }
      paint();
    };
    /* 分類：分到幾個籃子（抽象化三類、五大單元、雲端分工） */
    TYPES.sort3 = function (st) {
      var pick = {}, wrong = [];
      function paint() {
        $('#q-body').innerHTML = '<p>' + st.prompt + '</p><div class="q-bk">' + st.items.map(function (t, i) {
          return '<div class="q-bk-row' + (wrong.indexOf(i) >= 0 ? ' bad' : '') + '"><span class="it">' + esc(t) + '</span><div class="q-opts" role="group" aria-label="' + esc(t) + '">' +
            st.buckets.map(function (b) { return '<button type="button" class="pick' + (pick[i] === b[0] ? ' on' : '') + '" data-i="' + i + '" data-b="' + b[0] + '" aria-pressed="' + (pick[i] === b[0]) + '">' + esc(b[1]) + '</button>'; }).join('') + '</div></div>';
        }).join('') + '</div><div class="row"><button class="btn go" type="button" id="q-chk">✅ 分好了</button></div>';
        root.querySelectorAll('.q-bk .pick').forEach(function (b) { b.onclick = function () { pick[b.dataset.i] = b.dataset.b; wrong = wrong.filter(function (x) { return x !== +b.dataset.i; }); paint(); }; });
        $('#q-chk').onclick = function () {
          var miss = st.items.filter(function (_, i) { return !pick[i]; }).length;
          if (miss) { fb('還有 ' + miss + ' 個沒分。', 'warn'); return; }
          send(pick).then(function (r) {
            if (!r) return;
            if (r.ok) { fb(r.why || '分好了！', 'ok'); next(r.why ? 1800 : 900); return; }
            wrong = r.wrong || []; fb('有 ' + wrong.length + ' 個分錯了（紅框）。' + esc(r.hint) + heartNote(r), 'bad'); paint();
          });
        };
      }
      paint();
    };
    /* 取變數名稱（檢查寫法，不扣心） */
    TYPES.names = function (st) {
      $('#q-body').innerHTML = '<div class="q-names">' + st.fields.map(function (f) { return '<label class="field">' + esc(f[1]) + '<input id="q-nm-' + f[0] + '" placeholder="例如 ' + esc(f[2]) + '" autocomplete="off" spellcheck="false" style="font-family:ui-monospace,Consolas,monospace"></label>'; }).join('') +
        '</div><div class="row mt2"><button class="btn go" type="button" id="q-chk">✅ 確認名稱</button></div>';
      $('#q-chk').onclick = function () {
        var v = {}; st.fields.forEach(function (f) { v[f[0]] = $('#q-nm-' + f[0]).value.trim(); });
        send(v).then(function (r) {
          if (!r) return;
          if (!r.ok) { fb('🌐 ' + esc(r.warn || '再檢查一下名稱。'), 'warn'); return; }
          G.names = v;
          $('#q-body').innerHTML = '<p>' + (r.after || '') + '</p><div class="q-formula">' + esc(r.formula) + '</div><div class="row mt2"><button class="btn go" type="button" id="q-nx">完成這一次 ✅</button></div>';
          fb(''); $('#q-nx').onclick = function () { next(0); };
        });
      };
    };
    /* 寫 Python＋測試（程式在瀏覽器跑，輸出送伺服器比對） */
    var pyBoot = null;
    function bootPy(cb) {
      if (!pyBoot) {
        PYRUN.onStatus(function (s) { var el = document.getElementById('q-pyst'); if (el) el.textContent = s === 'ready' ? '🟢 Python 準備好了' : s === 'fail' ? '🔴 Python 載入失敗（網路擋住 CDN？）' : '⏳ 正在載入 Python（第一次約 5～15 秒）…'; });
        pyBoot = PYRUN.init(C.PYODIDE_URL);
      } else { var st = document.getElementById('q-pyst'); if (st) st.textContent = '🟢 Python 準備好了'; }
      pyBoot.then(cb || function () {}, function () {});
      return pyBoot;
    }
    function appPart() { return S.parts.filter(function (p) { return p.kind === 'app' && p.q === q; })[0] || { icon: '📦', name: 'App' }; }
    TYPES.code = function (st) {
      var key = st.key || 'code', from = st.from ? rec(st.from) : null, mine = rec(q + '-' + n);
      var code = STORE.draft(codeKey(key)) || (mine && key === 'code' && mine.code) || (from && from.code) || tok(st.start), t0 = st.tests[0].in, A = appPart();
      $('#q-body').innerHTML = '<div class="note small">積木對照：<b>詢問…並等待</b> → <code>input()</code>　<b>變數…設為</b> → <code>=</code>　<b>說出</b> → <code>print()</code>　<b>×</b> → <code>*</code>　<b>÷</b> → <code>/</code>' +
          (st.kind === 'bin' ? '　<b>除以 2 的餘數</b> → <code>% 2</code>　<b>無條件捨去 (÷ 2)</b> → <code>// 2</code>　<b>字串組合</b> → <code>+</code>（數字先用 <code>str()</code>）　<b>重複 ( ) 次</b> → <code>while</code>' : '') +
          (st.kind === 'wav' ? '　<b>如果 < > 那麼</b> → <code>if …:</code>' : '') + '</div>' +
        '<label class="sr-only" for="q-ed">我的程式</label><textarea class="q-ed mt1" id="q-ed" spellcheck="false"></textarea>' +
        '<div class="q-trial mt1" style="grid-template-columns:repeat(' + Math.min(4, st.ins.length) + ',minmax(0,1fr))">' + st.ins.map(function (l, i) { return '<label>' + esc(l) + '<input class="input" id="q-t' + i + '" value="' + esc(t0[i]) + '"></label>'; }).join('') + '</div>' +
        '<div class="row mt1"><button class="btn primary" type="button" id="q-run">▶ 試跑</button><button class="btn go" type="button" id="q-test">🧪 測試我的 App</button><span class="small soft" id="q-pyst"></span></div>' +
        '<pre class="console mt1" id="q-con" aria-live="polite">（輸出會顯示在這裡）</pre><div id="q-res"></div>';
      var ed = $('#q-ed'); ed.value = code;
      ed.addEventListener('input', function () { STORE.draft(codeKey(key), ed.value); });
      ed.addEventListener('keydown', function (e) { if (e.key !== 'Tab' || e.shiftKey) return; e.preventDefault(); var a = ed.selectionStart; ed.setRangeText('    ', a, ed.selectionEnd, 'end'); STORE.draft(codeKey(key), ed.value); });
      bootPy();
      $('#q-run').onclick = function () {
        var ins = st.ins.map(function (_, i) { return $('#q-t' + i).value.trim(); });
        $('#q-con').textContent = '執行中…';
        bootPy(function () {
          PYRUN.run(ed.value, ins, { seed: 116 }).then(function (r) {
            $('#q-con').textContent = PYRUN.transcript(r.events) || '（沒有輸出）';
            if (r.timeout) fb('程式停不下來（超過 3 秒），檢查有沒有不會結束的迴圈（while 的條件會不會變成 False？）。', 'bad');
            else if (r.need) fb('程式要的輸入比 ' + st.ins.length + ' 個多：這個 App 只要問' + st.ins.join('、') + '。', 'warn');
            else if (r.error) { var x = PYRUN.explain(r.error, ed.value) || {}; fb('<b>' + esc(x.title || r.error.type) + '</b>' + (x.line ? '（第 ' + x.line + ' 行）' : '') + (x.tip ? '<div class="small mt1">' + esc(x.tip) + '</div>' : ''), 'bad'); }
            else fb('');
          });
        });
      };
      $('#q-test').onclick = function () {
        var src = ed.value, outs = [], feats = null, chain = Promise.resolve();
        $('#q-res').innerHTML = '<p class="small soft">測試中…</p>';
        bootPy(function () {
          st.tests.forEach(function (t, i) {
            chain = chain.then(function () { return PYRUN.run(src, t.in, { seed: 116 + i }).then(function (r) { feats = feats || r.features; outs.push({ events: r.events, err: !!(r.error || r.need || r.timeout) }); }); });
          });
          chain.then(function () { return send({ outs: outs, feats: feats }); }).then(function (r) {
            if (!r) return;
            var hid = 0;
            $('#q-res').innerHTML = '<table class="q-cmp mt1"><thead><tr><th>測資</th><th>✍️ 正確答案</th><th>🤖 App 算的</th><th>結果</th></tr></thead><tbody>' +
              r.rows.map(function (x, i) {
                var t = st.tests[i], h = x.hidden, label = h ? '🙈 隱藏測資 ' + (++hid) : esc(t.label);
                return '<tr><td>' + label + '</td><td>' + (h ? '—' : esc(x.want)) + '</td><td>' + (h ? (x.pass ? '（對）' : '（不對）') : x.got == null ? '沒算出來' : esc(x.got)) + '</td><td class="' + (x.pass ? 'q-pass">✔ 通過' : 'q-fail">✘ 不通過') + '</td></tr>';
              }).join('') + '</tbody></table><ul class="small mt1">' + st.req.map(function (m, i) { return '<li class="' + (r.reqs[i] ? 'q-pass' : 'q-fail') + '">' + (r.reqs[i] ? '✔ ' : '✘ ') + esc(m) + '</li>'; }).join('') + '</ul>';
            if (r.ok) {
              G.code = src;
              fb('🎉 App 算的和正確答案<b>對得起來</b>，連沒看過的測資也對 —— 這就是<b>測試</b>。' + (st.okMsg || (A.icon + ' ' + esc(A.name) + '裝到主畫面了！它只有 <b>' + bytesOf(src) + ' Byte</b>，聊天 App 卻有 1.2 GB —— 程式很小，資料很大。')), 'ok');
              $('#q-res').insertAdjacentHTML('beforeend', '<div class="row mt2"><button class="btn go" type="button" id="q-nx">下一步 →</button></div>');
              $('#q-nx').onclick = function () { next(0); };
            } else {
              fb('還有測資沒過（或結構要求沒做到）。對照「正確答案」和「App 算的」，找出哪裡不一樣。' + (r.tips && r.tips.length ? '<ul class="q-req mt1">' + r.tips.map(function (t) { return '<li>💡 ' + tok(t) + '</li>'; }).join('') + '</ul>' : '') +
                (r.fillOk && !G.fill ? '<div class="mt1 small">寫不出來嗎？可以改用 <b>✍️ 填空版</b>：程式的骨架給你，只要填幾個空。過了一樣拿 1⭐、App 一樣裝上，但技能樹「📋 演算法」只長半節（之後用完整版重做可以補滿）。<div class="row mt1"><button class="btn sm" type="button" id="q-fill">✍️ 改用填空版</button></div></div>' : ''), 'warn');
              var fl = $('#q-fill'); if (fl) fl.onclick = function () {
                API.call('qh', { run: R.run, what: 'fill' }).then(function (x) {
                  G.fill = true; ed.value = tok(x.fill); STORE.draft(codeKey(key), ed.value); ed.focus();
                  fb('✍️ 填空版：把每個 <code>____</code> 換成正確的東西，再按 🧪 測試。', 'ok');
                }, function (e) { fb('⚠️ ' + esc(API.msg(e)), 'bad'); });
              };
            }
          });
        });
      };
    };

    /* ── ⑦ 用自己的程式處理全部 ── */
    function runAll(src, list, prog, done) {   // 一個一個跑：list＝每次的輸入；prog(k)＝進度；done(結果陣列)
      var out = [], chain = Promise.resolve();
      list.forEach(function (ins, i) {
        chain = chain.then(function () { return PYRUN.run(src, ins.map(String), { seed: 116 }).then(function (r) { out.push(r); prog(i + 1); }); });
      });
      chain.then(function () { done(out); });
    }
    function batchFrame(st, intro, btn) {
      $('#q-body').innerHTML = '<p>' + intro + '</p><div class="row"><button class="btn go big" type="button" id="q-go">' + btn + '</button><span class="small soft" id="q-pyst"></span></div>' +
        '<div class="q-bigbar mt2" aria-hidden="true"><i id="q-bbi" style="width:0"></i><span id="q-bbt">0</span></div><div id="q-bres" class="mt2"></div>';
      bootPy();
      if (!myApp()) $('#q-bres').innerHTML = '<div class="note bad">找不到你的 App（第 2 次寫的程式），先回上一步。</div>';
    }
    function prog(n) { return function (k) { if (k % 5 === 0 || k === n) { $('#q-bbi').style.width = (k / n * 100) + '%'; $('#q-bbt').textContent = k + ' ／ ' + n; } }; }
    function batchEnd(html, v) {
      send(v || {}).then(function (r) {
        if (!r) return;
        $('#q-bres').innerHTML = html + '<div class="row mt2"><button class="btn go" type="button" id="q-nx">' + (R.steps[G.s + 1] ? '下一步 →' : '完成這一次 ✅') + '</button></div>';
        $('#q-nx').onclick = function () { next(0); };
      });
    }
    TYPES.batch = function (st) {
      var src = myApp();
      if (st.kind === 'bin') {   // 🔢 從開學第一天播放 50 天
        var days = []; for (var d = st.from; d >= st.to; d--) days.push(d);
        batchFrame(st, '📱 主畫面小工具：用你的程式，從離畢業 ' + st.from + ' 天播放到 ' + st.to + ' 天（' + days.length + ' 天）。', '▶ 從開學第一天播放 ' + days.length + ' 天');
        $('#q-bres').insertAdjacentHTML('beforebegin', '<div class="q-widget big mt2" id="q-play"><span class="small soft">離畢業還有</span><b class="q-day" id="q-pday">—</b><span id="q-pdots">' + dots(binOf(0, st.width)) + '</span><span class="small" id="q-pshow"></span></div>');
        $('#q-go').onclick = function () {
          this.disabled = true;
          bootPy(function () {
            runAll(src, days.map(function (x) { return [x]; }), prog(days.length), function (out) {
              var res = out.map(function (r, i) { var runs = bitRuns(r.events), b = runs.filter(function (x) { return x.length === st.width; }).pop() || runs[0] || ''; return { d: days[i], b: b, ok: b === binOf(days[i], st.width) }; });
              var bad = res.filter(function (x) { return !x.ok; }), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, i = 0;
              (function tickPlay() {
                var x = res[i]; $('#q-pday').textContent = x.d + ' 天'; $('#q-pdots').innerHTML = dots(x.b || binOf(0, st.width), x.ok ? '' : 'bad');
                $('#q-pshow').textContent = x.b ? '顯示 ' + x.b + (x.b.length <= 16 ? '（＝' + parseInt(x.b, 2) + ' 天）' : '') + (x.ok ? ' ✔' : ' ✘') : '（沒有輸出位元）';
                i++; if (i < res.length && !reduce) setTimeout(tickPlay, 70); else if (i < res.length) { i = res.length - 1; tickPlay(); } else done();
              })();
              function done() {
                var ex = bad.slice(0, 3).map(function (x) { return '<li>離畢業 <b>' + x.d + '</b> 天 → 小工具顯示 <code>' + esc(x.b || '（空白）') + '</code>' + (x.b ? '（' + parseInt(x.b, 2) + ' 天）' : '') + '</li>'; }).join('');
                batchEnd((bad.length ? '<div class="note bad">😱 <b>出事了</b>：' + days.length + ' 天裡有 <b>' + bad.length + ' 天</b>不對！<ul class="q-req mt1">' + ex + '</ul></div>' : '<div class="note ok">全部正確？！</div>') +
                  '<p class="mt2">' + st.end + '</p>', { bad: bad.length });
              }
            });
          });
        };
      } else if (st.kind === 'msg') {   // 💬 全班 30 則
        batchFrame(st, '💬 「畢業留言」對話：' + st.list.length + ' 則（每一則的中文字數、英文字數都數好了）', '📂 處理全班留言');
        $('#q-go').onclick = function () {
          this.disabled = true;
          bootPy(function () {
            runAll(src, st.list, prog(st.list.length), function (out) {
              var b5 = 0, uni = 0, bad = 0;
              out.forEach(function (r) { var m = (outText(r.events).replace(/big\s*-?\s*5|unicode|utf\s*-?\s*8/gi, ' ').replace(/,/g, '').match(/-?\d+(?:\.\d+)?/g) || []).map(Number).slice(-2); if (m.length < 2) bad++; else { b5 += m[0]; uni += m[1]; } });
              batchEnd((bad ? '<div class="note bad">有 ' + bad + ' 則 App 沒算出兩個數字，回上一步檢查程式。</div>' : '') +
                '<div class="q-vsum"><div class="card"><span class="small soft">Big-5 一共</span><b>' + fmt(b5, 0) + ' Byte</b></div><div class="card"><span class="small soft">Unicode 一共</span><b>' + fmt(uni, 0) + ' Byte</b><span class="small soft">約 ' + fmt(uni / 1024, 1) + ' KB</span></div></div>' +
                '<p class="mt2">' + st.end + '</p>', { b5: b5, uni: uni });
            });
          });
        };
      } else if (st.kind === 'wav') {   // 🎙️ 全班 30 段
        var list = []; st.album.forEach(function (a) { for (var i = 0; i < a[0]; i++) list.push(a.slice(1)); });
        batchFrame(st, '🎙️ 全班的錄音：' + list.length + ' 段（' + st.album.map(function (a) { return a[0] + ' 段 ' + a[1] + ' Hz／' + a[2] + ' 位元／' + (a[3] === 1 ? '單' : '雙') + '聲道／' + a[4] + ' 秒'; }).join('、') + '）', '📂 處理全班錄音');
        $('#q-go').onclick = function () {
          this.disabled = true;
          bootPy(function () {
            runAll(src, list, prog(list.length), function (out) {
              var big = 0, total = 0;
              out.forEach(function (r) { var t = outText(r.events), m = nums(r.events); if (/太大/.test(t)) big++; if (m.length) total += Math.max.apply(null, m); });
              batchEnd('<div class="q-vsum"><div class="card"><span class="small soft">App 提醒「太大」</span><b>' + big + ' 段</b></div><div class="card"><span class="small soft">30 段一共</span><b>' + fmt(total, 0) + ' Byte</b><span class="small soft">約 ' + size(total / 1048576) + '</span></div></div>' +
                '<p class="mt2">' + st.end + '</p>', { big: big });
            });
          });
        };
      } else {   // 📷 整個相簿
        var album = []; st.album.forEach(function (a) { for (var i = 0; i < a[0]; i++) album.push(a.slice(1)); });
        $('#q-body').innerHTML = '<p>🖼️ 班遊相簿：' + album.length + ' 張（' + st.album.map(function (a) { return a[0] + ' 張 ' + a[1] + ' × ' + a[2]; }).join('、') + '，都是全彩）</p>' +
          '<div class="row"><button class="btn go big" type="button" id="q-go">📂 處理整個相簿</button><span class="small soft" id="q-pyst"></span></div>' +
          '<div class="q-bigbar mt2" aria-hidden="true"><i id="q-bbi" style="width:0"></i><span id="q-bbt">0 ／ ' + album.length + '</span></div><div id="q-bres" class="mt2"></div>';
        bootPy();
        $('#q-go').onclick = function () {
          this.disabled = true;
          bootPy(function () {
            var t0 = performance.now();
            runAll(src, album, prog(album.length), function (out) {
              var total = 0, bad = false;
              out.forEach(function (r) { var g = lastNum(r.events); if (g == null) bad = true; else total += g; });
              var sec = (performance.now() - t0) / 1000, zip = total / st.zip;
              batchEnd((bad ? '<div class="note bad">有幾張照片 App 沒算出數字，回上一步檢查程式。</div>' : '') +
                '<div class="q-vsum"><div class="card"><span class="small soft">沒有壓縮</span><b>' + size(total) + '</b></div><div class="card"><span class="small soft">壓縮後（約 1/' + st.zip + '）</span><b>' + size(zip) + '</b></div>' +
                '<div class="card"><span class="small soft">🤖 App 花了</span><b>' + fmt(sec, 1) + ' 秒</b></div></div>' +
                '<div class="note bad mt2">💾 手機只剩約 <b>' + size(st.free) + '</b>（聊天 App 每週自動下載同學傳的影片），照片壓縮後還要 <b>' + size(zip) + '</b> —— <b>存不下！</b></div>' +
                '<p class="mt2">' + st.end + '</p>', { total: Math.round(total) });
            });
          });
        };
      }
    };
    /* 做決定（Q1）：選方案、要不要換手機、用 App 算 MB */
    TYPES.decide = function (st) {
      var c = { k: -1, up: false }, src = myApp();
      function paint() {
        $('#q-body').innerHTML = '<div class="note"><b>📋 班導的要求</b><ul class="q-req"><li>' + st.count + ' 張全部存進手機（現在剩約 <b>' + size(st.free) + '</b>）</li><li>禮堂大螢幕播放要清楚：像素<b>至少 ' + st.minW + ' × ' + st.minH + '</b>、<b>全彩</b></li></ul></div>' +
          '<p class="bold mt2">1. ' + st.count + ' 張要存成哪一種？</p><div class="q-opts" id="q-plan">' + st.plans.map(function (x, i) { return '<button type="button" class="pick' + (c.k === i ? ' on' : '') + '" data-k="' + i + '" aria-pressed="' + (c.k === i) + '">' + esc(x.t) + '</button>'; }).join('') + '</div>' +
          '<p class="bold mt2">2. 🪙 要不要花 ' + st.cost + ' 點換一支 ' + (st.upGB * 2) + ' GB 的手機？</p>' +
          (st.canUp ? '<div class="q-opts"><button type="button" class="pick' + (c.up ? ' on' : '') + '" id="q-up" aria-pressed="' + c.up + '">' + (c.up ? '✅ 換成 ' + (st.upGB * 2) + ' GB（多 ' + st.upGB + ' GB；再點一次取消）' : '花 ' + st.cost + ' 點換手機（你有 ' + st.points + ' 點）') + '</button></div>'
            : '<p class="small soft">🔒 要先完成 G4 ⭐⭐（挑規格），而且有 ' + st.cost + ' 點以上才能換（你有 ' + st.points + ' 點）。</p>') +
          '<p class="bold mt2">3. 用你的 App 算算看</p><div class="row"><button class="btn primary" type="button" id="q-app"' + (c.k < 0 ? ' disabled' : '') + '>📷 用我的 App 算一張</button><span id="q-appout" class="bold"></span><span class="small soft" id="q-pyst"></span></div>' +
          '<div class="q-ans"><label for="q-in" class="bold">' + st.count + ' 張一共幾 MB？</label><input class="input" id="q-in" inputmode="decimal" autocomplete="off"> <b>MB</b><button class="btn go" type="button" id="q-ok"' + (c.k < 0 ? ' disabled' : '') + '>✅ 確認方案</button></div>' +
          '<p class="small soft mt1">提示：App 算的是<b>沒壓縮</b>的大小；選「壓縮」的話要 ÷ ' + st.zip + '，再乘 ' + st.count + ' 張。可以四捨五入到整數。</p>';
        $('#q-plan').onclick = function (e) { var b = e.target.closest('.pick'); if (!b) return; c.k = +b.dataset.k; fb(''); paint(); };
        var u = $('#q-up'); if (u) u.onclick = function () { c.up = !c.up; paint(); };
        $('#q-app').onclick = function () {
          var p = st.plans[c.k].p;
          if (!src) { $('#q-appout').textContent = '找不到你的 App（第 2 次寫的程式），先回第 2 次'; return; }
          $('#q-appout').textContent = '計算中…';
          bootPy(function () { PYRUN.run(src, p.map(String), { seed: 116 }).then(function (r) { var g = lastNum(r.events); $('#q-appout').textContent = g == null ? 'App 沒算出數字，回第 2 次檢查程式' : '📷 一張（沒壓縮）' + fmt(g, 2) + ' MB'; }); });
        };
        $('#q-in').onkeydown = function (e) { if (e.key === 'Enter') $('#q-ok').click(); };
        $('#q-ok').onclick = function () {
          var raw = $('#q-in').value.trim(); if (!raw) { fb('先輸入 ' + st.count + ' 張一共幾 MB。', 'warn'); return; }
          send({ plan: c.k, up: c.up, mb: raw }).then(function (r) {
            if (!r) return;
            if (!r.ok) { fb('這個方案還不行：<ul class="q-req">' + (r.why || []).map(function (w) { return '<li>' + WHY[w] + '</li>'; }).join('') + '</ul>' + heartNote(r), 'bad'); return; }
            G.decide = { plan: c.k, up: c.up };
            fb('✅ ' + r.msg, 'ok'); next(1800);
          });
        };
      }
      paint();
    };
    /* 選錄音格式（Q4）：剩餘空間＝手機現在剩的＋維修清出來的 */
    TYPES.fmt = function (st) {
      var c = -1, src = myApp(), D = CAPSULE.phone(), free = Math.max(0, Math.round(D.storage.free));
      function paint() {
        $('#q-body').innerHTML = '<div class="note"><b>📋 班導的要求</b><ul class="q-req"><li>' + st.count + ' 段全部存進手機</li><li>音質要清楚：取樣頻率<b>至少 ' + st.minRate + ' Hz</b></li></ul>' +
          '<p class="small mt1">💾 手機現在剩約 <b>' + size(free) + '</b>' + (st.freed ? '，你的維修會再清出 <b>' + size(st.freed) + '</b>' : '（你沒有清出空間）') + '。</p></div>' +
          '<p class="bold mt2">1. ' + st.count + ' 段要存成哪一種？（每段 ' + st.sec + ' 秒）</p><div class="q-opts" id="q-plan">' + st.plans.map(function (x, i) { return '<button type="button" class="pick' + (c === i ? ' on' : '') + '" data-k="' + i + '" aria-pressed="' + (c === i) + '">' + esc(x.t) + '</button>'; }).join('') + '</div>' +
          '<p class="bold mt2">2. 算算看</p><div class="row"><button class="btn primary" type="button" id="q-app"' + (c < 0 ? ' disabled' : '') + '>🎙️ 用我的 App 算一段</button><span id="q-appout" class="bold"></span><span class="small soft" id="q-pyst"></span></div>' +
          '<div class="q-ans"><label for="q-in" class="bold">' + st.count + ' 段一共幾 MB？</label><input class="input" id="q-in" inputmode="decimal" autocomplete="off"> <b>MB</b><button class="btn go" type="button" id="q-ok"' + (c < 0 ? ' disabled' : '') + '>✅ 確認格式</button></div>' +
          '<p class="small soft mt1">提示：Byte ÷ 1024 ＝ KB，再 ÷ 1024 ＝ MB；MP3 每秒約 ' + st.mp3KB + ' KB。四捨五入到小數第一位。</p>' + calcBox();
        bindCalc();
        $('#q-plan').onclick = function (e) { var b = e.target.closest('.pick'); if (!b) return; c = +b.dataset.k; fb(''); paint(); };
        $('#q-app').onclick = function () {
          var p = st.plans[c];
          if (p.mp3) { $('#q-appout').textContent = '🎵 MP3 是壓縮格式，App 算的是 WAV —— 用「每秒 ' + st.mp3KB + ' KB」自己算'; return; }
          if (!src) { $('#q-appout').textContent = '找不到你的 App（第 2 次寫的程式），先回第 2 次'; return; }
          $('#q-appout').textContent = '計算中…';
          bootPy(function () { PYRUN.run(src, p.p.concat([st.sec]).map(String), { seed: 116 }).then(function (r) { $('#q-appout').textContent = '🎙️ 一段：' + (outText(r.events).trim().replace(/\s+/g, ' ') || 'App 沒有輸出'); }); });
        };
        $('#q-in').onkeydown = function (e) { if (e.key === 'Enter') $('#q-ok').click(); };
        $('#q-ok').onclick = function () {
          var raw = $('#q-in').value.trim(); if (!raw) { fb('先輸入 ' + st.count + ' 段一共幾 MB。', 'warn'); return; }
          send({ plan: c, mb: raw, free: free }).then(function (r) {
            if (!r) return;
            if (!r.ok) { fb('這個格式還不行：<ul class="q-req">' + (r.why || []).map(function (w) { return '<li>' + WHY_F[w] + '</li>'; }).join('') + '</ul>' + heartNote(r), 'bad'); return; }
            fb('✅ ' + r.msg, 'ok'); next(1800);
          });
        };
      }
      paint();
    };
    /* 寫一句理由 */
    TYPES.reason = function (st) {
      $('#q-body').innerHTML = '<label class="field">' + esc(st.label || '我這樣做，是因為……') + '（' + st.min + ' 字以上）<textarea class="input" id="q-why" rows="3"></textarea></label>' +
        '<div class="row mt1"><span class="small soft" id="q-cnt">0 字</span><button class="btn go" type="button" id="q-ok">💾 完成任務</button></div>';
      $('#q-why').oninput = function () { $('#q-cnt').textContent = this.value.trim().length + ' 字'; };
      $('#q-ok').onclick = function () {
        send($('#q-why').value.trim()).then(function (r) { if (!r) return; if (!r.ok) { fb(esc(r.warn), 'warn'); return; } next(0); });
      };
    };

    /* ── 結算：收據存進 STORE ── */
    function finish() {
      var M = $('#q-main'); M.innerHTML = '<p class="soft">結算中…</p>';
      API.call('qf', { run: R.run }).then(function (r) {
        var id = q + '-' + n, save = { stars: r.stars, rc: r.rc, ts: r.ts, extra: r.extra }, old = rec(id), ot = old && old.extra && old.extra.tree;
        if (ot) {   // 重做：技能樹每一枝取比較多的（之前用完整版過關、這次用填空版，不會倒退）
          var t = r.extra.tree = Object.assign({}, r.extra.tree);
          for (var b in ot) t[b] = Math.max(+t[b] || 0, +ot[b] || 0);
          if ((t.alg || 0) >= 1) r.extra.fill = 0;
        }
        if (G.code) save.code = G.code;   // 第 2 次的 App（Q2 第 3 次是改好的 16 位元版）
        STORE.saveLevel('quest', id, save);
        M.innerHTML = '<div class="note ok"><b>✅ 這一次完成了！⭐ +1</b><p class="mt1">' + R.outro + '</p>' + doneSummary({ extra: r.extra }) + '</div><div class="row mt2">' + nextLink() + '<a class="btn" href="quest.html">← 四條任務</a></div>';
        var side = root.querySelector('.q-side'); if (side) side.innerHTML = phoneSide(CAPSULE.phone());
        UI.toast('🧩 任務完成：' + S.quests[q].icon + ' ' + q + ' 第 ' + n + ' 次！');
      }, function (e) { M.innerHTML = '<p class="note bad">⚠️ ' + esc(API.msg(e)) + '</p>'; });
    }

    UI.requireLogin(function () { if (!q) overview(); else page(); });
  }
  window.QUEST = { mount: mount };
})();
