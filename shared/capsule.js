/* =====================================================================
   💊 學期主線引擎（目前只有 116-2「雲端時光膠囊」用）
   ---------------------------------------------------------------------
   內容在各學期資料夾的劇本（例如 11602/capsule-story.js → window.CAPSULE_STORY），這支只管「怎麼畫、怎麼算」。
   · 零件到手＝那個單元（部分）每一關都拿到 ⭐（不計星的步驟＝完成）；全部從學習紀錄算出來，不另外存星星
   · 拿到過的零件記在這位學生的暫存區（draft 'capsule'），只用來判斷「剛拿到」要不要跳提示
   · 不會自動跳出對話框（不擋住關卡）：第一次來時故事直接展開在卡片裡，之後收起來
   用法：
     闖關地圖：hub.js 看到 window.CAPSULE 就會呼叫 CAPSULE.hubCard()／CAPSULE.bindHub(root)
     單元頁：<div id="capsule"></div> ＋ CAPSULE.banner('#capsule', 'media')（key＝劇本 chapters 的鍵）
     學習卡：learncard.js 呼叫 CAPSULE.forModule(單元 id)
   需要：config.js、store.js、ui.js、劇本（CAPSULE_STORY）。沒有劇本時什麼都不做（上學期不受影響）
   ===================================================================== */
(function () {
  var S = window.CAPSULE_STORY, C = window.CONFIG;
  if (!S || !C) return;
  var esc = UI.esc;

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
      g.levels.forEach(function (id) { t++; var r = STORE.level(g.mod, id); if (r && ((r.stars || 0) > 0 || r.done)) n++; });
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
    fresh.forEach(function (id, k) {
      var p = byId(id);
      setTimeout(function () { UI.toast('💊 膠囊零件到手：' + p.icon + ' ' + p.name + '！'); }, 300 + k * 2000);
    });
  }
  function lines(L) { return L.map(function (s) { return '<p>' + String(s).replace('{year}', esc(S.openYear)) + '</p>'; }).join(''); }   // 劇本是老師寫的 HTML（<b>），不跳脫
  function storyModal(title, L) {
    UI.modal('<p class="kicker">' + esc(S.title) + '</p><h2 class="black" style="font-size:1.25rem">' + esc(title) + '</h2>' +
      '<div class="cap-story mt1">' + lines(L) + '</div><div class="row mt2" style="justify-content:flex-end"><button class="btn primary" type="button" data-close>好 ✓</button></div>');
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
    var R = check(); lastFresh = R.fresh;
    var next = S.parts.filter(function (p) { return !R.state[p.id].ok; })[0];
    var body;
    if (!seen('prologue')) {
      body = '<div class="cap-story mt2">' + lines(S.prologue) + '</div><div class="row mt1"><button type="button" class="btn go" data-cap="go">出發！ →</button></div>';
    } else if (R.sealed && !seen('finale')) {
      body = '<div class="note ok mt2 small"><b>五個零件都裝好了！</b>可以舉行封存典禮了。</div><div class="row mt1"><button type="button" class="btn go" data-cap="seal">🎓 舉行封存典禮</button></div>';
    } else if (R.sealed) {
      body = '<p class="small mt2">🎓 膠囊已封存，' + esc(S.openYear) + ' 年打開。</p>';
    } else {
      body = '<p class="small mt2"><b>下一個零件：</b>' + next.icon + ' ' + esc(next.name) + '（' + esc(next.ch) + '）—— ' + esc(next.need) + '</p>';
    }
    return '<section class="card mt3 cap' + (R.sealed ? ' sealed' : '') + '" id="cap-hub" aria-label="下學期主線：' + esc(S.title) + '">' +
      '<div class="row between"><h2 class="black" style="font-size:1.1rem">' + esc(S.title) + ' <span class="tiny soft">下學期主線</span></h2>' +
      '<span class="chip">零件 ' + R.n + ' / ' + S.parts.length + '</span></div>' +
      '<ol class="cap-slots mt2">' + all().map(function (p) { return slot(p, R.state[p.id]); }).join('') + '</ol>' +
      '<div class="bar mt1"><i style="width:' + Math.round(R.n / S.parts.length * 100) + '%"></i></div>' + body +
      '<div class="row mt1 small" style="gap:.4rem"><button type="button" class="btn sm" data-cap="prologue">📜 序章</button>' +
      (R.sealed && seen('finale') ? '<button type="button" class="btn sm" data-cap="finale">🎓 重看封存典禮</button>' : '') + '</div></section>';
  }
  function bindHub(root) {
    var box = root.querySelector('#cap-hub'); if (!box) return;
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
  var PARTS_OF = { media: ['film'], network: ['net'], unit6: ['index', 'stats', 'lock'], data: ['index'], sheet: ['stats'], cipher: ['lock'], review: ['seal'] };
  function banner(sel, key) {
    var root = document.querySelector(sel), ch = S.chapters[key];
    if (!root || !ch) return;
    var wasOpen = null;
    function draw() {
      if (!STORE.me()) { root.innerHTML = ''; return; }
      var R = check(), ids = PARTS_OF[key] || [], ps = ids.map(byId);
      var done = ps.every(function (p) { return R.state[p.id].ok; }), fresh = R.fresh.filter(function (id) { return ids.indexOf(id) >= 0; });
      var d = root.querySelector('details');
      if (d) wasOpen = d.open;
      var open = fresh.length ? true : (wasOpen != null ? wasOpen : !seen(key));
      var chips = ps.map(function (p) { var st = R.state[p.id]; return '<span class="chip cap-chip' + (st.ok ? ' on' : '') + '">' + (st.ok ? p.icon : '🔒') + ' ' + esc(p.name) + ' ' + (st.ok ? '✅' : st.n + '/' + st.t) + '</span>'; }).join(' ');
      root.innerHTML = '<details class="card cap cap-banner mt2"' + (open ? ' open' : '') + '>' +
        '<summary><span class="kicker">' + esc(S.title) + ' · ' + esc(ch.no) + '</span><span class="cap-sum"><b>' + esc(ch.title) + '</b> ' + chips + '</span></summary>' +
        '<div class="cap-story mt1">' + lines(done ? ch.outro : ch.intro) + '</div>' +
        (done ? '' : '<p class="small mt1"><b>🔑 零件條件：</b>' + ps.map(function (p) { return p.icon + ' ' + esc(p.need); }).join('；') + '</p>') +
        '<p class="tiny soft mt1">🔙 對回課本：' + esc(ch.real) + '</p>' +
        '<p class="tiny mt1"><a class="bold" href="' + esc(C.HUB_PAGE || 'hub.html') + '">💊 看整個膠囊 →</a></p></details>';
      seen(key, 1);
      toastFresh(fresh);
    }
    draw();
    window.addEventListener('store:change', draw);
  }

  /* ── 學習卡：這個單元有哪些零件 ─────────────────────────── */
  function forModule(id) {
    var R = check();
    return S.parts.filter(function (p) { return p.src.split('/')[0] === id; }).map(function (p) { return { icon: p.icon, name: p.name, ok: R.state[p.id].ok }; });
  }

  window.CAPSULE = { check: check, hubCard: hubCard, bindHub: bindHub, banner: banner, forModule: forModule, story: S };
})();
