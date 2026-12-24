/* =====================================================================
   闖關地圖引擎（兩學期共用）
   ---------------------------------------------------------------------
   內容全部來自 config.js 的 MODULES／RANKS，這支只管「怎麼畫」。
   稱號看「平均完成度」：每個計星單元各自的完成 %，再取平均（單元星數不同也一樣公平）。
   📅 本週任務：config.js 的 TERM_START（第 1 週星期一）＋ WEEKS（每週要完成的關卡）算出現在第幾週
   🏅 成就徽章：從學習紀錄算出來；拿到過就一直保留（存在這位學生的暫存區）
   💊 學期主線：有載入 capsule.js（＋劇本）就在最上面多一張主線卡片（116-1 手機、116-2 膠囊）；116-1 另在本週任務下面加「⏪ 還沒完成」（CAPSULE.lateCard，116-2 沒有）
   需要：config.js、store.js、ui.js
   ===================================================================== */
(function () {
  var C = window.CONFIG, esc = UI.esc;

  // 一個單元可以包好幾個部分（parts，例如單元六：資料偵探＋試算表＋密碼特務），進度就把各部分加起來
  function modStars(m) { return m.parts ? m.parts.reduce(function (a, p) { return a + STORE.partStars(p); }, 0) : STORE.moduleStars(m.id); }
  function modDone(m) { return m.parts ? m.parts.reduce(function (a, p) { return a + STORE.partDone(p); }, 0) : STORE.moduleDone(m.id); }

  // 平均完成度：每個計星單元各自算完成 %，再平均（每個單元份量一樣；maxStars 是 0 的不算。5016B 2026-12-10 起兩學期都移出主線、maxStars 0）
  function pctOf(m) { return m.maxStars ? Math.min(1, modStars(m) / m.maxStars) : 0; }
  function avgPct(mods) {
    var S = mods.filter(function (m) { return m.maxStars && !m.soon; });
    return S.length ? Math.floor(S.reduce(function (a, m) { return a + pctOf(m); }, 0) / S.length * 100) : 0;
  }

  /* ── 📅 本週任務 ─────────────────────────── */
  // 關卡 id → 存在哪個模組（有 parts 的單元，進度存在各部分自己的 id 或 mod）
  function modOfLevel(id) {
    for (var i = 0; i < C.MODULES.length; i++) {
      var m = C.MODULES[i];
      if (m.parts) for (var j = 0; j < m.parts.length; j++) if (m.parts[j].levels.indexOf(id) >= 0) return m.parts[j].mod || m.parts[j].id;
      if (!m.parts && m.levels.indexOf(id) >= 0) return m.id;
    }
    return null;
  }
  function recOf(id) { var m = modOfLevel(id); return m ? STORE.level(m, id) : null; }
  function passed(id) { var r = recOf(id); return !!(r && ((r.stars || 0) > 0 || r.done)); }
  function today() {   // ?today=2028-03-01 可以預覽某一天（老師備課、測試用）
    var q = (location.search.match(/[?&]today=(\d{4}-\d{2}-\d{2})/) || [])[1];
    return q ? new Date(q + 'T12:00:00') : new Date();
  }
  function weekNo() {
    if (!C.TERM_START) return null;
    var d0 = new Date(C.TERM_START + 'T00:00:00');
    return Math.floor((today() - d0) / 864e5 / 7) + 1;
  }
  function weekInfo() {
    var W = C.WEEKS || []; if (!W.length) return null;
    var n = weekNo(); if (n == null) return null;
    var cur = null;
    for (var i = 0; i < W.length; i++) if (n >= W[i].w) cur = W[i];
    var before = n < W[0].w, after = n > W[W.length - 1].w + 1;
    if (before) cur = W[0];
    return { n: n, cur: cur, before: before, after: after, todo: cur.levels.filter(function (id) { return !passed(id); }) };
  }
  function levelLink(id) {   // 本週任務沒有共用連結時：這一關在哪一個模組、連到哪裡（手機主線有更好的名稱）
    var m = (C.MODULES || []).filter(function (x) { return (x.levels || []).indexOf(id) >= 0 || (x.parts || []).some(function (q) { return q.levels.indexOf(id) >= 0; }); })[0];
    if (!m) return null;
    var mod = m.parts ? (m.parts.filter(function (q) { return q.levels.indexOf(id) >= 0; })[0].mod || m.id) : m.id;
    var u = (/^[一二三四五六]$/.test(m.no) ? '單元' + m.no + ' · ' : '') + m.title;   // 這一關在哪個單元（本週任務按鈕的小字）
    if (window.CAPSULE && CAPSULE.href && CAPSULE.itemLabel) return { t: CAPSULE.itemLabel(mod, id), href: CAPSULE.href(mod, id, ''), u: u };
    return { t: id, href: m.href, u: u };
  }
  function weekCard() {
    var w = weekInfo(); if (!w) return '';
    var cur = w.cur;
    if (w.after) {   // 學期末：列出整學期還沒完成的
      var left = [].concat.apply([], (C.WEEKS || []).map(function (x) { return x.levels; })).filter(function (id) { return !passed(id); });
      return '<section class="card mt3 wk" id="wk-card" aria-label="本週任務"><h2 class="black" style="font-size:1.1rem">📅 學期尾聲</h2>' +
        (left.length ? '<p class="small mt1">還沒完成：' + left.map(function (id) { var k = levelLink(id); return k ? '<a class="chip" href="' + esc(k.href) + '">' + esc(k.t) + '</a>' : '<span class="chip">' + esc(id) + '</span>'; }).join(' ') + '</p>' : '<p class="small mt1">🎉 這學期的任務全部完成！</p>') + '</section>';
    }
    // 週任務沿用原有評分。W3 的分鏡是第 5 週的準備工作，實拍完成才取得 W3。
    var work = cur.levels.filter(function (id) { return /^W\d+$/.test(id); });
    var hint = !work.length ? '每關拿到 ⭐ 就算完成本週任務；⭐⭐、⭐⭐⭐ 是進階挑戰，有時間再往上拚。' :
      (work.length < cur.levels.length ? 'AI 關卡各拿一顆星。' : '') + '廣告工作站看「✅ 完成」，不計星。改過作品請回工作站補檢查，已取得的週成績會保留。';
    var draftWeek = !!cur.pace && work.includes('W2'), board = draftWeek && recOf('W3');
    var ready = board && board.extra && board.extra.listOk;
    var draft = draftWeek && passed('W2') ? '<div class="mt1"><a class="btn sm" href="media.html#W3-draft">' +
      (ready ? '草稿已存，查看分鏡' : '寫完三句話？接著存分鏡草稿 →') + '</a> <span class="tiny">下週拍完才算 W3 完成。</span></div>' : '';
    var doneN = cur.levels.length - w.todo.length, pct = Math.round(doneN / cur.levels.length * 100);
    return '<section class="card mt3 wk" id="wk-card" aria-label="本週任務"><div class="row between"><h2 class="black" style="font-size:1.1rem">📅 ' + (w.before ? '開學預告 · 第 1 週' : '第 ' + w.n + ' 週 · 本週任務') + '</h2>' +
      '<span class="chip">' + (w.todo.length ? '完成 ' + doneN + ' / ' + cur.levels.length : (draftWeek && !ready ? 'W1、W2 完成，別忘了草稿' : (work.some(function (id) { return recOf(id) && recOf(id).pending; }) ? '本週已計入，作品待檢查' : '✅ 本週完成！'))) + '</span></div>' +
      '<p class="mt1 wk-t"><span class="hl">' + esc(cur.t) + '</span></p>' +
      '<div class="wk-list mt2">' + cur.levels.map(function (id) {
        /* 2026-12-12 老師：頁面拉寬後，本週任務要明顯一點 → 每一關一顆大按鈕（關卡名稱＋在哪個單元＋前往 →）；做完的也能點進去拚更多星 */
        var r = recOf(id), ok = passed(id), lk = levelLink(id), st = r && r.stars ? r.stars : 0;
        if (cur.pace && lk && work.includes(id)) {
          lk.t = id + ' ' + ['賞析與助教','主題與反差','三句文案','試拍與正式拍攝','配樂與剪輯','評審與交件'][Number(id.slice(1))];
        }
        var sub = (lk ? esc(lk.u) : '') + (ok ? '　' + (st ? '⭐'.repeat(st) : '') + (st && st < 3 ? ' 還能拚更多星' : st >= 3 ? ' 滿星' : '') : '');
        var inner = '<span class="wk-ck" aria-hidden="true">' + (ok ? '✅' : '⬜') + '</span>' +
          '<span class="wk-tx"><b>' + esc(lk ? lk.t : id) + (ok ? '<span class="sr-only">（已完成）</span>' : '') + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span>' +
          (lk ? '<span class="wk-go" aria-hidden="true">' + (ok ? '再挑戰' : '前往') + ' →</span>' : '');
        return lk ? '<a class="wk-i' + (ok ? ' ok' : '') + '" href="' + esc(lk.href) + '">' + inner + '</a>' : '<span class="wk-i' + (ok ? ' ok' : '') + '">' + inner + '</span>';
      }).join('') + '</div>' +
      '<div class="bar mt1"><i style="width:' + pct + '%"></i></div>' +
      '<p class="tiny soft mt1">' + hint + '</p>' +
      (cur.pace ? '<div class="note small mt1"><b>建議時間</b>　' + esc(cur.pace) +
        '<br><b>下課前檢查</b>　' + esc(cur.check) + '</div>' : '') + draft +
      (cur.href && w.todo.length ? '<p class="small mt1"><a class="bold" href="' + esc(work.length ? levelLink(w.todo[0]).href : cur.href) + '">前往本週任務 →</a></p>' : '') + '</section>';
  }

  /* ── 🏅 成就徽章 ─────────────────────────── */
  function allRecs() {
    var out = [];
    C.MODULES.forEach(function (m) {
      (m.parts || [m]).forEach(function (p) {
        p.levels.forEach(function (id) { var r = STORE.level(p.mod || p.id, id); if (r) out.push({ id: id, r: r, star: !!m.maxStars }); });
      });
    });
    return out;
  }
  // 星星類徽章只看計星單元（x.star）：5016B 2026-12-10 起另外計分，伺服器回傳的星數不算
  var BADGES = [
    { id: 'first', ic: '🌱', t: '起步', need: '拿到第一顆星', ok: function (R) { return R.some(function (x) { return x.star && (x.r.stars || 0) >= 1; }); } },
    { id: 'three', ic: '⭐', t: '三星初體驗', need: '任一關拿到 3⭐', ok: function (R) { return R.some(function (x) { return x.star && x.r.stars >= 3; }); } },
    { id: 'combo', ic: '🔥', t: '手感發燙', need: '一次挑戰連對 8 題', ok: function (R) { return R.some(function (x) { return x.r.extra && x.r.extra.maxCombo >= 8; }); } },
    { id: 'lab', ic: '🧪', t: '實驗家', need: '10 關達到 2⭐（過了操作階）', ok: function (R) { return R.filter(function (x) { return x.star && x.r.stars >= 2; }).length >= 10; } },
    { id: 'hard', ic: '🏆', t: '挑戰王', need: '10 關拿到 3⭐', ok: function (R) { return R.filter(function (x) { return x.star && x.r.stars >= 3; }).length >= 10; } },
    { id: 'week', ic: '📅', t: '準時完成', need: '把本週任務全部完成', ok: function () { var w = weekInfo(); return !!(w && !w.before && !w.after && !w.todo.length); } },
    { id: 'unit', ic: '🏅', t: '單元制霸', need: '任一單元拿滿星星', ok: function () { return C.MODULES.some(function (m) { return m.maxStars && modStars(m) >= m.maxStars; }); } },
    { id: 'maker', ic: '🛠️', t: '動手做', need: '完成一個實作步驟（廣告工作站、5016B 專題）', ok: function (R) { return R.some(function (x) { return x.r.done; }); } },
    { id: 'all', ic: '🎓', t: '全部制霸', need: '所有計星單元都拿滿', ok: function () { var S = C.MODULES.filter(function (m) { return m.maxStars; }); return S.length && S.every(function (m) { return modStars(m) >= m.maxStars; }); } }
  ];
  function allBadges() { return BADGES.concat(window.CAPSULE && CAPSULE.badges ? CAPSULE.badges() : []); }   // 116-1 再接上學期主線徽章（mypc-story.js 的 badges）
  function badges() {
    var R = allRecs(), had = (STORE.draft('badges') || '').split(',').filter(Boolean), got = had.slice(), fresh = [];
    allBadges().forEach(function (b) { if (got.indexOf(b.id) < 0 && b.ok(R)) { got.push(b.id); fresh.push(b); } });
    if (fresh.length) STORE.draft('badges', got.join(','));
    return { got: got, fresh: fresh };
  }
  function badgeCard(B) {
    return '<section class="card mt3" id="badges" aria-label="成就徽章"><div class="row between"><h2 class="black" style="font-size:1.1rem">🏅 成就徽章</h2><span class="chip">' + B.got.length + ' / ' + allBadges().length + '</span></div>' +
      '<div class="bdg-list mt1">' + allBadges().map(function (b) {
        var on = B.got.indexOf(b.id) >= 0;
        return '<div class="bdg' + (on ? ' on' : '') + '" title="' + esc(b.need) + '"><span class="bdg-ic" aria-hidden="true">' + (on ? b.ic : '🔒') + '</span><b>' + esc(b.t) + '</b><small>' + esc(b.need) + '</small></div>';
      }).join('') + '</div></section>';
  }

  function rankOf(total) {
    var r = C.RANKS || [[0, '']], cur = r[0], next = null;
    for (var i = 0; i < r.length; i++) {
      if (total >= r[i][0]) { cur = r[i]; next = r[i + 1] || null; }
    }
    return { cur: cur, next: next };
  }

  /* 💡 5016B 延伸挑戰（2026-12-12 老師：先隱藏路線，在教師端設定開放時間）：
     雲端版讀 {學期}-config/open 的 ard: { from, to }；本機版讀 config.js 的 ARDUINO_OPEN。開放期間才在本週任務下面出現一張卡 */
  function ardOpen(root, mods) {
    var m = mods.filter(function (x) { return x.id === 'arduino'; })[0]; if (!m) return;
    function show(cfg) {
      var o = cfg && cfg.ard;
      if (!STORE.inOpen(o, today()) || root.querySelector('#ard-open')) return;
      var d = modDone(m), n = m.levels.length;
      var html = '<section class="card mt3 ard-open" id="ard-open" aria-label="延伸挑戰：5016B 專題"><div class="row between"><h2 class="black" style="font-size:1.1rem">💡 延伸挑戰開放中：' + esc(m.title) + '</h2><span class="chip">' + d + ' / ' + n + ' 節</span></div>' +
        '<p class="small mt1">' + esc(m.desc || '') + '<span class="soft">（另外計分，不算星星' + (o.to ? '；開放到 ' + esc(o.to.slice(5).replace('-', '/')) : '') + '）</span></p>' +
        '<p class="mt2"><a class="btn go" href="' + esc(m.href) + '">前往 5016B →</a></p></section>';
      var wk = root.querySelector('#wk-card') || root.querySelector('#cap-hub');
      if (wk) wk.insertAdjacentHTML('afterend', html);
    }
    if (C.ARDUINO_OPEN) show({ ard: C.ARDUINO_OPEN });
    else if (STORE.cloudOpen) STORE.cloudOpen().then(show).catch(function () {});
  }
  function PHONE_NAV() { return window.CAPSULE && CAPSULE.phone ? '我的手機' : '時光膠囊'; }
  function render() {
    var root = document.getElementById('hub');
    var p = STORE.me();
    var mods = C.MODULES;
    var total = 0, max = 0;
    mods.forEach(function (m) { if (m.maxStars) total += modStars(m); max += m.maxStars || 0; });   // 不計星的單元（例如 5016B 延伸挑戰）不算進總星數
    var avg = avgPct(mods), rk = rankOf(avg);
    var toNext = rk.next ? (rk.next[0] - avg) : 0;
    var nextMod = mods.filter(function (m) { return !m.soon && modDone(m) < m.levels.length; })[0];
    var nextStep = window.CAPSULE && CAPSULE.nextStep ? CAPSULE.nextStep() : null;   // 上學期八章主線：照章節建議下一步（2026-12-10 晚）

    var head =
      '<section class="card pop" style="padding:1.5rem"><div class="tape"></div>' +
      '<div class="row between">' +
      '<div><p class="kicker">' + esc(C.SCHOOL) + ' · ' + esc(SEMESTER.name(C.TERM)) + '（' + esc(C.TERM) + '）</p>' +
      '<h1 class="title">資訊科技闖關地圖</h1>' +
      (p ? '<p class="soft bold mt1">' + esc(p.name) + '，歡迎回來！</p>' : '') + '</div>' +
      '<div class="center" style="min-width:12rem">' +
      '<div class="black" style="font-size:1.35rem">' + esc(rk.cur[1]) + '</div>' +
      '<div class="small soft bold">平均完成度 <span class="black" id="avg-pct" style="color:var(--star-ink);font-size:1.2rem">' + avg + '%</span></div>' +
      '<div class="bar mt1"><i style="width:' + avg + '%"></i></div>' +
      '<div class="tiny soft mt1">⭐ 總星數 ' + total + ' / ' + max + ' · ' + (rk.next ? '平均再 ' + toNext + '% 升級為 ' + esc(rk.next[1]) : '已達最高稱號！') + '</div>' +
      '<div class="tiny faint">每個單元各算完成 %，再取平均</div>' +
      '</div></div>' +
      (nextStep || nextMod ? '' : '<div class="note ok mt2 small"><b>全部完成！</b>去 5016B 做一個自己的專題吧。</div>') +   // 下一步建議改放在路線列（2026-12-12）
      openAllBanner() + backupNote(total) +
      '</section>';

    var cardList = mods.map(function (m, i) {
      var s = modStars(m), d = modDone(m), n = m.levels.length;
      var pct = m.maxStars ? Math.round(s / m.maxStars * 100) : Math.round(d / n * 100);
      var status = m.soon ? '🚧 規劃中' : (d >= n ? '✅ 完成' : (d > 0 ? '進行中' : '尚未開始'));
      var tag = m.soon ? 'div' : 'a';
      return '<' + tag + ' class="card pop" ' + (m.soon ? 'aria-disabled="true"' : 'href="' + esc(m.href) + '"') + ' style="' + (m.soon ? 'opacity:.7;' : '') + 'text-decoration:none;animation-delay:' + (i * 60) + 'ms;border-top:6px solid var(--' + m.color + ')">' +
        '<div class="row between"><span class="chip" style="background:var(--' + m.color + '-bg);border-color:transparent;color:var(--' + m.color + ')">' +
        (m.no === '＋' ? '延伸挑戰' : '單元' + esc(m.no)) + ' · ' + esc(m.chapter) + '</span><span class="tiny bold soft">' + status + '</span></div>' +
        '<div class="row mt2" style="align-items:flex-start;flex-wrap:nowrap"><div style="font-size:2.4rem;line-height:1">' + m.icon + '</div>' +
        '<div><h2 style="font-size:1.25rem" class="black">' + esc(m.title) + '</h2><p class="small soft bold">' + esc(m.sub) + '</p></div></div>' +
        '<p class="small mt1">' + esc(m.desc) + '</p>' +
        '<div class="mt2 row between small bold">' +
        (m.maxStars ? '<span>⭐ ' + s + ' / ' + m.maxStars + ' · <span class="upct">' + pct + '%</span></span>' : '<span>' + (m.id === 'arduino' ? '不計星 · 另外計分' : '不計星 · 記錄完成') + '</span>') +
        '<span class="soft">' + d + ' / ' + n + (m.id === 'arduino' ? ' 節' : ' 關') + '</span></div>' +
        '<div class="bar mt1"><i style="width:' + pct + '%;' + (m.maxStars ? '' : 'background:var(--u4)') + '"></i></div>' +
        '</' + tag + '>';
    });
    /* 闖關地圖只放「目前要完成的任務」（2026-12-12 老師）：主線八章、全部單元（含 5016B 延伸挑戰）、徽章、學習卡
       都改成路線列上的按鈕，按了跳出浮動視窗 */
    var chMap = window.CAPSULE && CAPSULE.chapterMap ? CAPSULE.chapterMap('') : '';

    var cloud = STORE.cloudMode && STORE.cloudMode();   // ☁️ 雲端版：進度自動存雲端，不用下載／匯入
    var foot =
      '<section class="mt3 row small soft" style="justify-content:center">' +
      (cloud ? '' : '<button class="btn sm" id="btn-export">⬇ 下載我的進度</button>' +
      '<label class="btn sm" style="cursor:pointer">⬆ 匯入進度<input type="file" id="file-import" accept=".json" hidden></label>') +
      // 2026-12-12 老師：學生端不提供登出；課堂挑戰（老師投影）改從教師端進去
      (C.REVIEW_PAGE ? '<a class="btn sm" href="' + esc(C.REVIEW_PAGE) + '">🎓 會考前總複習</a>' : '') +
      '</section>' +
      (cloud ? '<p class="tiny faint center mt2" id="cloud-note">☁️ 進度存在雲端（學校 Google 帳號）；換電腦登入一樣找得到。</p>'
        : '<p class="tiny faint center mt2">目前為本機版：進度只存在這台電腦的瀏覽器。換電腦前請先「下載我的進度」。</p>');

    /* 🧭 路線列（2026-12-12 老師：頁面資料量大的時候，會不好選擇路線）：捲動時固定在上面。
       「▶ 下一步建議」直接到下一關；本週任務、我的手機跳到頁面上那一塊；主線八章、全部單元、徽章、學習卡是浮動視窗 */
    var nl = nextMod && nextMod.levels.filter(function (id) { return !passed(id); })[0], nk = nl && levelLink(nl);   // 2026-12-24：直接寫出是哪一關
    var go = nextStep || (nextMod ? { t: '單元' + nextMod.no + '「' + nextMod.title + '」' + (nk ? '：' + nk.t : ''), href: nk ? nk.href : nextMod.href } : null);
    var jump = [['#wk-card', '本週任務', weekInfo()], ['#cap-hub', PHONE_NAV(), !!window.CAPSULE]].filter(function (x) { return x[2]; });
    var pops = [['ch', '主線八章', chMap], ['badges', '徽章', 1], ['lc', '學習卡', !!window.LEARNCARD]].filter(function (x) { return x[2]; });   // 「全部單元」2026-12-12 拿掉（舊的單元路線）
    var nav = '<nav class="hub-nav" id="hub-nav" aria-label="闖關地圖：選路線">' +
      (go ? '<a class="hub-go" href="' + esc(go.href) + '" title="' + esc(go.t) + '"><span aria-hidden="true">▶</span> 下一步建議：<span class="hub-go-t">' + esc(go.t) + '</span></a>' : '') +
      '<span class="hub-jump">' + jump.map(function (x) { return '<a href="' + x[0] + '">' + x[1] + '</a>'; }).join('') +
      pops.map(function (x) { return '<button type="button" data-pop="' + x[0] + '" aria-haspopup="dialog">' + x[1] + ' <span class="hub-pop-ic" aria-hidden="true">⧉</span></button>'; }).join('') + '</span></nav>';
    var B = badges();
    root.innerHTML = head + nav + (window.CAPSULE ? CAPSULE.hubCard() : '') + weekCard() + (window.CAPSULE && CAPSULE.lateCard ? CAPSULE.lateCard() : '') + foot;
    root.querySelector('#hub-nav').addEventListener('click', function (e) {
      var b = e.target.closest('[data-pop]'); if (!b) return;
      var k = b.getAttribute('data-pop');
      var body = k === 'ch' ? chMap : k === 'badges' ? badgeCard(B) : '<div id="lc-pop"></div>';
      var dlg = UI.modal('<div class="pop-x"><button type="button" class="btn sm" data-close>✕ 關閉</button></div>' + body, { label: b.textContent.trim() });
      dlg.el.classList.add('hub-pop'); dlg.el.setAttribute('data-pop', k);
      if (k === 'lc' && window.LEARNCARD) LEARNCARD.mount('#lc-pop');
      var hh = dlg.el.querySelector('h2'), dl = dlg.el.querySelector('[role="dialog"]');   // ♿ 對話框的名字用內容的標題（✕ 關閉不是標題）
      if (hh) { hh.id = hh.id || 'pop-h-' + k; dl.setAttribute('aria-labelledby', hh.id); }
      var keyEsc = function (ev) { if (ev.key === 'Escape') { dlg.close(); document.removeEventListener('keydown', keyEsc); b.focus(); } };
      document.addEventListener('keydown', keyEsc);
    });
    ardOpen(root, mods);
    if (window.CAPSULE) CAPSULE.bindHub(root);   // 💊 學期主線（只有載入 capsule.js 的學期才有）
    B.fresh.forEach(function (b, k) { setTimeout(function () { UI.toast('🏅 獲得徽章：' + b.ic + ' ' + b.t + '！'); }, 400 + k * 1800); });

    if (cloud) return;
    root.querySelector('#btn-export').onclick = exportNow;
    var e2 = root.querySelector('#btn-export2'); if (e2) e2.onclick = exportNow;
    root.querySelector('#file-import').onchange = function (e) {
      var f = e.target.files[0]; if (!f) return;
      f.text().then(function (t) {
        var err = STORE.importJSON(t);
        UI.toast(err || '進度已匯入！');
      });
    };
  }

  /* 💾 進度下載提醒：本機版的進度只在這台電腦，有進度卻超過 7 天沒下載就提醒 */
  function backupNote(total) {
    if (STORE.cloudMode && STORE.cloudMode()) return '';
    var anyDone = total > 0 || C.MODULES.some(function (m) { return modDone(m) > 0; });
    if (!anyDone) return '';
    var last = +(STORE.draft('lastExport') || 0), days = last ? Math.floor((Date.now() - last) / 864e5) : null;
    if (days != null && days < 7) return '';
    return '<div class="note warn mt2 small" id="backup-note">💾 ' + (days == null ? '你還沒下載過進度。' : '上次下載進度是 ' + days + ' 天前。') +
      '進度只存在這台電腦的瀏覽器，換電腦、清除瀏覽紀錄就會不見 —— <button type="button" class="btn sm" id="btn-export2">⬇ 現在下載</button></div>';
  }
  function exportNow() {
    var me = STORE.me(); if (!me) return;
    var blob = new Blob([STORE.exportJSON()], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '進度-' + C.TERM + '-' + me.cls + '_' + me.seat + '_' + me.name + '.json';
    document.body.appendChild(a); a.click(); a.remove();   // 放進頁面再點，檔名才會生效
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    STORE.draft('lastExport', String(Date.now()));
    var n = document.getElementById('backup-note'); if (n) n.remove();
  }

  function openAllBanner() {
    if (!window.HUB || !HUB.openAll()) return '';
    return '<div class="note warn mt2 small"><b>備課模式：</b>「依序開放」已暫時關閉，到 ' + esc(C.OPEN_ALL_UNTIL) + ' 自動恢復。</div>';
  }

  window.HUB = {
    render: render,
    weekInfo: weekInfo, BADGES: BADGES,
    /** 已經拿到的徽章名稱（徽章 2026-12-12 起在浮動視窗，測試和其他頁用這個讀） */
    badgesOn: function () { var got = (STORE.draft('badges') || '').split(','); return allBadges().filter(function (b) { return got.indexOf(b.id) >= 0; }).map(function (b) { return b.t; }); },
    /** 依序開放的總開關（有到期日） */
    openAll: function () {
      if (!C.OPEN_ALL_UNITS) return false;
      var today = new Date().toISOString().slice(0, 10);
      return !C.OPEN_ALL_UNTIL || today <= C.OPEN_ALL_UNTIL;
    }
  };

  window.addEventListener('store:change', function () { if (document.getElementById('hub') && STORE.me()) render(); });
})();
