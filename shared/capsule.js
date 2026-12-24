/* =====================================================================
   💊📱 學期主線引擎（兩學期共用：116-1「📱 我的手機」、116-2「💊 雲端時光膠囊」）
   ---------------------------------------------------------------------
   內容在各學期資料夾的劇本（例如 11602/capsule-story.js → window.CAPSULE_STORY），這支只管「怎麼畫、怎麼算」。
   · 零件到手＝那個單元（部分）每一關都拿到 ⭐（不計星的步驟＝完成）；全部從學習紀錄算出來，不另外存星星
   · 拿到過的零件記在這位學生的暫存區（draft 'capsule'），只用來判斷「剛拿到」要不要跳提示
   · 不會自動跳出對話框（不擋住關卡）：第一次來時故事直接展開在卡片裡，之後收起來
   用法：
     闖關地圖：hub.js 看到 window.CAPSULE 就會呼叫 CAPSULE.hubCard()／CAPSULE.bindHub(root)
     單元頁：<div id="capsule"></div> ＋ CAPSULE.banner('#capsule', 'media')（key＝劇本 chapters 的鍵）
     學習卡：learncard.js 呼叫 CAPSULE.forModule(單元 id)
   需要：config.js、store.js、ui.js、劇本（CAPSULE_STORY）。沒有劇本時什麼都不做
   📱 手機模式（劇本 mode: 'phone'，116-1 的 11601/mypc-story.js，2026-12-09 起）：
     · 零件＝收集品（回憶檔案、App、手機殼貼紙、任務；5016B 2026-12-10 移出主線），part.min＝至少幾顆 ⭐
     · 數值（儲存空間、RAM、點數、技能樹）由 CAPSULE.phone() 從學習紀錄算出來（「故事週」＝完成到哪一週，不看今天日期，docs/18）
     · 闖關地圖的主線卡畫成一支手機；「我的手機」頁（11601/mypc.html）用 CAPSULE.phone() 的資料自己畫
     · 手機名字存在這位學生的暫存區（draft 'phone-name'），8 個字以內，只在本機
     · 單元頁：CAPSULE.banner('#capsule', 'digital', { base: '../' }) 畫手機版橫幅（這一章的台詞、收集品、相關任務、手機狀態；拿到 ⭐ 即時更新）
     · 闖關地圖：hub.js 在本週任務下面呼叫 CAPSULE.lateCard()（⏪ 還沒完成：建議週過了還沒做的任務，docs/18）
     · CAPSULE.href(mod, id, base)／levelName(mod, id)：任務上鎖時「🔒 先完成 ○○」的連結
     116-2（沒有 mode）的畫面與行為都不變
   📡 膠囊模式的八章（劇本 arcs，2026-12-11，docs/25；手機模式完全不變）：
     · 劇本有 arcs、而且 arcFrom 那個零件到手後（116-2：單元四的影像晶片），才照章節走
     · 網路世界、資料偵探、試算表、密碼特務、單元六頁的橫幅改成「📡 第 N 章 ＋ 這一章要做的關卡」；闖關地圖「下一步建議」照章節
     · CAPSULE.levelNote(id)：每一關上方「📡 膠囊的問題（第 N 章）」（劇本 notes）；itemLabel 用劇本 lvNames 的短名
   ===================================================================== */
(function () {
  var S = window.CAPSULE_STORY, C = window.CONFIG;
  if (!S || !C) return;
  var esc = UI.esc, PHONE = S.mode === 'phone';
  var STC = PHONE ? 'cap-story ph-story' : 'cap-story';   // 116-1 游標的台詞用淡紫色（和單元三、任務頁一樣）；116-2 時時維持原樣

  /* 零件 → 要看哪些關卡（[{ mod, levels }]） */
  function groups(p) {
    if (p.levels) return [{ mod: p.mod, levels: p.levels }];
    var a = p.src.split('/'), m = (C.MODULES || []).filter(function (x) { return x.id === a[0]; })[0];
    if (!m) return [];
    if (a[1]) { var q = (m.parts || []).filter(function (x) { return x.id === a[1]; })[0]; return q ? [{ mod: q.mod || q.id, levels: q.levels }] : []; }
    if (m.parts) return m.parts.map(function (q) { return { mod: q.mod || q.id, levels: q.levels }; });
    return [{ mod: m.id, levels: m.levels }];
  }
  function prog(p) {
    var n = 0, t = 0;
    groups(p).forEach(function (g) {
      g.levels.forEach(function (id) { t++; var r = STORE.level(g.mod, id); if (r && ((r.stars || 0) >= (p.min || 1) || (r.done && !p.min))) n++; });
    });
    return { n: n, t: t, ok: t > 0 && n >= t };
  }
  function all() { return S.parts.concat(S.bonus ? [S.bonus] : []); }
  function seen(k, v) { if (!STORE.me()) return false; if (v) STORE.draft('cap-seen-' + k, '1'); return STORE.draft('cap-seen-' + k) === '1'; }

  /* 算一次：哪些零件到手、哪些是「剛拿到」（剛拿到的會記起來，下次就不算剛拿到） */
  var lastFresh = [];
  function check() {
    var me = STORE.me(), state = {};
    all().forEach(function (p) { state[p.id] = prog(p); });
    var got = all().filter(function (p) { return state[p.id].ok; }).map(function (p) { return p.id; });
    var fresh = [];
    if (me) {
      var had = (STORE.draft('capsule') || '').split(',').filter(Boolean);
      fresh = got.filter(function (id) { return had.indexOf(id) < 0; });
      if (fresh.length) STORE.draft('capsule', had.concat(fresh).join(','));
    }
    var sealed = S.parts.every(function (p) { return state[p.id].ok; });
    return { state: state, got: got, fresh: fresh, sealed: sealed, n: S.parts.filter(function (p) { return state[p.id].ok; }).length };
  }
  function byId(id) { return all().filter(function (p) { return p.id === id; })[0]; }
  function toastFresh(fresh) {
    if (PHONE && fresh.length > 3) { setTimeout(function () { UI.toast('📱 手機更新了：多了 ' + fresh.length + ' 樣東西，打開「我的手機」看看！', 3500); }, 300); return; }
    fresh.forEach(function (id, k) {
      var p = byId(id);
      var msg = PHONE ? (S.kinds[p.kind] || {}).got + '：' + (p.icon || '🧩') + ' ' + partName(p) + '！' : '💊 膠囊零件到手：' + p.icon + ' ' + p.name + '！';
      setTimeout(function () { UI.toast(msg); }, 300 + k * 2000);
    });
  }
  function lines(L) { return L.map(function (s) { return '<p>' + String(s).replace('{year}', esc(S.openYear)).replace('{name}', esc(phoneName())) + '</p>'; }).join(''); }   // 劇本是老師寫的 HTML（<b>），不跳脫
  function storyModal(title, L) {
    UI.modal('<p class="kicker">' + esc(S.title) + '</p><h2 class="black" style="font-size:1.25rem">' + esc(title) + '</h2>' +
      '<div class="' + STC + ' mt1">' + lines(L) + '</div><div class="row mt2" style="justify-content:flex-end"><button class="btn primary" type="button" data-close>好 ✓</button></div>');
  }

  /* ── 闖關地圖：主線卡片 ─────────────────────────── */
  function slot(p, st) {
    var on = st.ok;
    return '<li class="cap-slot' + (on ? ' on' : '') + (p === S.bonus ? ' bonus' : '') + '" title="' + esc(p.need) + '">' +
      '<span class="cap-ic" aria-hidden="true">' + (on ? p.icon : '🔒') + '</span><b>' + esc(p.name) + '</b>' +
      '<small>' + esc(p.ch) + (p === S.bonus ? ' · 加分' : '') + '</small><small class="cap-n">' + (on ? '✅ 已裝上' : st.n + ' / ' + st.t + ' 關') + '</small>' +
      '<span class="vh">' + (on ? '已裝上' : '還沒裝上，條件：' + esc(p.need)) + '</span></li>';
  }
  function hubCard() {
    if (PHONE) return phoneCard();
    var R = check(); lastFresh = R.fresh;
    var next = S.parts.filter(function (p) { return !R.state[p.id].ok; })[0];
    var body;
    if (!seen('prologue')) {
      body = '<p class="mt2 bold">💊 全班的數位時光膠囊要出發了！<span class="tiny soft">（故事在「📜 序章」）</span></p><div class="row mt1"><button type="button" class="btn go" data-cap="go">出發！ →</button></div>';
    } else if (R.sealed && !seen('finale')) {
      body = '<div class="note ok mt2 small"><b>五個零件都裝好了！</b>可以舉行封存典禮了。</div><div class="row mt1"><button type="button" class="btn go" data-cap="seal">🎓 舉行封存典禮</button></div>';
    } else if (R.sealed) {
      body = '<p class="small mt2">🎓 膠囊已封存，' + esc(S.openYear) + ' 年打開。</p>';
    } else {
      body = '<p class="small mt2"><b>下一個零件：</b>' + next.icon + ' ' + esc(next.name) + '（' + esc(next.ch) + '）—— ' + esc(next.need) + '</p>';
      // 2026-12-12：八章改在路線列的「主線八章」浮動視窗，膠囊卡只留零件
    }
    return '<section class="card mt3 cap' + (R.sealed ? ' sealed' : '') + '" id="cap-hub" aria-label="下學期主線：' + esc(S.title) + '">' +
      '<div class="row between"><h2 class="black" style="font-size:1.1rem">' + esc(S.title) + '</h2>' +
      '<span class="chip">零件 ' + R.n + ' / ' + S.parts.length + '</span></div>' +
      '<ol class="cap-slots mt2">' + all().map(function (p) { return slot(p, R.state[p.id]); }).join('') + '</ol>' +
      '<div class="bar mt1"><i style="width:' + Math.round(R.n / S.parts.length * 100) + '%"></i></div>' + body +
      '<div class="row mt1 small" style="gap:.4rem"><button type="button" class="btn sm" data-cap="prologue">📜 序章</button>' +
      (R.sealed && seen('finale') ? '<button type="button" class="btn sm" data-cap="finale">🎓 重看封存典禮</button>' : '') + '</div></section>';
  }
  function bindHub(root) {
    var box = root.querySelector('#cap-hub'); if (!box) return;
    if (PHONE) return bindPhone(box);
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cap]'); if (!b) return;
      var k = b.getAttribute('data-cap');
      if (k === 'prologue') storyModal('序章', S.prologue);
      if (k === 'finale') storyModal('封存典禮', S.finale);
      if (k === 'go') { seen('prologue', 1); rerender(); }
      if (k === 'seal') { seen('finale', 1); storyModal('封存典禮', S.finale); rerender(); }
    });
    toastFresh(lastFresh); lastFresh = [];
  }
  function rerender() { if (window.HUB && document.getElementById('hub')) HUB.render(); }

  /* ── 單元頁：主線橫幅（可收合） ─────────────────────────── */
  var MORE = '<span class="cap-more"><span class="m-open">看這一章要做什麼</span><span class="m-close">收起來</span></span>';
  var ARC_KEYS = { network: 1, data: 1, sheet: 1, cipher: 1, unit6: 1 };   // 膠囊模式：這幾頁的橫幅照八章顯示
  var PARTS_OF = { media: ['film'], network: ['net'], unit6: ['index', 'stats', 'lock'], data: ['index'], sheet: ['stats'], cipher: ['lock'], review: ['seal'] };
  function banner(sel, key, opts) {
    if (PHONE) return phoneBanner(sel, key, opts || {});
    var root = document.querySelector(sel), ch = S.chapters[key], base = (opts || {}).base || '';
    if (!root || !ch) return;
    var wasOpen = null;
    function draw() {
      if (!STORE.me()) { root.innerHTML = ''; return; }
      var R = check(), ids = PARTS_OF[key] || [], ps = ids.map(byId);
      var A = ARC_KEYS[key] && arcOn() ? arcs() : null, X = A && (A.cur || A.list[A.list.length - 1]);   // 📡 八章（docs/25）
      var done = ps.every(function (p) { return R.state[p.id].ok; }), fresh = R.fresh.filter(function (id) { return ids.indexOf(id) >= 0; });
      var d = root.querySelector('details');
      if (d) wasOpen = d.open;
      var open = !!wasOpen;   // 2026-12-24 新手測試：橫幅預設收成一行，任務才不會被擠到畫面外（拿到零件另外有提示）
      var chips = ps.map(function (p) { var st = R.state[p.id]; return '<span class="chip cap-chip' + (st.ok ? ' on' : '') + '">' + (st.ok ? p.icon : '🔒') + ' ' + esc(p.name) + ' ' + (st.ok ? '✅' : st.n + '/' + st.t) + '</span>'; }).join(' ');
      root.innerHTML = '<details class="card cap cap-banner mt2"' + (open ? ' open' : '') + '>' +
        '<summary><span class="kicker">' + esc(S.title) + ' · ' + esc(X ? '📡 第 ' + X.a.n + ' 章' : ch.no) + '</span><span class="cap-sum"><b>' + esc(X ? X.a.ic + ' ' + X.a.t : ch.title) + '</b> ' + chips + '</span>' + MORE + '</summary>' +
        (X ? '<div class="' + STC + ' mt1">' + lines(X.done ? X.a.outro : X.a.intro) + '</div>' +
          '<p class="small bold mt1">這一章要做（' + arcWeeks(X.a) + '，完成 ' + X.n + '／' + X.items.length + '）</p>' + arcList(X, base, key)
          : '<div class="' + STC + ' mt1">' + lines(done ? ch.outro : ch.intro) + '</div>') +
        (done ? '' : '<p class="small mt1"><b>🔑 零件條件：</b>' + ps.map(function (p) { return p.icon + ' ' + esc(p.need); }).join('；') + '</p>') +
        '<p class="tiny soft mt1">🔙 對回課本：' + esc(ch.real) + '</p>' +
        '<p class="tiny mt1"><a class="bold" href="' + esc(C.HUB_PAGE || 'hub.html') + '">💊 看整個膠囊 →</a></p></details>';
      seen(key, 1);
      toastFresh(fresh);
    }
    draw();
    window.addEventListener('store:change', draw);
  }

  /* ══ 📱 手機模式（116-1「我的手機」，劇本 mode: 'phone'）═══════════════════ */
  function partName(p) { return p.name || (S.quests && S.quests[p.q] ? S.quests[p.q].icon + ' ' + S.quests[p.q].name + ' 第 ' + p.n + ' 次' : p.id); }
  function phoneName() { var n = ''; try { if (STORE.me()) n = STORE.draft('phone-name') || ''; } catch (e) { n = ''; } return n || '我的手機'; }
  function setName(n) { n = String(n == null ? '' : n).replace(/\s+/g, ' ').trim().slice(0, 8); if (STORE.me()) STORE.draft('phone-name', n); return n || '我的手機'; }
  function starsOf(mod, id) { var r = STORE.level(mod, id); return r ? (r.stars || 0) : 0; }
  function modOf(id) {
    for (var i = 0; i < C.MODULES.length; i++) {
      var m = C.MODULES[i];
      if (m.parts) { for (var j = 0; j < m.parts.length; j++) if (m.parts[j].levels.indexOf(id) >= 0) return m.parts[j].mod || m.parts[j].id; }
      else if ((m.levels || []).indexOf(id) >= 0) return m.id;
    }
    return null;
  }
  /* 這個收集品現在拿得到嗎（關卡所在的單元有開；跨單元任務的引擎還沒做好之前是 false） */
  function live(p) {
    if (p.q) return !!(S.quests && S.quests[p.q] && S.quests[p.q].ready);   // 跨單元任務：那一條任務做好了才算（mypc-story.js 的 quests[q].ready）
    return C.MODULES.some(function (m) { return m.id === p.mod || (m.parts || []).some(function (q) { return (q.mod || q.id) === p.mod; }); }); }
  function openAll() {
    if (window.HUB && HUB.openAll) return HUB.openAll();
    return !!C.OPEN_ALL_UNITS && (!C.OPEN_ALL_UNTIL || new Date().toISOString().slice(0, 10) <= C.OPEN_ALL_UNTIL);
  }
  function today() { var q = (location.search.match(/[?&]today=(\d{4}-\d{2}-\d{2})/) || [])[1]; return q ? new Date(q + 'T12:00:00') : new Date(); }   // 和 hub.js 一樣：?today= 可以預覽某一天
  function realWeek() { if (!C.TERM_START) return null; return Math.floor((today() - new Date(C.TERM_START + 'T00:00:00')) / 864e5 / 7) + 1; }
  /* 故事週：完成到哪一週（WEEKS 裡任何一關拿到 ⭐ 就算到了那一週；任務看完成的來回），不看今天日期（docs/18 第三節） */
  function storyWeek(R) {
    var w = 1;
    (C.WEEKS || []).forEach(function (x) {
      if (x.levels.some(function (id) { var r = STORE.level(modOf(id), id); return r && ((r.stars || 0) > 0 || r.done); })) w = Math.max(w, x.w);
    });
    S.parts.forEach(function (p) { if (p.kind === 'quest' && R.state[p.id].ok) w = Math.max(w, p.w); });
    return w;
  }
  /* 📖 八章主線（劇本 arcs，2026-12-10 晚，docs/24）：每章的單元三、單元一、Python、任務；完成＝⭐（Python 2⭐），和開放條件同一套 */
  var LINE = { platform: '📱', digital: '🗂️', python: '🛠️', quest: '🧩', network: '📡', data: '🕵️', sheet: '📊', cipher: '🔐' };   // 後四個：116-2 膠囊模式（docs/25）
  /* 膠囊模式什麼時候開始照八章走：arcFrom 那個零件到手（沒寫就一開始）；手機模式一直是 */
  function arcOn() { if (PHONE) return true; if (!S.arcs) return false; var p = S.arcFrom && byId(S.arcFrom); return !p || prog(p).ok; }
  function itemOk(mod, id) { var r = STORE.level(mod, id); return !!(r && ((r.stars || 0) >= (mod === 'python' ? 2 : 1) || (r.done && mod !== 'python'))); }
  function arcs() {
    if (!S.arcs) return null;
    var L = S.arcs.map(function (a) {
      var it = a.items.map(function (x) { return { mod: x[0], id: x[1], ok: itemOk(x[0], x[1]) }; });
      return { a: a, items: it, n: it.filter(function (x) { return x.ok; }).length, done: it.every(function (x) { return x.ok; }) };
    });
    var cur = L.filter(function (x) { return !x.done; })[0] || null;
    return { list: L, cur: cur, all: !cur };
  }
  function itemLabel(mod, id) {
    if (mod === 'platform') return id + ' ' + ((S.pfNames || {})[id] || '');
    if (mod === 'python') { var p = S.parts.filter(function (x) { return x.id === id && x.kind === 'app'; })[0]; return id + (p ? ' ' + p.name : ''); }
    if (S.lvNames && S.lvNames[id]) return id + ' ' + S.lvNames[id];   // 116-2 膠囊模式的短名
    return levelName(mod, id);
  }
  function arcList(x, base, hi) {   // hi：這一頁的單元（橫幅上加粗）
    return '<ul class="ph-arc-list">' + x.items.map(function (it) {
      return '<li class="' + (it.ok ? 'ok' : '') + (hi === it.mod ? ' hi' : '') + '">' + LINE[it.mod] + ' ' + (it.ok ? '' : '<a href="' + esc(href(it.mod, it.id, base)) + '">') + esc(itemLabel(it.mod, it.id)) + (it.ok ? ' ✅' : '</a>') + '</li>';
    }).join('') + '</ul>';
  }
  function arcHead(x) { var a = x.a; return '📖 第 ' + a.n + ' 章 ' + a.ic + ' ' + a.t; }
  function arcWeeks(a) { return a.w[0] === a.w[1] ? '第 ' + a.w[0] + ' 週' : '第 ' + a.w[0] + '～' + a.w[1] + ' 週'; }
  /* ── 闖關地圖的「主線八章」地圖（2026-12-12 老師：闖關地圖以八章為主，單元卡收起來）──
     每章一張卡：第 N 章、標題、週次、完成幾樣、這一章要做的關卡（連到那一關）；目前這章框起來、做完打勾、還沒到的變淡。
     116-2：八章是第二部（單元四做完才開始），之前全部先變淡。 */
  function arcMods() { var o = {}; (S.arcs || []).forEach(function (a) { a.items.forEach(function (x) { o[x[0]] = 1; }); }); return o; }
  function chapterMap(base) {
    if (!S.arcs || !STORE.me()) return '';
    var A = arcs(), on = arcOn(), k = A.list.filter(function (x) { return x.done; }).length;
    var title = PHONE ? '📱 上學期主線：手機怎麼了？' : '📡 第二部：膠囊上傳之旅';
    var cards = A.list.map(function (x) {
      var now = on && A.cur === x, st = x.done ? 'done' : now ? 'now' : 'later';
      var tag = x.done ? '✅ 完成' : now ? '目前在這裡 👇' : x.n > 0 ? '進行中' : '尚未開始';
      return '<article class="card ch-card ' + st + '" aria-label="第 ' + x.a.n + ' 章 ' + esc(x.a.t) + '，' + tag.replace(' 👇', '') + '">' +
        '<div class="row between"><span class="chip ch-n">第 ' + x.a.n + ' 章</span><span class="tiny bold ch-st">' + tag + '</span></div>' +
        '<h3 class="black ch-t"><span aria-hidden="true">' + x.a.ic + '</span> ' + (now ? '<span class="hl">' + esc(x.a.t) + '</span>' : esc(x.a.t)) + '</h3>' +   // 目前這章：螢光筆
        '<p class="tiny soft bold">' + arcWeeks(x.a) + ' · 完成 ' + x.n + '／' + x.items.length + '</p>' +
        '<div class="bar mt1"><i style="width:' + Math.round(x.n / x.items.length * 100) + '%"></i></div>' +
        (now || !on && x.a.n === 1 ? arcList(x, base || '') : '<details class="ch-more"><summary class="small bold">' + (x.done ? '看這一章做過的 ' : '看這一章的 ') + x.items.length + ' 關</summary>' + arcList(x, base || '') + '</details>') + '</article>';   // 只有目前這章展開，其他收起來
    }).join('');
    return '<section class="mt3 ch-map" id="ch-map" aria-label="' + esc(title) + '">' +
      '<div class="row between"><h2 class="black" style="font-size:1.25rem">' + title + ' <span class="tiny soft">八章</span></h2><span class="chip">完成 ' + k + ' / ' + A.list.length + ' 章</span></div>' +
      (on ? '' : '<p class="small soft mt1">先完成第一部（單元四「我的創意廣告」），拿到 🎞️ 影像晶片後從第 1 章開始。</p>') +
      '<div class="grid ch-grid mt2">' + cards + '</div></section>';
  }
  /* 闖關地圖「下一步建議」用：這一章第一個還沒完成的 */
  function nextStep(base) {
    if (!STORE.me() || !arcOn()) return null; var A = arcs(); if (!A || !A.cur) return null;
    var it = A.cur.items.filter(function (x) { return !x.ok; })[0];
    return { t: '第 ' + A.cur.a.n + ' 章「' + A.cur.a.t + '」：' + LINE[it.mod] + ' ' + itemLabel(it.mod, it.id), href: href(it.mod, it.id, base || '') };
  }
  /* ▶ 下一步建議按鈕（2026-12-12 老師：避免學生照舊的單元路線走）：關卡做完、每一課結尾都用這個，
     照主線章節指到下一個還沒做的；八章都做完（或還沒開始）回 null，各頁再用原本的「下一關」 */
  function nextLink(base) {
    var n = nextStep(base); if (!n) return null;
    return { id: 'next', lbl: '▶ 下一步建議', title: n.t, href: n.href, go: function (e) { goHref(n.href, e); } };
  }
  function goHref(h, e) {   // 同一頁的另一關（例如 platform.html#G2）：改 # 之後重新載入，才會打開那一關
    var a = document.createElement('a'); a.href = h;
    if (a.pathname === location.pathname) { if (e) e.preventDefault(); location.hash = a.hash; location.reload(); }
    else if (!e) location.href = a.href;
  }
  function bytesOf(s) { try { return new Blob([s || '']).size; } catch (e) { return String(s || '').length; } }
  /* 全部數值：儲存空間、RAM、點數、收集品、任務開放狀態（docs/13 第五節） */
  function phone() {
    var R = check(), P = S.phone, GB = 1024, W = storyWeek(R), rw = realWeek(), all = openAll();
    function ok(p) { return R.state[p.id].ok; }
    function kind(k) { return S.parts.filter(function (p) { return p.kind === k; }); }
    var cats = P.used.map(function (u) { return { id: u.id, t: u.t, mb: u.gb * GB, add: [] }; });
    function add(id, mb, t) { var c = cats.filter(function (x) { return x.id === id; })[0]; if (c) { c.mb += mb; c.add.push({ t: t, mb: mb }); } }
    var files = kind('file').map(function (p) { var o = ok(p); if (o) add(P.fileCat[p.app] || 'apps', p.bytes / 1048576, p.icon + ' ' + p.name); return { p: p, ok: o }; });
    var apps = kind('app').map(function (p) {
      var o = ok(p), r = STORE.level(p.mod, p.levels[0]) || {}, b = o && r.code ? bytesOf(r.code) : 0;
      if (o && b) add('apps', b / 1048576, p.icon + ' ' + p.name);
      return { p: p, ok: o, bytes: b, live: live(p) };
    });
    /* 跨單元任務的結果（收據的 extra）：存進手機的照片／錄音、維修清出的空間（adds）、換大容量手機、花掉的點數、關掉自動下載 */
    var moreGB = 0, spent = 0, stopW = Infinity;
    kind('quest').forEach(function (p) {
      if (!ok(p)) return;
      var x = (STORE.level(p.mod, p.levels[0]) || {}).extra || {};
      if (x.store) add('photos', +x.store, '📷 班遊照片 300 張（' + (x.planT || '你選的方案') + '）');
      (Array.isArray(x.adds) ? x.adds : []).forEach(function (a) { if (a && isFinite(+a[1])) add(String(a[0]), +a[1], String(a[2] || '')); });
      if (x.stopWeekly) stopW = Math.min(stopW, +x.stopWeekly);
      if (x.gb) moreGB += +x.gb;
      if (x.spend) spent += +x.spend;
    });
    var wk = P.weekly, nW = Math.max(0, Math.min(W, stopW) - wk.from + 1);
    if (nW) add(wk.cat, wk.mb * nW, wk.t + '（' + nW + ' 週 × ' + wk.mb + ' MB' + (stopW <= W ? '，第 ' + stopW + ' 週關掉了' : '') + '）');
    (P.events || []).forEach(function (e) { if (W >= e.w) add(e.cat, e.mb, e.t); });
    var total = (P.storageGB + moreGB) * GB, used = cats.reduce(function (a, c) { return a + c.mb; }, 0), free = total - used;
    /* 🧠 RAM */
    var RM = P.ram, closed = starsOf(RM.close.mod, RM.close.id) >= RM.close.min;
    var items = [{ t: '⚙️ 作業系統', mb: RM.os, sys: true }].concat(RM.bg.filter(function (b) { return !(closed && b.id === RM.close.bg); }).map(function (b) { return { t: b.t, mb: b.mb }; }));
    var nPy = apps.filter(function (a) { return a.ok && !a.p.quest; }).length, nQ = apps.filter(function (a) { return a.ok && a.p.quest; }).length;
    if (nPy) items.push({ t: '📦 你寫的 App × ' + nPy, mb: nPy * RM.appMB, mine: true });
    if (nQ) items.push({ t: '🧩 任務 App × ' + nQ, mb: nQ * RM.questAppMB, mine: true });
    if (W >= RM.camera.w) items.push({ t: RM.camera.t, mb: RM.camera.mb });
    var rTotal = P.ramGB * GB, rUsed = items.reduce(function (a, x) { return a + x.mb; }, 0);
    /* 🪙 點數＝每顆 ⭐ 10 點 */
    var stars = C.MODULES.reduce(function (a, m) { return a + (m.parts ? m.parts.reduce(function (b, q) { return b + STORE.partStars(q); }, 0) : STORE.moduleStars(m.id)); }, 0);
    /* 🧩 任務：開放條件（gate）、建議週、過期還沒做 */
    var quests = kind('quest').map(function (p) {
      var miss = (p.gate || []).filter(function (g) { return starsOf(g[0], g[1]) < g[2]; });
      return { p: p, ok: ok(p), live: live(p), open: all || !miss.length, miss: miss, late: rw != null && rw > p.w && !ok(p), makeup: !all && rw != null && rw - p.w >= 2 && !ok(p) };   // makeup：補做模式（晚兩週以上，② 只做 1 題；伺服器也照日期判斷）
    });
    var tree = S.tree.map(function (b) {
      var n = kind('quest').reduce(function (a, p) { var r = STORE.level(p.mod, p.levels[0]); return a + (r && r.extra && r.extra.tree && +r.extra.tree[b.id] || 0); }, 0);
      return { b: b, n: Math.min(4, n) };
    });
    var core = kind('core')[0];
    var cos = cosSpent();   // 🎨 手機殼花掉的點數（外觀，docs/19 第六節）
    return { R: R, week: W, realWeek: rw, name: phoneName(), points: stars * P.pointsPerStar - spent - cos, spent: spent, cosSpent: cos, stars: stars, storageGB: P.storageGB + moreGB,
      storage: { total: total, used: used, free: free, cats: cats, full: free <= 0, low: free > 0 && free < P.alerts.low },
      ram: { total: rTotal, used: rUsed, items: items, crash: rUsed > rTotal, closed: closed },
      files: files, apps: apps, stickers: kind('sticker').map(function (p) { return { p: p, ok: ok(p) }; }), quests: quests, tree: tree,
      core: core ? { p: core, ok: ok(core) } : null,
      sealed: S.parts.every(function (p) { return ok(p); }) };
  }
  function fmtMB(mb) { return mb >= 1024 ? (Math.round(mb / 1024 * 10) / 10).toLocaleString('zh-TW') + ' GB' : Math.round(mb).toLocaleString('zh-TW') + ' MB'; }
  function count(D, k) { var a = S.parts.filter(function (p) { return p.kind === k; }); return { n: a.filter(function (p) { return D.R.state[p.id].ok; }).length, t: a.length }; }

  /* 闖關地圖：手機卡 */
  function phoneCard() {
    var D = phone(); lastFresh = D.R.fresh;
    var st = D.storage, rm = D.ram, name = esc(D.name);
    var sp = Math.min(100, Math.round(st.used / st.total * 1000) / 10), rp = Math.min(100, Math.round(rm.used / rm.total * 100));
    var alert = st.full ? '⚠️ 儲存空間已滿' : rm.crash ? '⚠️ 記憶體不足，相機閃退' : st.low ? '⚠️ 儲存空間快滿了' : '';
    var mini = '<a class="ph-mini ' + skin() + '" href="' + esc(S.page) + '"><span class="vh">打開我的手機頁：</span>' +
      '<span class="ph-notch" aria-hidden="true"></span><span class="ph-top"><b>' + name + '</b><span aria-hidden="true">📶 🔋</span></span>' +
      '<span class="ph-m"><span>💾 剩 ' + fmtMB(Math.max(0, st.free)) + '</span><span>' + D.storageGB + ' GB</span></span>' +
      '<span class="bar' + (st.full ? ' over' : st.low ? ' warn' : '') + '"><i style="width:' + sp + '%"></i></span>' +
      '<span class="ph-m"><span>🧠 RAM ' + (Math.round(rm.used / 1024 * 10) / 10) + ' GB</span><span>' + S.phone.ramGB + ' GB</span></span>' +
      '<span class="bar' + (rm.crash ? ' over' : '') + '"><i style="width:' + rp + '%"></i></span>' +
      (alert ? '<span class="ph-alert">' + alert + '</span>' : '') +
      '<span class="ph-dock" aria-hidden="true">' + D.apps.filter(function (a) { return a.ok; }).slice(0, 8).map(function (a) { return a.p.icon; }).join('') + '</span></a>';
    var chips = ['file', 'app', 'sticker', 'quest'].map(function (k) { var c = count(D, k), K = S.kinds[k]; return '<li><b>' + K.icon + ' ' + c.n + '</b><small>/ ' + c.t + ' ' + esc(K.t) + '</small></li>'; }).join('') +
      (S.kinds.core ? '<li><b>' + (D.core && D.core.ok ? '🛡️ ✅' : '🛡️ —') + '</b><small>' + esc(S.kinds.core.t) + '</small></li>' : '');   // 劇本有 core 才顯示（上學期 2026-12-10 拿掉了）
    var body;
    if (!seen('prologue')) {
      body = '<p class="mt2 bold">👋 新手機到手！先幫它取個名字。<span class="tiny soft">（故事在「📜 序章」）</span></p>' +   // 2026-12-12：闖關地圖只放小卡，劇情改在序章視窗
        '<form class="row mt1 ph-name" data-cap="name-form"><label class="small bold" for="ph-name">⚙️ 設定 → 關於本機 → 名稱</label>' +
        '<input class="input" id="ph-name" maxlength="8" placeholder="8 個字以內" autocomplete="off"><button type="submit" class="btn go">取好了 →</button>' +
        '<button type="button" class="btn sm" data-cap="skip">先叫「我的手機」</button></form>' +
        '<p class="tiny soft mt1">🔒 手機是模擬的，名字只存在這台電腦；不用輸入真實手機的任何東西。</p>';
    } else if (D.sealed && !seen('finale')) {
      body = '<div class="note ok mt2 small"><b>畢業紀念機完成了！</b></div><div class="row mt1"><button type="button" class="btn go" data-cap="seal">🎓 看結局</button></div>';
    } else if (D.sealed) {
      body = '<p class="small mt2">🎓 ' + name + '已經是<b>畢業紀念機</b>了。</p>';
    } else {
      var A = arcs();
      if (A && A.cur) body = '';   // 2026-12-12：主線八章改在路線列的「主線八章」浮動視窗；小卡不列章節
      else {
        var next = S.parts.filter(function (p) { return live(p) && !D.R.state[p.id].ok; }).sort(function (a, b) { return a.w - b.w; })[0];
        body = next ? '<p class="small mt2"><b>下一個：</b>' + (S.kinds[next.kind] || {}).icon + ' ' + esc(partName(next)) + ' —— ' + esc(next.need) + '</p>' : '';
      }
      if (alert) body += '<p class="small mt1 ph-warn">' + (st.full ? '儲存空間滿了：跨單元任務 Q4 第 3 次會帶你清理。' : rm.crash ? '背景 App 太多：單元三 G5 會學到怎麼處理。' : '儲存空間快滿了，留意一下！') + '</p>';
    }
    return '<section class="card mt3 cap ph-card" id="cap-hub" aria-label="上學期主線：' + esc(S.title) + '"><div class="ph-wrap">' + mini +
      '<div class="ph-side"><div class="row between"><h2 class="black" style="font-size:1.1rem">' + esc(S.title) + '</h2>' +
      '<span class="chip">🪙 ' + D.points + ' 點</span></div><ul class="ph-count mt1">' + chips + '</ul>' + body +
      '<div class="row mt1 small" style="gap:.4rem"><a class="btn sm primary" href="' + esc(S.page) + '">📱 打開我的手機 →</a><button type="button" class="btn sm" data-cap="prologue">📜 序章</button>' +
      (D.sealed && seen('finale') ? '<button type="button" class="btn sm" data-cap="finale">🎓 重看結局</button>' : '') + '</div></div></div></section>';
  }
  function bindPhone(box) {
    function named(n) {
      seen('prologue', 1);
      UI.toast(String(S.greet || '').replace('{name}', n).replace(/<[^>]+>/g, ''), 3500);
      rerender();
    }
    var f = box.querySelector('[data-cap="name-form"]');
    if (f) f.addEventListener('submit', function (e) { e.preventDefault(); named(setName(box.querySelector('#ph-name').value)); });
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cap]'); if (!b || b.tagName === 'FORM') return;
      var k = b.getAttribute('data-cap');
      if (k === 'skip') named(setName(''));
      if (k === 'prologue') storyModal('序章', S.prologue);
      if (k === 'finale') storyModal('結局', S.finale);
      if (k === 'seal') { seen('finale', 1); storyModal('結局', S.finale); rerender(); }
    });
    toastFresh(lastFresh); lastFresh = [];
  }

  /* ── 學習卡：這個單元有哪些零件 ─────────────────────────── */
  function forModule(id) {
    var R = check();
    return S.parts.filter(function (p) { return (p.src ? p.src.split('/')[0] : p.mod) === id; }).map(function (p) { return { icon: p.icon || '🧩', name: partName(p), ok: R.state[p.id].ok, kind: p.kind }; });
  }

  /* ── 🎨 手機外觀：桌布（跟著進度免費解鎖）、手機殼（花點數；docs/19 第六節）── 存在 STORE.draft('phone-look')（只是外觀，不影響星數） */
  function lookState() { var o = {}; try { o = JSON.parse(STORE.draft('phone-look') || '{}') || {}; } catch (e) {} return { wp: o.wp || 'night', cs: o.cs || 'graphite', own: Array.isArray(o.own) ? o.own : [] }; }
  function lookSave(o) { STORE.draft('phone-look', JSON.stringify(o)); }
  function cosSpent() {
    var L = (S.looks || {}).cases || [], o = lookState();
    return L.reduce(function (a, c) { return a + (o.own.indexOf(c.id) >= 0 ? +c.price || 0 : 0); }, 0);
  }
  function countKind(k) {
    return S.parts.filter(function (p) { return p.kind === k && (k !== 'app' || p.mod === 'python') && prog(p).ok; }).length;
  }
  function looks() {   // 目前的外觀＋每一款能不能用
    var L = S.looks || { wallpapers: [], cases: [] }, o = lookState();
    var wps = L.wallpapers.map(function (w) { return { w: w, open: !w.need || countKind(w.need[0]) >= w.need[1] }; });
    var css = L.cases.map(function (c) { return { c: c, own: !c.price || o.own.indexOf(c.id) >= 0 }; });
    var wp = wps.filter(function (x) { return x.w.id === o.wp && x.open; })[0] ? o.wp : 'night';
    var cs = css.filter(function (x) { return x.c.id === o.cs && x.own; })[0] ? o.cs : 'graphite';
    return { wp: wp, cs: cs, wallpapers: wps, cases: css };
  }
  function skin() { if (!PHONE || !STORE.me()) return ''; var k = looks(); return 'wp-' + k.wp + ' cs-' + k.cs; }
  function setWallpaper(id) { var k = looks(), x = k.wallpapers.filter(function (w) { return w.w.id === id; })[0]; if (!x || !x.open) return false; var o = lookState(); o.wp = id; lookSave(o); return true; }
  function useCase(id) {   // 買過的直接換；沒買過的扣點數（點數不夠就不行）
    var k = looks(), x = k.cases.filter(function (c) { return c.c.id === id; })[0], o = lookState();
    if (!x) return { ok: false };
    if (!x.own) {
      var D = phone();
      if (D.points < x.c.price) return { ok: false, need: x.c.price, have: D.points };
      o.own.push(id);
    }
    o.cs = id; lookSave(o); return { ok: true, bought: !x.own };
  }
  /* 🏅 主線徽章（劇本的 badges；hub.js 接在通用徽章後面）
     兩學期都能用的 test（2026-12-10 加，下學期膠囊用）：
       ['part', 'film']          這個零件（或加分收藏）到手
       ['parts', ['film','net']] 這幾個零件都到手；['parts', 'all'] ＝ 五個零件都到手（封存）
       ['count', 3]              至少幾個零件到手（不含加分收藏）
       ['levels', 'media', ['W0','W1'], 1]  這幾關都拿到 ⭐（最後一個數字＝至少幾顆；工作站這種「完成」也算）
     上學期手機版另外有：file／app／sticker／quest／tree／rep */
  function badgeOk(t) {
    var R = check();
    if (t[0] === 'part') return !!(R.state[t[1]] && R.state[t[1]].ok);
    if (t[0] === 'parts') return (t[1] === 'all' ? S.parts.map(function (p) { return p.id; }) : t[1]).every(function (id) { return !!(R.state[id] && R.state[id].ok); });
    if (t[0] === 'count') return R.n >= t[1];
    if (t[0] === 'levels') return t[2].every(function (id) { var r = STORE.level(t[1], id); return !!(r && ((r.stars || 0) >= (t[3] || 1) || (r.done && !t[3]))); });
    return null;
  }
  function badges() {
    return (S.badges || []).map(function (b) {
      return { id: b.id, ic: b.ic, t: b.t, need: b.need, ok: function () {
        var t = b.test, g = badgeOk(t);
        if (g !== null) return g;
        if (!PHONE) return false;
        var D = phone();
        if (t[0] === 'file') return D.files.every(function (x) { return x.ok; });
        if (t[0] === 'app') return D.apps.filter(function (x) { return x.p.mod === 'python'; }).every(function (x) { return x.ok; });
        if (t[0] === 'sticker') return D.stickers.every(function (x) { return x.ok; });
        if (t[0] === 'quest') return D.quests.filter(function (x) { return x.p.q === t[1]; }).every(function (x) { return x.ok; });
        if (t[0] === 'tree') return D.tree.every(function (x) { return x.n >= 4; });
        if (t[0] === 'rep') return S.parts.filter(function (p) { return p.kind === 'quest'; }).some(function (p) { var r = STORE.level(p.mod, p.levels[0]); return !!(r && r.extra && r.extra.rep); });
        return false;
      } };
    });
  }

  /* ── 關卡連結與名稱（任務上鎖時「🔒 先完成 ○○」可以直接點過去；base＝這一頁到 11601/ 的相對路徑）── */
  function href(mod, id, base) {
    base = base || '';
    if (mod === 'quest') { var m = /^(Q\d)-(\d)$/.exec(id); return base + (S.questPage || 'quest.html') + (m ? '?q=' + m[1] + '&n=' + m[2] : ''); }
    if (mod === 'digital') { var k = /^[xu](\d)$/.exec(id); return base + 'digital/' + (k ? k[1] + '.html' : 'index.html'); }
    var M = (C.MODULES || []).filter(function (x) { return x.id === mod; })[0];
    if (!PHONE && (!M || M.parts)) {   // 116-2：單元六的部分（資料偵探、試算表、密碼特務）各有自己的頁面，#關卡 直接打開那一關（docs/25）
      var P = null;   // mod 是部分的 id（data），或闖關地圖傳來的單元 id（unit6）→ 找有這一關的部分
      (C.MODULES || []).forEach(function (m) { (m.parts || []).forEach(function (q) { if (q.href && ((q.mod || q.id) === mod || (m.id === mod && q.levels.indexOf(id) >= 0))) P = q; }); });
      if (P) return base + P.href + '#' + id;
    }
    return base + (M ? M.href : 'hub.html') + (mod === 'python' || mod === 'platform' || (!PHONE && M && S.arcs) ? '#' + id : '');
  }
  function levelName(mod, id) {
    if (mod === 'quest') { var m = /^(Q\d)-(\d)$/.exec(id), Q = m && S.quests && S.quests[m[1]]; return Q ? Q.icon + ' ' + m[1] + ' ' + Q.name + ' 第 ' + m[2] + ' 次' : id; }
    if (mod === 'digital') { var k = /^([xu])(\d)$/.exec(id); if (k) return '1-' + k[2] + (k[1] === 'u' ? ' 快速檢核' : ' 實驗任務'); }
    return id;
  }
  function questLink(x, base) { return base + (S.questPage || 'quest.html') + '?q=' + x.p.q + '&n=' + x.p.n; }
  function questRow(x, base) {
    var Q = S.quests[x.p.q] || {};
    function need(g) { return g[0] === 'quest' && g[1].indexOf(x.p.q + '-') === 0 ? '第 ' + g[1].split('-')[1] + ' 次' : levelName(g[0], g[1]); }   // 同一條任務的前一次只寫「第 2 次」
    return '<li><b>' + esc(Q.icon + ' ' + x.p.q + ' ' + Q.name) + ' 第 ' + x.p.n + ' 次</b> <span class="tiny soft">建議第 ' + x.p.w + ' 週</span>' + (x.makeup ? ' <span class="chip">⏪ 補做</span>' : '') + '<br>' +
      (x.open ? '<a class="bold" href="' + esc(questLink(x, base)) + '">去做 →</a>'
        : '<span class="small">🔒 先完成：' + x.miss.map(function (g) { return '<a href="' + esc(href(g[0], g[1], base)) + '">' + esc(need(g)) + '</a>（' + starsOf(g[0], g[1]) + '／' + g[2] + '⭐）'; }).join('、') + '</span>') + '</li>';
  }
  /* ⏪ 還沒完成（闖關地圖「📅 本週任務」下面，docs/18 第四節）：建議週過了還沒做的來回，依週次，最多 3 件 */
  function lateCard() {
    if (!PHONE || !STORE.me()) return '';
    var L = phone().quests.filter(function (x) { return x.late && x.live; }).sort(function (a, b) { return a.p.w - b.p.w || a.p.n - b.p.n; });
    if (!L.length) return '';
    return '<section class="card mt2 cap-late" aria-label="還沒完成的任務"><h2 class="black" style="font-size:1.05rem">⏪ 還沒完成</h2>' +
      '<p class="tiny soft">沒有期限、不扣分，回來照順序補就好；晚兩週以上會用「補做模式」（② 只做 1 題）。</p>' +
      '<ul class="cap-late-list mt1">' + L.slice(0, 3).map(function (x) { return questRow(x, ''); }).join('') + '</ul>' +
      (L.length > 3 ? '<p class="small mt1">還有 ' + (L.length - 3) + ' 件 → <a class="bold" href="' + esc(S.questPage || 'quest.html') + '">看全部任務</a></p>' : '') + '</section>';
  }
  /* 單元頁的主線橫幅（手機版）：這一章的台詞、這一章的收集品、和這個單元有關的任務、手機現在的狀態；拿到 ⭐ 就即時更新 */
  var KIND_OF = { digital: 'file', python: 'app', platform: 'sticker', arduino: 'core' };   // arduino：劇本沒有 core 收集品、也沒有 arduino 章時不畫橫幅
  function phoneBanner(sel, key, o) {
    var root = document.querySelector(sel), ch = S.chapters[key], base = o.base || '';
    if (!root || !ch) return;
    var wasOpen = null, timer = null;
    function draw() {
      if (!STORE.me()) { root.innerHTML = ''; return; }
      var D = phone(), now = Math.max(D.week || 1, realWeek() || 1), K = S.kinds[KIND_OF[key]] || {}, ps = S.parts.filter(function (p) { return p.mod === key && p.kind === KIND_OF[key]; });
      var got = ps.filter(function (p) { return D.R.state[p.id].ok; }).length, done = ps.length && got === ps.length;
      var Qs = D.quests.filter(function (x) { return x.live && !x.ok && (x.open || x.p.w <= now + 3) && (x.p.gate || []).some(function (g) { return g[0] === key; }); }).sort(function (a, b) { return (b.open - a.open) || a.p.w - b.p.w; }).slice(0, 2);   // 最多 2 件，橫幅不要把頁面擠下去
      var d = root.querySelector('details'); if (d) wasOpen = d.open;
      var open = !!wasOpen;   // 2026-12-24 新手測試：預設收成一行（拿到收集品另外有提示）
      var st = D.storage, A = arcs(), X = A && (A.cur || A.list[A.list.length - 1]);
      root.innerHTML = '<details class="card cap cap-banner ph-banner mt2"' + (open ? ' open' : '') + '>' +
        '<summary><span class="kicker">📱 ' + esc(D.name) + ' · ' + esc(X ? '主線第 ' + X.a.n + ' 章' : ch.no) + '</span><span class="cap-sum"><b>' + esc(X ? X.a.ic + ' ' + X.a.t : ch.title) + '</b> ' +
        '<span class="chip cap-chip' + (done ? ' on' : '') + '">' + (K.icon || '') + ' ' + esc(K.t || '') + ' ' + got + '／' + ps.length + '</span>' +
        (Qs.some(function (x) { return x.open; }) ? ' <span class="chip cap-chip on">🧩 有任務可以做</span>' : '') + '</span>' + MORE + '</summary>' +
        (X ? (o.lines === false ? '' : '<div class="' + STC + ' mt1">' + lines(X.done ? X.a.outro : X.a.intro) + '</div>') +
          '<p class="small bold mt1">這一章要做（' + arcWeeks(X.a) + '，完成 ' + X.n + '／' + X.items.length + '）</p>' + arcList(X, base, key)
          : (o.lines === false ? '' : '<div class="' + STC + ' mt1">' + lines(done ? ch.outro : ch.intro) + '</div>')) +
        (Qs.length ? '<p class="small bold mt1">🧩 和這個單元有關的任務</p><ul class="cap-late-list">' + Qs.map(function (x) { return questRow(x, base); }).join('') + '</ul>' : '') +
        '<p class="small mt1">💾 剩 ' + fmtMB(Math.max(0, st.free)) + ' · 🧠 RAM ' + (Math.round(D.ram.used / 1024 * 10) / 10) + '／' + S.phone.ramGB + ' GB · 故事第 ' + D.week + ' 週' +
        (st.full ? ' · <b>⚠️ 儲存空間已滿</b>' : st.low ? ' · ⚠️ 快滿了' : '') + '</p>' +
        '<p class="tiny soft mt1">🔙 對回課本：' + esc(ch.real) + '</p>' +
        '<p class="tiny mt1"><a class="bold" href="' + esc(base + S.page) + '">📱 打開我的手機 →</a>　<a class="bold" href="' + esc(base + (S.questPage || 'quest.html')) + '">🧩 四條任務 →</a></p></details>';
      seen('ph-' + key, 1);
      toastFresh(D.R.fresh);
    }
    draw();
    window.addEventListener('store:change', function () { clearTimeout(timer); timer = setTimeout(draw, 200); });
  }

  /* 📡 每一關上方「膠囊的問題（第 N 章）」（116-2，劇本 notes；docs/25）：資料偵探、試算表、密碼特務頁的 opts.note 用 */
  function levelNote(id) {
    var N = S.notes && S.notes[id]; if (!N) return '';
    var a = (S.arcs || []).filter(function (x) { return x.n === N.ch; })[0];
    return '<div class="note mt2 small cap-note"><b>📡 膠囊的問題' + (a ? '（第 ' + a.n + ' 章 ' + a.ic + ' ' + esc(a.t) + '）' : '') + '：</b>' + esc(N.q) + '</div>';
  }

  window.CAPSULE = { nextLink: nextLink, goHref: goHref, chapterMap: chapterMap, arcMods: arcMods, arcs: (PHONE || S.arcs) ? arcs : null, levelNote: levelNote, nextStep: nextStep, itemLabel: itemLabel, check: check, hubCard: hubCard, bindHub: bindHub, banner: banner, forModule: forModule, story: S, phone: PHONE ? phone : null, phoneName: phoneName, setName: setName,
    href: href, levelName: levelName, starsOf: starsOf, lateCard: lateCard, looks: looks, skin: skin, setWallpaper: setWallpaper, useCase: useCase, badges: badges };
})();
