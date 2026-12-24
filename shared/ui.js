/* =====================================================================
   共用小元件：跳脫、星星、提示、對話框、登入閘門、頁首
   ---------------------------------------------------------------------
   需要先載入 store.js。
   ===================================================================== */
(function () {
  var UI = {};

  UI.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>'"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c];
    });
  };

  /** ★★☆ */
  UI.stars = function (n, max) {
    max = max == null ? 3 : max; n = Math.max(0, Math.min(max, n || 0));
    var s = '';
    for (var i = 0; i < max; i++) s += i < n ? '★' : '<span class="off">★</span>';
    return '<span class="stars" aria-label="' + n + ' 顆星，共 ' + max + ' 顆">' + s + '</span>';
  };

  UI.hearts = function (n, max) {
    var s = '';
    for (var i = 0; i < max; i++) s += i < n ? '❤️' : '🤍';
    return '<span class="hearts" aria-label="剩下 ' + n + ' 顆愛心">' + s + '</span>';
  };

  var toastEl = null, toastTimer = null;
  UI.toast = function (msg, ms) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.setAttribute('role', 'status');
      toastEl.style.cssText = 'position:fixed;left:50%;bottom:1.5rem;transform:translateX(-50%);background:#1e293b;color:#fff;font-weight:800;padding:.7rem 1.2rem;border-radius:999px;box-shadow:0 10px 25px rgba(0,0,0,.25);z-index:2000;max-width:90vw;text-align:center;transition:opacity .2s';
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg; toastEl.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.style.opacity = '0'; }, ms || 2200);
  };

  /** 開一個對話框，回傳關閉函式。html 內有 [data-close] 的按鈕會關閉它 */
  UI.modal = function (html, opts) {
    opts = opts || {};
    var m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = '<div class="card pop" role="dialog" aria-modal="true">' + html + '</div>';
    document.body.appendChild(m);
    var h = m.querySelector('h1,h2,h3'), dl = m.querySelector('[role="dialog"]');   // ♿ 對話框要有名字：用裡面的標題
    if (h) { h.id = h.id || 'dlg-' + Date.now().toString(36) + Math.floor(Math.random() * 1e4); dl.setAttribute('aria-labelledby', h.id); }
    else if (opts.label) dl.setAttribute('aria-label', opts.label);
    function close() { if (m.parentNode) m.parentNode.removeChild(m); }
    m.addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) close();
      else if (e.target === m && !opts.sticky) close();
    });
    var f = m.querySelector('input,button'); if (f) setTimeout(function () { f.focus(); }, 30);
    return { el: m, close: close };
  };

  /**
   * 登入閘門：沒登入就跳出「班級／座號／姓名」，登入後才呼叫 ready()。
   * ⚠️ 日後接學校 Google 帳號時，這一段換成 Google 登入按鈕即可。
   */
  UI.requireLogin = function (ready) {
    if (STORE.me()) { ready && ready(STORE.me()); return; }
    if (STORE.cloudMode && STORE.cloudMode()) return cloudLogin(ready);
    var dlg = UI.modal(
      '<p class="kicker">登入</p><h2 class="title" style="font-size:1.4rem">先告訴我你是誰</h2>' +
      '<p class="small soft mt1">進度會記在這台電腦的瀏覽器裡。</p>' +
      '<form class="stack mt2" id="login-form">' +
      '<div class="grid" style="grid-template-columns:1fr 1fr;gap:.75rem">' +
      '<label class="field">班級<input name="cls" inputmode="numeric" placeholder="901" maxlength="3" autocomplete="off"></label>' +
      '<label class="field">座號<input name="seat" inputmode="numeric" placeholder="5" maxlength="2" autocomplete="off"></label></div>' +
      '<label class="field">姓名<input name="name" placeholder="王小明" maxlength="12" autocomplete="off"></label>' +
      '<p id="login-err" class="small bold" style="color:var(--bad);min-height:1.2em" aria-live="polite"></p>' +
      '<button class="btn primary big" style="width:100%">開始闖關 →</button></form>',
      { sticky: true });
    dlg.el.querySelector('#login-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target;
      var err = STORE.login(f.cls.value, f.seat.value, f.name.value);
      if (err) { dlg.el.querySelector('#login-err').textContent = err; return; }
      dlg.close(); ready && ready(STORE.me());
    });
  };

  /* ☁️ 雲端版的登入（shared/cloud.js）：學校 Google 帳號，班級座號姓名從名冊帶出來，學生不用自己填 */
  function cloudLogin(ready) {
    var done = false, busy = false;
    var dlg = UI.modal(
      '<p class="kicker">登入</p><h2 class="title" style="font-size:1.4rem">用學校的 Google 帳號登入</h2>' +
      '<p class="small soft mt1">帳號是 <b>qfm＋學號</b>@mail.qfm.kh.edu.tw。進度會存在雲端，換電腦登入一樣找得到。</p>' +
      '<button type="button" class="btn primary big mt2" id="g-login" style="width:100%" disabled>載入中…</button>' +
      '<p id="login-err" class="small bold mt1" style="color:var(--bad);min-height:1.2em;white-space:pre-line" aria-live="polite"></p>',
      { sticky: true });
    var btn = dlg.el.querySelector('#g-login'), err = dlg.el.querySelector('#login-err');
    function upd() {
      if (done) return;
      if (STORE.me() && STORE.cloudState() === 'in') { done = true; off(); dlg.close(); ready && ready(STORE.me()); return; }
      var st = STORE.cloudState();
      btn.disabled = busy || st === 'loading';
      btn.textContent = busy ? '登入中…' : st === 'loading' ? '載入中…' : '🔑 用學校 Google 帳號登入';
      var e = STORE.cloudError && STORE.cloudError(); if (e && !busy) err.textContent = e;
    }
    function off() { window.removeEventListener('store:change', upd); window.removeEventListener('cloud:state', upd); }
    window.addEventListener('store:change', upd); window.addEventListener('cloud:state', upd);
    btn.addEventListener('click', function () {
      busy = true; err.textContent = ''; upd();
      STORE.cloudSignIn().then(function () { busy = false; upd(); }, function (e) { busy = false; err.textContent = (e && (e.friendly || e.message)) || '登入失敗，請再試一次'; upd(); });
    });
    upd();
  }

  /** 頁首：返回基地＋學生名牌。放在 <header id="topbar"> 裡 */
  /** 這一頁屬於哪個單元？依 config.js 的 MODULES 比對網址（單元的 href、parts 的 href、或所在資料夾） */
  UI.moduleOf = function () {
    var C = window.CONFIG; if (!C || !C.MODULES) return null;
    var seg = location.pathname.split('/'), file = seg.pop() || 'index.html', dir = seg.pop() || '';
    return C.MODULES.filter(function (m) {
      return m.href === file || m.href === dir + '/' + file || m.href.split('/')[0] === dir ||
        (m.parts || []).some(function (p) { return p.href === file; });
    })[0] || null;
  };
  /** 套用單元色：把 --unit 系列指到這個單元的 --uN（見 theme.css 與 docs/04_設計系統.md） */
  UI.useUnitColor = function (c) {
    if (!c) return;
    var r = document.documentElement.style;
    ['', '-bg', '-soft', '-line'].forEach(function (k) { r.setProperty('--unit' + k, 'var(--' + c + k + ')'); });
    document.documentElement.setAttribute('data-unit', c);
  };

  UI.topbar = function (el, opts) {
    opts = opts || {};
    if (typeof el === 'string') el = document.querySelector(el);
    if (!el) return;
    var mod = UI.moduleOf();
    UI.useUnitColor(opts.unit || (mod && mod.color));
    var hub = opts.hub || 'hub.html';
    function render() {
      var p = STORE.me();
      el.className = 'topbar';
      el.innerHTML =
        (opts.noBack ? '' : '<a class="back" href="' + hub + '">' + UI.esc(opts.backLabel || '← 闖關地圖') + '</a>') +
        (opts.title ? '<div><p class="kicker">' + UI.esc(opts.kicker || '') + '</p><h1 class="title">' + UI.esc(opts.title) + '</h1></div>' : '') +
        '<span class="who" id="who">' + (p ? UI.esc(p.cls + ' 班 ' + p.seat + ' 號 ' + p.name) : '尚未登入') + '</span>';
    }
    render();
    window.addEventListener('store:change', render);
  };

  /** 課程小卡捲出畫面後，改成精簡版固定在畫面上方（隨時可以切換）。狀態放在外層，小卡重畫也不會掉 */
  UI.stickyNav = function (nav) {
    if (typeof nav === 'string') nav = document.querySelector(nav);
    if (!nav || nav.parentNode.classList.contains('ucards-ph')) return;
    var ph = document.createElement('div'); ph.className = 'ucards-ph';
    nav.parentNode.insertBefore(ph, nav); ph.appendChild(nav);
    var stuck = false, ticking = false;
    function check() {
      ticking = false;
      if (!stuck && ph.getBoundingClientRect().bottom < 0) { ph.style.height = ph.offsetHeight + 'px'; ph.classList.add('stuck'); stuck = true; }
      else if (stuck && ph.getBoundingClientRect().bottom >= 0) { ph.classList.remove('stuck'); ph.style.height = ''; stuck = false; }
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(check); } }, { passive: true });
    check();
  };
  /** 切換到別的部分後，如果課程小卡已經捲上去了，捲回內容開頭 */
  UI.scrollToNav = function (nav) {
    if (typeof nav === 'string') nav = document.querySelector(nav);
    var ph = nav && (nav.closest('.ucards-ph') || nav);
    if (ph && ph.getBoundingClientRect().top < 0) ph.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  /** 開始作答、換下一題：把題目捲到畫面上方，答案按鈕才看得到（2026-12-24 新手測試：筆電上要自己往下捲才找得到答案）。
      網頁剛打開時不動；題目本來就在上方也不動。el 上方有固定的課程小卡時留出它的高度 */
  UI.toPlay = function (el) {
    if (typeof el === 'string') el = document.querySelector(el);
    if (!el || document.readyState !== 'complete') return;
    setTimeout(function () {
      var t = el.getBoundingClientRect().top, bar = document.querySelector('.ucards-ph');
      var off = 10 + (bar && bar.getBoundingClientRect().bottom < t ? 58 : 0);
      if (t < off - 14 || t > off + 24) window.scrollTo(0, Math.max(0, window.scrollY + t - off));
    }, 0);
  };
  /** 🔒 還沒開放的關卡卡片：寫出前一關的名稱，點連結直接過去（單元三、單元六共用）。
      o = { i, no, title, stars, top（卡片最上面一行，選填）, ch, need: [[模組, 關卡, 要幾⭐, 名稱], …], have: 函式(模組, 關卡), note（沒有 need 時的說明） } */
  UI.needName = function (n) { var t = window.CAPSULE && CAPSULE.itemLabel ? CAPSULE.itemLabel(n[0], n[1]).trim() : ''; return t && t !== n[1] ? t : n[3]; };
  UI.lockCard = function (o) {
    var e = UI.esc, L = (o.need || []).map(function (n) {
      var nm = e(UI.needName(n)) + '（' + o.have(n[0], n[1]) + '／' + n[2] + '⭐）', h = window.CAPSULE && CAPSULE.href ? CAPSULE.href(n[0], n[1], '') : '';
      return h ? '<a class="lock-go" href="' + e(h) + '">' + nm + ' →</a>' : nm;
    });
    return '<div class="card lvcard locked" data-i="' + o.i + '">' + (o.top || '') + '<div class="row between"><span class="lock-ic" aria-hidden="true">🔒</span>' + o.stars + '</div>' +
      '<h3 class="black mt1">第 ' + o.no + ' 關　' + e(o.title) + '</h3><p class="small bold mt1">' + (L.length ? (o.ch ? e(o.ch) + '：' : '') + '先完成 ' + L.join('、') : e(o.note || '')) + '</p></div>';
  };
  UI.bindLock = function (root) {   // 前一關就在這一頁時，只改 #關卡 不會重新載入
    root.querySelectorAll('.lock-go').forEach(function (a) { a.onclick = function (ev) { if (window.CAPSULE && CAPSULE.goHref) CAPSULE.goHref(a.getAttribute('href'), ev); }; });
  };
  /** 上一個／下一個：每一課、每一部分、每一關的結尾都用這一組。item = { lbl, title, href } 或 { lbl, title, go: function }（可加 id、locked） */
  UI.pager = function (el, prev, next) {
    if (typeof el === 'string') el = document.querySelector(el);
    if (!el) return;
    el.className = 'pager';
    function btn(it, cls) {
      if (!it) return '';
      var inner = '<span class="lbl">' + UI.esc(it.lbl) + '</span><span class="ttl">' + UI.esc(it.title) + '</span>';
      var attr = ' class="pg-btn ' + cls + (it.locked ? ' locked' : '') + '"' + (it.id ? ' id="' + UI.esc(it.id) + '"' : '');
      return it.href ? '<a' + attr + ' href="' + UI.esc(it.href) + '">' + inner + '</a>' : '<button type="button"' + attr + '>' + inner + '</button>';
    }
    el.innerHTML = btn(prev, 'prev') + btn(next, 'next');
    [['prev', prev], ['next', next]].forEach(function (x) {
      var b = el.querySelector('.' + x[0]); if (b && x[1] && x[1].go) b.onclick = x[1].go;
    });
  };

  /** 關卡卡片的欄數：避免最後一排只剩一張（4 張 → 2×2；7、8 張 → 每排 4 張；其他 3 欄） */
  UI.gridCols = function (n) { return 'lvgrid c' + (n === 4 || n === 2 ? 2 : (n === 7 || n === 8 ? 4 : (n === 10 || n === 5 ? 5 : 3))); };

  window.UI = UI;
})();
